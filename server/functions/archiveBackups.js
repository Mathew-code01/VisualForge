import crypto from "node:crypto";
import { createReadStream } from "node:fs";
import { open, statfs, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import {
  ARCHIVE_VERIFY_RETRY_LIMIT,
  archiveItemUrl,
  archiveFeatureState,
  archivePublicUrl,
  createArchiveItemIdentifier,
  createInternetArchiveClient,
  sanitizeArchiveFilename,
} from "./internetArchive.js";
import { isTransientGoogleError, structuredError } from "../utils/serviceError.js";

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{1,150}$/;
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const PUBLIC_PROVIDERS = new Set(["publitio", "vimeo", "internetarchive"]);
const PLAYBACK_REASONS = new Set([
  "network",
  "http_error",
  "decode_error",
  "startup_timeout",
  "provider_error",
  "unsupported_format",
  "range_error",
]);
const MAX_VIDEO_BYTES = 625 * 1024 * 1024 * 1024;
const TRANSFER_LEASE_MS = 2 * 60 * 1000;
const VERIFY_POLL_MS = 30 * 1000;
const TEMP_DISK_RESERVE_BYTES = 64 * 1024 * 1024;

function primaryProvider(video) {
  const platform = String(video?.platform || "").toLowerCase();
  if (platform === "vimeo" || String(video?.url || "").includes("vimeo.com")) {
    return "vimeo";
  }
  if (platform === "publitio" || video?.url) return "publitio";
  return "unknown";
}

function playbackDefaults(video) {
  const provider = primaryProvider(video);
  return {
    primaryProvider: provider,
    activeProvider: provider,
    fallbackEnabled: false,
    lastFailedProvider: null,
    lastPlaybackError: null,
    lastSuccessfulProvider: null,
    lastProviderFailureTimestamp: null,
  };
}

function millis(value) {
  if (typeof value?.toMillis === "function") return value.toMillis();
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function safeError(error, env = process.env) {
  let message =
    typeof error?.message === "string"
      ? error.message
      : "Internet Archive operation failed.";
  for (const secret of [
    env.INTERNET_ARCHIVE_ACCESS_KEY,
    env.INTERNET_ARCHIVE_SECRET_KEY,
  ]) {
    if (secret) message = message.split(secret).join("[redacted]");
  }
  return message
    .replace(/https?:\/\/\S+/gi, "[provider URL]")
    .replace(/authorization\s*:\s*low\s+\S+/gi, "Authorization: [redacted]")
    .slice(0, 400);
}

function statusError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function timestampAt(time) {
  return Timestamp.fromMillis(time);
}

function hashUploadSession(sessionId) {
  return crypto.createHash("sha256").update(sessionId).digest("hex");
}

async function hashFile(filePath) {
  const hash = crypto.createHash("md5");
  await new Promise((resolve, reject) => {
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", resolve);
  });
  return hash.digest("hex");
}

async function validateVideoHeader(filePath, mimeType) {
  const handle = await open(filePath, "r");
  const header = Buffer.alloc(16);
  let bytesRead;
  try {
    ({ bytesRead } = await handle.read(header, 0, header.length, 0));
  } finally {
    await handle.close();
  }
  if (mimeType === "video/webm") {
    return bytesRead >= 4 && header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  }
  return bytesRead >= 12 && header.toString("ascii", 4, 8) === "ftyp";
}

async function setVideoState(db, videoId, backupUpdates, playbackUpdates = {}) {
  const videoRef = db.collection("videos").doc(videoId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(videoRef);
    if (!snapshot.exists) return;
    const video = snapshot.data() || {};
    transaction.update(videoRef, {
      archiveBackup: {
        ...(video.archiveBackup || {}),
        ...backupUpdates,
      },
      playback: {
        ...playbackDefaults(video),
        ...(video.playback || {}),
        ...playbackUpdates,
      },
    });
  });
}

export function createArchiveBackupHandlers({
  db,
  env = process.env,
  archiveClient = createInternetArchiveClient({ env }),
  setIntervalImpl = setInterval,
  clearIntervalImpl = clearInterval,
  now = () => Date.now(),
  logger = console,
} = {}) {
  let workerTimer = null;
  let workerActive = false;
  let playbackReportCount = 0;
  let playbackReportResetAt = 0;
  const activeUploads = new Set();
  const transferReservations = new Map();

  async function updateBackup(videoId, updates, playbackUpdates = {}) {
    await setVideoState(db, videoId, updates, playbackUpdates);
  }

  async function status(_req, res) {
    const feature = archiveFeatureState(env);
    const missingCredentials =
      !env.INTERNET_ARCHIVE_ACCESS_KEY || !env.INTERNET_ARCHIVE_SECRET_KEY;
    const commercialMissing =
      env.INTERNET_ARCHIVE_COMMERCIAL_USE_CONFIRMED !== "true";
    const featureDisabled = env.INTERNET_ARCHIVE_ENABLED !== "true";
    return res.json({
      success: true,
      enabled: feature.enabled,
      playbackEnabled: feature.playbackEnabled,
      configured: feature.credentialsConfigured,
      automaticBackups: feature.enabled,
      configuration: {
        featureDisabled,
        credentialsMissing: missingCredentials,
        commercialConfirmationMissing: commercialMissing,
      },
      note: feature.enabled
        ? ""
        : "Backups remain disabled until their feature and commercial-use confirmations are enabled.",
    });
  }

  async function expireInterruptedTransfers() {
    if (!db) return;
    const snapshot = await db.collection("archiveBackupJobs").get();
    for (const jobSnapshot of snapshot.docs) {
      const job = jobSnapshot.data() || {};
      if (
        job.status !== "uploading" ||
        millis(job.leaseUntil) > now() ||
        activeUploads.has(jobSnapshot.id)
      ) {
        continue;
      }
      const message =
        job.stage === "transfer"
          ? "The upload to Render was interrupted. Select the original file again to retry."
          : "The Archive.org transfer was interrupted. Select the original file again to retry.";
      await jobSnapshot.ref.update({
        status: "failed",
        stage: "failed",
        lastError: message,
        leaseUntil: timestampAt(0),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(job.videoId, {
        status: "failed",
        stage: "failed",
        lastError: message,
        retry: {
          attempts: Number(job.retryCount || 0),
          verificationAttempts: Number(job.verificationAttempts || 0),
          nextAttemptAt: null,
        },
      });
    }
  }

  async function list(_req, res) {
    if (!db) {
      return res.status(503).json({
        success: false,
        error: "Video metadata storage is unavailable.",
      });
    }
    try {
      await expireInterruptedTransfers();
      const [feature, videoSnapshot, jobSnapshot] = await Promise.all([
        Promise.resolve(archiveFeatureState(env)),
        db.collection("videos").orderBy("createdAt", "desc").get(),
        db.collection("archiveBackupJobs").get(),
      ]);
      const jobs = new Map(jobSnapshot.docs.map((item) => [item.id, item.data()]));
      const videos = videoSnapshot.docs.map((snapshot) => {
        const video = snapshot.data() || {};
        const job = jobs.get(snapshot.id) || {};
        const backup = video.archiveBackup || {};
        const statusValue = backup.status || "not_uploaded";
        return {
          id: snapshot.id,
          title: video.title || "Untitled video",
          primaryProvider: primaryProvider(video),
          status: statusValue,
          stage: backup.stage || job.stage || "",
          archiveBackup: backup,
          sourceAvailable: false,
          requiresManualSource:
            statusValue !== "ready" &&
            !(statusValue === "processing" && (backup.stage || job.stage) === "verify"),
          retryCount: Number(job.retryCount || backup.retry?.attempts || 0),
        };
      });
      return res.json({
        success: true,
        enabled: feature.enabled,
        playbackEnabled: feature.playbackEnabled,
        videos,
      });
    } catch (error) {
      const details = structuredError(error, { operation: "list.archiveBackups" });
      logger.error("[archive] Could not list backup status:", details);
      if (isTransientGoogleError(error)) {
        return res.status(503).json({
          success: false,
          code: "BACKUP_STATUS_TEMPORARY",
          error: "Backup status is temporarily unavailable.",
          retryable: true,
          details: {
            code: details.code,
            statusCode: details.statusCode,
          },
        });
      }
      return res.status(500).json({
        success: false,
        code: "BACKUP_STATUS_LOAD_FAILED",
        error: "Could not load Archive.org backup status.",
        retryable: false,
        details: {
          code: details.code,
          statusCode: details.statusCode,
        },
      });
    }
  }

  async function beginUpload(req, res) {
    const videoId = String(req.params.videoId || "");
    const filename = sanitizeArchiveFilename(req.body?.originalFilename);
    const size = Number(req.body?.size);
    const mimeType = String(req.body?.mimeType || "").toLowerCase();
    if (!VIDEO_ID_PATTERN.test(videoId)) {
      return res.status(400).json({ success: false, error: "Invalid video ID." });
    }
    if (!VIDEO_TYPES.has(mimeType) || !Number.isSafeInteger(size) || size <= 0 || size > MAX_VIDEO_BYTES) {
      return res.status(400).json({
        success: false,
        error: "Select an MP4, WebM, or MOV video up to 625 GiB.",
      });
    }
    if (!archiveFeatureState(env).enabled) {
      return res.status(503).json({
        success: false,
        error: "Internet Archive backups are disabled or not configured.",
      });
    }
    if (!db) {
      return res.status(503).json({
        success: false,
        error: "Video metadata storage is unavailable.",
      });
    }

    const videoRef = db.collection("videos").doc(videoId);
    const jobRef = db.collection("archiveBackupJobs").doc(videoId);
    const uploadSessionId = crypto.randomUUID();
    let result = { status: "uploading", itemIdentifier: "" };
    try {
      await db.runTransaction(async (transaction) => {
        const [videoSnapshot, jobSnapshot] = await Promise.all([
          transaction.get(videoRef),
          transaction.get(jobRef),
        ]);
        if (!videoSnapshot.exists) {
          throw statusError("Video record was not found.", 404);
        }
        const video = videoSnapshot.data() || {};
        const oldJob = jobSnapshot.exists ? jobSnapshot.data() || {} : {};
        if (video.archiveBackup?.status === "ready") {
          result = {
            status: "ready",
            itemIdentifier: video.archiveBackup.itemIdentifier || "",
          };
          return;
        }
        if (
          oldJob.status === "processing" ||
          (oldJob.status === "uploading" && millis(oldJob.leaseUntil) > now())
        ) {
          throw statusError("A backup job is already active for this video.", 409);
        }

        const itemIdentifier =
          oldJob.itemIdentifier ||
          video.archiveBackup?.itemIdentifier ||
          createArchiveItemIdentifier(videoId);
        const preserveMultipart =
          oldJob.originalFilename === filename &&
          Number(oldJob.size) === size &&
          Boolean(oldJob.uploadId);
        const retryCount = Number(oldJob.retryCount || 0) + 1;
        const previousBackup = video.archiveBackup || {};
        transaction.set(jobRef, {
          videoId,
          title: String(video.title || filename).slice(0, 200),
          description: String(video.description || "").slice(0, 2000),
          primaryProvider: primaryProvider(video),
          status: "uploading",
          stage: "transfer",
          uploadSessionHash: hashUploadSession(uploadSessionId),
          itemIdentifier,
          originalFilename: filename,
          size,
          mimeType,
          checksum: preserveMultipart ? oldJob.checksum || null : null,
          uploadId: preserveMultipart ? oldJob.uploadId : "",
          uploadedParts: preserveMultipart ? oldJob.uploadedParts || [] : [],
          uploadProgressPercent: 0,
          transferProgressPercent: 0,
          retryCount,
          verificationAttempts: Number(oldJob.verificationAttempts || 0),
          nextAttemptAt: timestampAt(0),
          leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        transaction.update(videoRef, {
          archiveBackup: {
            ...previousBackup,
            provider: "internetarchive",
            itemIdentifier,
            originalFilename: filename,
            playbackUrl: null,
            itemPageUrl: archiveItemUrl(itemIdentifier),
            status: "uploading",
            stage: "transfer",
            transferProgressPercent: 0,
            uploadProgressPercent: 0,
            uploadTimestamp: null,
            verificationTimestamp: null,
            originalFileSize: size,
            mimeType,
            checksum: null,
            lastError: "",
            retry: {
              attempts: retryCount,
              verificationAttempts: Number(oldJob.verificationAttempts || 0),
              nextAttemptAt: null,
            },
          },
          playback: {
            ...playbackDefaults(video),
            ...(video.playback || {}),
            primaryProvider: primaryProvider(video),
            activeProvider: video.playback?.activeProvider || primaryProvider(video),
            fallbackEnabled: video.playback?.fallbackEnabled || false,
          },
        });
        result = { status: "uploading", itemIdentifier, uploadSessionId };
      });
      return res.status(result.status === "ready" ? 200 : 201).json({
        success: true,
        ...result,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      if (statusCode >= 500) {
        logger.error("[archive] Could not start backup upload:", safeError(error, env));
      }
      return res.status(statusCode).json({
        success: false,
        error: statusCode >= 500 ? "Could not start the Archive.org backup." : error.message,
      });
    }
  }

  async function transferHeartbeat(req, res, next) {
    const videoId = String(req.params.videoId || "");
    const sessionId = String(req.get("x-archive-upload-session") || "");
    if (!VIDEO_ID_PATTERN.test(videoId) || !sessionId) {
      return res.status(400).json({ success: false, error: "Upload session is missing." });
    }
    if (!db) {
      return res.status(503).json({ success: false, error: "Video metadata storage is unavailable." });
    }
    try {
      const jobRef = db.collection("archiveBackupJobs").doc(videoId);
      const snapshot = await jobRef.get();
      const job = snapshot.data() || {};
      if (
        !snapshot.exists ||
        job.status !== "uploading" ||
        job.stage !== "transfer" ||
        job.uploadSessionHash !== hashUploadSession(sessionId)
      ) {
        return res.status(409).json({
          success: false,
          error: "This upload session expired. Start again and select the original file.",
        });
      }
      const fileSystem = await statfs(tmpdir());
      const availableBytes = Number(fileSystem.bavail) * Number(fileSystem.bsize);
      const reservedBytes = Array.from(transferReservations.values()).reduce(
        (total, value) => total + value,
        0
      );
      if (Number(job.size) > availableBytes - reservedBytes - TEMP_DISK_RESERVE_BYTES) {
        const message = "Render temporary disk does not have enough free space for this original video.";
        await jobRef.update({
          status: "failed",
          stage: "failed",
          lastError: message,
          leaseUntil: timestampAt(0),
          updatedAt: FieldValue.serverTimestamp(),
        });
        await updateBackup(videoId, {
          status: "failed",
          stage: "failed",
          lastError: message,
        });
        return res.status(507).json({
          success: false,
          error: message,
        });
      }
      transferReservations.set(sessionId, Number(job.size));
      let reservationReleased = false;
      const releaseReservation = () => {
        if (reservationReleased) return;
        reservationReleased = true;
        transferReservations.delete(sessionId);
      };
      req.releaseArchiveReservation = releaseReservation;
      const heartbeat = setIntervalImpl(() => {
        void jobRef.update({
          leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
          updatedAt: FieldValue.serverTimestamp(),
        }).catch((error) => logger.warn("[archive] Transfer lease refresh failed:", safeError(error, env)));
      }, 30_000);
      heartbeat.unref?.();
      res.once("close", () => {
        clearIntervalImpl(heartbeat);
        if (!req.archiveSourceAccepted) releaseReservation();
      });
      req.archiveBackupJob = job;
      next();
    } catch (error) {
      logger.error("[archive] Could not validate upload session:", safeError(error, env));
      return res.status(500).json({
        success: false,
        error: "Could not validate the Archive.org upload session.",
      });
    }
  }

  async function failTransfer(req, res, error) {
    const videoId = String(req.params.videoId || "");
    const sessionId = String(req.get("x-archive-upload-session") || "");
    const limitError = error?.code === "LIMIT_FILE_SIZE";
    const message = limitError
      ? "The selected file exceeds the 625 GiB Archive.org upload limit."
      : safeError(error, env);
    try {
      if (db && VIDEO_ID_PATTERN.test(videoId) && sessionId) {
        const jobRef = db.collection("archiveBackupJobs").doc(videoId);
        const snapshot = await jobRef.get();
        if (
          snapshot.exists &&
          snapshot.data()?.uploadSessionHash === hashUploadSession(sessionId)
        ) {
          await jobRef.update({
            status: "failed",
            stage: "failed",
            lastError: message,
            leaseUntil: timestampAt(0),
            updatedAt: FieldValue.serverTimestamp(),
          });
          await updateBackup(videoId, {
            status: "failed",
            stage: "failed",
            lastError: message,
          });
        }
      }
    } catch (updateError) {
      logger.error("[archive] Could not record failed source transfer:", safeError(updateError, env));
    }
    const statusCode = limitError ? 413 : error?.statusCode || 400;
    return res.status(statusCode).json({ success: false, error: message });
  }

  async function receiveUpload(req, res) {
    const videoId = String(req.params.videoId || "");
    const sessionId = String(req.get("x-archive-upload-session") || "");
    const file = req.file;
    if (!file) {
      return failTransfer(req, res, statusError("Select an original video file.", 400));
    }
    let sourcePath = file.path;
    try {
      const jobRef = db.collection("archiveBackupJobs").doc(videoId);
      const snapshot = await jobRef.get();
      const job = snapshot.data() || {};
      if (
        !snapshot.exists ||
        job.status !== "uploading" ||
        job.stage !== "transfer" ||
        job.uploadSessionHash !== hashUploadSession(sessionId)
      ) {
        throw statusError("This upload session expired. Start again and select the original file.", 409);
      }
      const mimeType = String(file.mimetype || "").toLowerCase();
      if (!VIDEO_TYPES.has(mimeType) || Number(file.size) !== Number(job.size)) {
        throw statusError("The selected file does not match the video details submitted.", 400);
      }
      if (!(await validateVideoHeader(sourcePath, mimeType))) {
        throw statusError("The selected file content does not match its video type.", 400);
      }
      const checksum = await hashFile(sourcePath);
      const canResumeMultipart =
        job.checksum === checksum &&
        Number(job.size) === Number(file.size) &&
        job.originalFilename === sanitizeArchiveFilename(file.originalname);
      const originalFilename = sanitizeArchiveFilename(file.originalname);
      const updatedJob = {
        ...job,
        originalFilename,
        size: Number(file.size),
        mimeType,
        checksum,
        uploadId: canResumeMultipart ? job.uploadId || "" : "",
        uploadedParts: canResumeMultipart ? job.uploadedParts || [] : [],
        status: "uploading",
        stage: "archive_upload",
      };
      await jobRef.update({
        originalFilename,
        size: Number(file.size),
        mimeType,
        checksum,
        uploadId: updatedJob.uploadId,
        uploadedParts: updatedJob.uploadedParts,
        stage: "archive_upload",
        transferProgressPercent: 100,
        leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(videoId, {
        originalFilename,
        originalFileSize: Number(file.size),
        mimeType,
        checksum,
        stage: "archive_upload",
        transferProgressPercent: 100,
        lastError: "",
      });
      activeUploads.add(videoId);
      req.archiveSourceAccepted = true;
      void processUploadedFile(jobRef, updatedJob, sourcePath, req.releaseArchiveReservation).catch((error) => {
        logger.error("[archive] Backup task terminated unexpectedly:", safeError(error, env));
      });
      sourcePath = "";
      return res.status(202).json({
        success: true,
        status: "uploading",
        stage: "archive_upload",
        itemIdentifier: job.itemIdentifier,
      });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      const message = statusCode >= 500
        ? "Could not start the Archive.org transfer. Select the original file and retry."
        : error.message;
      if (statusCode >= 500) logger.error("[archive] Could not receive backup source:", safeError(error, env));
      await failTransfer(req, res, statusError(message, statusCode));
      return undefined;
    } finally {
      if (sourcePath) {
        await unlink(sourcePath).catch((error) => {
          if (error.code !== "ENOENT") logger.warn("[archive] Temporary source cleanup failed:", safeError(error, env));
        });
        req.releaseArchiveReservation?.();
      }
    }
  }

  async function processUploadedFile(jobRef, job, sourcePath, releaseReservation = () => {}) {
    const videoId = job.videoId;
    const heartbeat = setIntervalImpl(() => {
      void jobRef.update({
        leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
        updatedAt: FieldValue.serverTimestamp(),
      }).catch((error) => logger.warn("[archive] Archive transfer lease refresh failed:", safeError(error, env)));
    }, 30_000);
    heartbeat.unref?.();
    let lastProgressPercent = 0;
    let lastProgressAt = now();
    let progressWrite = Promise.resolve();
    const reportProgress = (uploadedBytes) => {
      const percent = Math.min(99, Math.max(0, Math.floor((uploadedBytes / job.size) * 100)));
      if (percent <= lastProgressPercent && now() - lastProgressAt < 5000) return;
      lastProgressPercent = Math.max(lastProgressPercent, percent);
      lastProgressAt = now();
      const progress = lastProgressPercent;
      progressWrite = progressWrite.then(async () => {
        await jobRef.update({
          uploadedBytes: Math.min(Number(job.size), uploadedBytes),
          uploadProgressPercent: progress,
          leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
          updatedAt: FieldValue.serverTimestamp(),
        });
        await updateBackup(videoId, {
          status: "uploading",
          stage: "archive_upload",
          uploadProgressPercent: progress,
        });
      }).catch((error) => logger.warn("[archive] Upload progress update failed:", safeError(error, env)));
    };
    try {
      await updateBackup(videoId, {
        status: "uploading",
        stage: "archive_upload",
        uploadProgressPercent: Number(job.uploadProgressPercent || 0),
        lastError: "",
      });
      await archiveClient.upload({
        itemIdentifier: job.itemIdentifier,
        filename: job.originalFilename,
        mimeType: job.mimeType,
        title: job.title,
        description: job.description,
        size: Number(job.size),
        sourceFile: {
          createReadStream: (options) => createReadStream(sourcePath, options),
        },
        uploadId: job.uploadId || "",
        uploadedParts: job.uploadedParts || [],
        onProgress: reportProgress,
        onUploadId: (uploadId) => jobRef.update({
          uploadId,
          updatedAt: FieldValue.serverTimestamp(),
        }),
        onPartUploaded: (part) => jobRef.update({
          uploadedParts: FieldValue.arrayUnion(part),
          updatedAt: FieldValue.serverTimestamp(),
        }),
      });
      await progressWrite;
      const nextAttemptAt = timestampAt(now());
      await jobRef.update({
        status: "processing",
        stage: "verify",
        uploadProgressPercent: 100,
        uploadTimestamp: FieldValue.serverTimestamp(),
        nextAttemptAt,
        leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(videoId, {
        status: "processing",
        stage: "verify",
        uploadProgressPercent: 100,
        uploadTimestamp: FieldValue.serverTimestamp(),
        lastError: "",
      });
      await verifyJob(jobRef, { ...job, stage: "verify", status: "processing" });
    } catch (error) {
      await progressWrite;
      const message = safeError(error, env);
      logger.error("[archive] Backup upload failed:", message);
      await jobRef.update({
        status: "failed",
        stage: "failed",
        retryCount: Number(job.retryCount || 0),
        lastError: message,
        leaseUntil: timestampAt(0),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(videoId, {
        status: "failed",
        stage: "failed",
        lastError: message,
        retry: {
          attempts: Number(job.retryCount || 0),
          verificationAttempts: Number(job.verificationAttempts || 0),
          nextAttemptAt: null,
        },
      });
    } finally {
      clearIntervalImpl(heartbeat);
      activeUploads.delete(videoId);
      releaseReservation();
      await unlink(sourcePath).catch((error) => {
        if (error.code !== "ENOENT") logger.warn("[archive] Temporary source cleanup failed:", safeError(error, env));
      });
    }
  }

  async function verifyJob(jobRef, job) {
    const attempts = Number(job.verificationAttempts || 0) + 1;
    try {
      const result = await archiveClient.verify({
        itemIdentifier: job.itemIdentifier,
        filename: job.originalFilename,
        mimeType: job.mimeType,
        expectedSize: Number(job.size),
        expectedChecksum: job.checksum || null,
      });
      if (!result.ready) {
        const elapsed = now() - millis(job.createdAt);
        const terminal =
          result.status === "verification_failed" ||
          attempts >= ARCHIVE_VERIFY_RETRY_LIMIT ||
          elapsed >= 24 * 60 * 60 * 1000;
        const statusValue = terminal ? "verification_failed" : "processing";
        const nextAttemptAt = timestampAt(
          now() + Math.min(15 * 60 * 1000, VERIFY_POLL_MS * 2 ** Math.min(attempts - 1, 5))
        );
        await jobRef.update({
          status: statusValue,
          stage: "verify",
          verificationAttempts: attempts,
          lastError: result.reason || "",
          nextAttemptAt,
          leaseUntil: timestampAt(0),
          updatedAt: FieldValue.serverTimestamp(),
        });
        await updateBackup(job.videoId, {
          status: statusValue,
          stage: "verify",
          lastError: result.reason || "",
          retry: {
            attempts: Number(job.retryCount || 0),
            verificationAttempts: attempts,
            nextAttemptAt,
          },
        });
        return;
      }

      await jobRef.update({
        status: "ready",
        stage: "complete",
        verificationAttempts: attempts,
        lastError: "",
        nextAttemptAt: timestampAt(0),
        leaseUntil: timestampAt(0),
        verifiedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(
        job.videoId,
        {
          provider: "internetarchive",
          itemIdentifier: job.itemIdentifier,
          originalFilename: result.filename,
          playbackUrl: result.playbackUrl,
          itemPageUrl: result.itemUrl || archiveItemUrl(job.itemIdentifier),
          status: "ready",
          stage: "complete",
          uploadTimestamp: job.uploadTimestamp || FieldValue.serverTimestamp(),
          verificationTimestamp: FieldValue.serverTimestamp(),
          originalFileSize: result.size || job.size,
          mimeType: result.mimeType || job.mimeType,
          checksum: result.checksum || job.checksum || null,
          lastError: "",
          retry: {
            attempts: Number(job.retryCount || 0),
            verificationAttempts: attempts,
            nextAttemptAt: null,
          },
        },
        {
          activeProvider: job.primaryProvider || "unknown",
          fallbackEnabled: archiveFeatureState(env).playbackEnabled,
        }
      );
    } catch (error) {
      const message = safeError(error, env);
      const terminal = attempts >= ARCHIVE_VERIFY_RETRY_LIMIT;
      const statusValue = terminal ? "verification_failed" : "processing";
      const nextAttemptAt = timestampAt(
        now() + Math.min(15 * 60 * 1000, VERIFY_POLL_MS * 2 ** Math.min(attempts - 1, 5))
      );
      await jobRef.update({
        status: statusValue,
        stage: "verify",
        verificationAttempts: attempts,
        lastError: message,
        nextAttemptAt,
        leaseUntil: timestampAt(0),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(job.videoId, {
        status: statusValue,
        stage: "verify",
        lastError: message,
        retry: {
          attempts: Number(job.retryCount || 0),
          verificationAttempts: attempts,
          nextAttemptAt,
        },
      });
    }
  }

  async function retry(req, res) {
    const videoId = String(req.params.videoId || "");
    if (!VIDEO_ID_PATTERN.test(videoId)) {
      return res.status(400).json({ success: false, error: "Invalid video ID." });
    }
    if (!archiveFeatureState(env).enabled || !db) {
      return res.status(503).json({
        success: false,
        error: "Internet Archive backups are disabled or not configured.",
      });
    }
    try {
      const jobRef = db.collection("archiveBackupJobs").doc(videoId);
      const videoRef = db.collection("videos").doc(videoId);
      const [jobSnapshot, videoSnapshot] = await Promise.all([jobRef.get(), videoRef.get()]);
      if (!videoSnapshot.exists) throw statusError("Video record was not found.", 404);
      if (!jobSnapshot.exists || jobSnapshot.data()?.status !== "verification_failed") {
        throw statusError("Select the original video file again to retry this backup.", 409);
      }
      const job = jobSnapshot.data();
      await jobRef.update({
        status: "processing",
        stage: "verify",
        verificationAttempts: 0,
        lastError: "",
        nextAttemptAt: timestampAt(now()),
        leaseUntil: timestampAt(0),
        updatedAt: FieldValue.serverTimestamp(),
      });
      await updateBackup(videoId, {
        status: "processing",
        stage: "verify",
        lastError: "",
        retry: {
          attempts: Number(job.retryCount || 0),
          verificationAttempts: 0,
          nextAttemptAt: timestampAt(now()),
        },
      });
      void pumpWorker();
      return res.status(202).json({ success: true, status: "processing", stage: "verify" });
    } catch (error) {
      const statusCode = error.statusCode || 500;
      return res.status(statusCode).json({
        success: false,
        error: statusCode >= 500 ? "Could not retry Archive.org verification." : error.message,
      });
    }
  }

  async function recordPlayback(req, res) {
    const videoId = String(req.params.videoId || "");
    const { event, provider, reason } = req.body || {};
    if (
      !VIDEO_ID_PATTERN.test(videoId) ||
      !PUBLIC_PROVIDERS.has(provider) ||
      !["success", "failure"].includes(event) ||
      (event === "failure" && !PLAYBACK_REASONS.has(reason))
    ) {
      return res.status(400).json({ success: false, error: "Invalid playback report." });
    }
    if (playbackReportResetAt <= now()) {
      playbackReportCount = 0;
      playbackReportResetAt = now() + 60_000;
    }
    if (playbackReportCount >= 600) {
      return res.status(429).json({ success: false, error: "Playback report rate limit exceeded." });
    }
    playbackReportCount += 1;
    if (!db) {
      return res.status(503).json({ success: false, error: "Playback reporting is unavailable." });
    }
    try {
      const videoRef = db.collection("videos").doc(videoId);
      await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(videoRef);
        if (!snapshot.exists) throw statusError("Video record was not found.", 404);
        const video = snapshot.data() || {};
        if (
          provider === "internetarchive" &&
          (video.archiveBackup?.status !== "ready" ||
            !archiveFeatureState(env).playbackEnabled)
        ) {
          throw statusError("Archive.org playback is not enabled for this video.", 409);
        }
        const playback = {
          ...playbackDefaults(video),
          ...(video.playback || {}),
          primaryProvider: primaryProvider(video),
        };
        if (event === "failure") {
          Object.assign(playback, {
            lastFailedProvider: provider,
            lastPlaybackError: reason,
            lastProviderFailureTimestamp: FieldValue.serverTimestamp(),
          });
        } else {
          Object.assign(playback, {
            activeProvider: provider,
            lastSuccessfulProvider: provider,
          });
        }
        transaction.update(videoRef, { playback });
      });
      return res.json({ success: true });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        success: false,
        error: error.statusCode ? error.message : "Could not record playback status.",
      });
    }
  }

  async function pumpWorker() {
    if (!db || workerActive || !archiveFeatureState(env).enabled) return;
    workerActive = true;
    try {
      await expireInterruptedTransfers();
      const snapshot = await db.collection("archiveBackupJobs").get();
      for (const candidate of snapshot.docs) {
        const job = candidate.data() || {};
        if (
          !["processing", "verification_failed"].includes(job.status) ||
          job.stage !== "verify" ||
          millis(job.nextAttemptAt) > now() ||
          millis(job.leaseUntil) > now()
        ) {
          continue;
        }
        const claimed = await db.runTransaction(async (transaction) => {
          const latest = await transaction.get(candidate.ref);
          const current = latest.data() || {};
          if (
            !latest.exists ||
            !["processing", "verification_failed"].includes(current.status) ||
            current.stage !== "verify" ||
            millis(current.nextAttemptAt) > now() ||
            millis(current.leaseUntil) > now()
          ) {
            return null;
          }
          transaction.update(candidate.ref, {
            status: "processing",
            leaseUntil: timestampAt(now() + TRANSFER_LEASE_MS),
            updatedAt: FieldValue.serverTimestamp(),
          });
          return { ...current, status: "processing" };
        });
        if (claimed) await verifyJob(candidate.ref, claimed);
      }
    } catch (error) {
      logger.error("[archive] Backup verification worker failed:", safeError(error, env));
    } finally {
      workerActive = false;
    }
  }

  function startWorker() {
    if (workerTimer || !archiveFeatureState(env).enabled || !db) return () => {};
    void pumpWorker();
    workerTimer = setIntervalImpl(() => void pumpWorker(), 60_000);
    workerTimer.unref?.();
    return () => {
      if (workerTimer) clearIntervalImpl(workerTimer);
      workerTimer = null;
    };
  }

  return {
    status,
    list,
    beginUpload,
    transferHeartbeat,
    receiveUpload,
    failTransfer,
    retry,
    recordPlayback,
    pumpWorker,
    startWorker,
  };
}

export { primaryProvider, archivePublicUrl };
