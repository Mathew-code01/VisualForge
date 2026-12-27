import https from "node:https";
import { Readable } from "node:stream";
import { URL } from "node:url";

const ARCHIVE_ENDPOINT = "https://s3.us.archive.org";
const ARCHIVE_DOWNLOAD = "https://archive.org/download";
const ARCHIVE_METADATA = "https://archive.org/metadata";
const MAX_REDIRECTS = 5;
const MAX_RETRIES = 3;
const MULTIPART_THRESHOLD = 100 * 1024 * 1024;
const MULTIPART_PART_SIZE = 64 * 1024 * 1024;

export function createArchiveItemIdentifier(videoId) {
  const normalized = String(videoId || "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `gamepoint-video-${normalized || "unknown"}`.slice(0, 100);
}

export function sanitizeArchiveFilename(filename) {
  const value = String(filename || "video.mp4")
    .replace(/[\\/]/g, "_")
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code > 31 && code !== 127;
    })
    .join("")
    .trim();
  return value && value !== "." && value !== ".." ? value.slice(0, 240) : "video.mp4";
}

export function archivePublicUrl(itemIdentifier, filename) {
  return `${ARCHIVE_DOWNLOAD}/${encodeURIComponent(itemIdentifier)}/${encodeURIComponent(
    sanitizeArchiveFilename(filename)
  )}`;
}

export function archiveItemUrl(itemIdentifier) {
  return `https://archive.org/details/${encodeURIComponent(itemIdentifier)}`;
}

export function archiveFeatureState(env = process.env) {
  const credentialsConfigured = Boolean(
    env.INTERNET_ARCHIVE_ACCESS_KEY &&
      env.INTERNET_ARCHIVE_SECRET_KEY
  );
  const enabled =
    env.INTERNET_ARCHIVE_ENABLED === "true" &&
    env.INTERNET_ARCHIVE_COMMERCIAL_USE_CONFIRMED === "true" &&
    credentialsConfigured;

  return {
    credentialsConfigured,
    enabled,
    playbackEnabled:
      enabled && env.INTERNET_ARCHIVE_PLAYBACK_ENABLED === "true",
  };
}

function encodeMetadata(value) {
  return `uri(${encodeURIComponent(String(value || ""))})`;
}

function responseError(status, body = "") {
  const message = String(body || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
  const error = new Error(
    message || `Internet Archive request failed (${status}).`
  );
  error.statusCode = status;
  return error;
}

function allowedArchiveHost(hostname) {
  return hostname === "archive.org" || hostname.endsWith(".archive.org");
}

function requestOnce(
  url,
  { method, headers, bodyFactory, contentLength, timeoutMs, onProgress }
) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    if (target.protocol !== "https:" || !allowedArchiveHost(target.hostname)) {
      reject(new Error("Internet Archive returned an unsupported redirect."));
      return;
    }

    const requestHeaders = { ...headers };
    if (Number.isFinite(contentLength)) {
      requestHeaders["Content-Length"] = String(contentLength);
    }
    const hasBody = typeof bodyFactory === "function";
    if (hasBody) requestHeaders.Expect = "100-continue";

    const request = https.request(
      target,
      { method, headers: requestHeaders },
      (response) => {
        const chunks = [];
        let totalBytes = 0;
        response.on("data", (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes <= 1024 * 1024) chunks.push(chunk);
        });
        response.on("end", () => {
          resolve({
            status: response.statusCode || 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );

    const timeout = setTimeout(() => {
      request.destroy(new Error("Internet Archive request timed out."));
    }, timeoutMs);
    request.on("close", () => clearTimeout(timeout));
    request.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    let bodyStarted = false;
    const sendBody = () => {
      if (bodyStarted || request.destroyed) return;
      bodyStarted = true;
      let source;
      try {
        source = bodyFactory();
      } catch (error) {
        request.destroy(error);
        return;
      }
      if (onProgress) source.on("data", (chunk) => onProgress(chunk.length));
      source.on("error", (error) => request.destroy(error));
      source.pipe(request);
    };

    if (hasBody) {
      request.on("continue", sendBody);
      request.flushHeaders();
      setTimeout(sendBody, 1500).unref?.();
    } else {
      request.end();
    }
  });
}

async function requestArchive({
  url,
  method,
  env,
  headers = {},
  bodyFactory,
  contentLength,
  timeoutMs = 15 * 60 * 1000,
  allowStatuses = [],
  onProgress,
  transport = requestOnce,
}) {
  let target = url;
  for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
    const response = await transport(target, {
      method,
      headers: {
        Authorization: `LOW ${env.INTERNET_ARCHIVE_ACCESS_KEY}:${env.INTERNET_ARCHIVE_SECRET_KEY}`,
        ...headers,
      },
      bodyFactory,
      contentLength,
      timeoutMs,
      onProgress,
    });
    if ([301, 302, 307, 308].includes(response.status)) {
      const location = response.headers?.location;
      if (!location || redirect === MAX_REDIRECTS) {
        throw new Error("Internet Archive redirect limit was reached.");
      }
      target = new URL(location, target).toString();
      continue;
    }
    if (allowStatuses.includes(response.status)) return response;
    if (response.status === 429 || response.status >= 500) {
      const error = responseError(response.status, response.body);
      const retryAfter = response.headers?.["retry-after"];
      if (retryAfter) {
        const seconds = Number(retryAfter);
        const dateDelay = Date.parse(retryAfter) - Date.now();
        error.retryAfterMs = Number.isFinite(seconds)
          ? seconds * 1000
          : Number.isFinite(dateDelay)
            ? Math.max(0, dateDelay)
            : 0;
      }
      throw error;
    }
    if (response.status < 200 || response.status >= 300) {
      throw responseError(response.status, response.body);
    }
    return response;
  }
  throw new Error("Internet Archive redirect limit was reached.");
}

function xmlValue(xml, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = String(xml).match(new RegExp(`<${escaped}>([\\s\\S]*?)</${escaped}>`));
  return match?.[1]
    ?.replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'") || "";
}

function parseMultipartParts(xml) {
  const parts = [];
  for (const match of String(xml).matchAll(/<Part>([\s\S]*?)<\/Part>/g)) {
    const number = Number(xmlValue(match[1], "PartNumber"));
    const size = Number(xmlValue(match[1], "Size"));
    const etag = xmlValue(match[1], "ETag");
    if (number > 0 && Number.isFinite(size) && etag) {
      parts.push({ number, size, etag });
    }
  }
  return parts;
}

function metadataHeaders({ title, description, filename, mimeType }) {
  return {
    "Content-Type": mimeType,
    "x-archive-auto-make-bucket": "1",
    "x-archive-meta-mediatype": "movies",
    "x-archive-meta-title": encodeMetadata(title),
    "x-archive-meta-description": encodeMetadata(description),
    "x-archive-meta-original-filename": encodeMetadata(filename),
  };
}

function objectUrl(itemIdentifier, filename) {
  return `${ARCHIVE_ENDPOINT}/${encodeURIComponent(itemIdentifier)}/${encodeURIComponent(
    sanitizeArchiveFilename(filename)
  )}`;
}

export function createInternetArchiveClient({
  env = process.env,
  transport = requestOnce,
  fetchImpl = (...args) => fetch(...args),
  now = () => Date.now(),
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
} = {}) {
  const request = (options) =>
    requestArchive({ ...options, env, transport });

  async function retry(operation) {
    let lastError;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        const status = Number(error.statusCode || error.status);
        if (status && status < 500 && status !== 429) throw error;
        if (attempt + 1 < MAX_RETRIES) {
          const backoff = 500 * (2 ** attempt);
          await wait(Math.min(60_000, Math.max(backoff, error.retryAfterMs || 0)));
        }
      }
    }
    throw lastError || new Error("Internet Archive request failed.");
  }

  async function upload({
    itemIdentifier,
    filename,
    mimeType,
    title,
    description,
    size,
    sourceFile,
    uploadId,
    uploadedParts = [],
    forceUpload = false,
    onUploadId = () => {},
    onPartUploaded = () => {},
    onProgress = () => {},
  }) {
    const safeFilename = sanitizeArchiveFilename(filename);
    const url = objectUrl(itemIdentifier, safeFilename);
    const baseHeaders = metadataHeaders({
      title,
      description,
      filename: safeFilename,
      mimeType,
    });

    const head = await request({
      url,
      method: "HEAD",
      headers: baseHeaders,
      allowStatuses: [404],
    });
    if (head.status >= 200 && head.status < 300 && !forceUpload) {
      return { itemIdentifier, filename: safeFilename, alreadyPresent: true };
    }

    if (size < MULTIPART_THRESHOLD) {
      await retry(() =>
        request({
          url,
          method: "PUT",
          headers: baseHeaders,
          contentLength: size,
          bodyFactory: () => sourceFile.createReadStream(),
          onProgress: (transferred) => onProgress(transferred),
        })
      );
      onProgress(size);
      return { itemIdentifier, filename: safeFilename, alreadyPresent: false };
    }

    let currentUploadId = uploadId;
    if (!currentUploadId) {
      const initiated = await retry(() =>
        request({
          url: `${url}?uploads`,
          method: "POST",
          headers: baseHeaders,
        })
      );
      currentUploadId = xmlValue(initiated.body, "UploadId");
      if (!currentUploadId) {
        throw new Error("Internet Archive did not return a multipart upload ID.");
      }
      await onUploadId(currentUploadId);
    }

    let parts = uploadedParts;
    if (uploadId) {
      const listed = await request({
        url: `${url}?uploadId=${encodeURIComponent(currentUploadId)}`,
        method: "GET",
      });
      parts = parseMultipartParts(listed.body);
    }

    const completedParts = [];
    for (let offset = 0, partNumber = 1; offset < size; partNumber += 1) {
      const length = Math.min(MULTIPART_PART_SIZE, size - offset);
      const existing = parts.find(
        (part) => part.number === partNumber && part.size === length
      );
      if (existing) {
        completedParts.push(existing);
        offset += length;
        onProgress(offset);
        continue;
      }

      const start = offset;
      const end = offset + length - 1;
      const uploaded = await retry(() =>
        request({
          url: `${url}?partNumber=${partNumber}&uploadId=${encodeURIComponent(currentUploadId)}`,
          method: "PUT",
          headers: { "Content-Type": mimeType },
          contentLength: length,
          bodyFactory: () => sourceFile.createReadStream({ start, end }),
          onProgress: (transferred) => onProgress(start + transferred),
        })
      );
      const etag = String(uploaded.headers?.etag || "").replace(/^"|"$/g, "");
      if (!etag) throw new Error(`Internet Archive did not confirm multipart part ${partNumber}.`);
      const part = { number: partNumber, size: length, etag };
      completedParts.push(part);
      await onPartUploaded(part);
      offset += length;
      onProgress(offset);
    }

    const completionXml = [
      "<CompleteMultipartUpload>",
      ...completedParts.map(
        (part) =>
          `<Part><PartNumber>${part.number}</PartNumber><ETag>"${part.etag}"</ETag></Part>`
      ),
      "</CompleteMultipartUpload>",
    ].join("");
    await retry(() =>
      request({
        url: `${url}?uploadId=${encodeURIComponent(currentUploadId)}`,
        method: "POST",
        headers: { "Content-Type": "application/xml" },
        bodyFactory: () => Readable.from([completionXml]),
        contentLength: Buffer.byteLength(completionXml),
      })
    );

    return { itemIdentifier, filename: safeFilename, alreadyPresent: false };
  }

  async function verify({
    itemIdentifier,
    filename,
    mimeType,
    expectedSize,
    expectedChecksum,
  }) {
    const safeFilename = sanitizeArchiveFilename(filename);
    const metadataResponse = await fetchImpl(
      `${ARCHIVE_METADATA}/${encodeURIComponent(itemIdentifier)}`,
      { headers: { "Accept-Encoding": "gzip, deflate" } }
    );
    if (!metadataResponse.ok) {
      return { ready: false, status: "processing", reason: "Item metadata is not available yet." };
    }

    const item = await metadataResponse.json();
    const file = item?.files?.find((entry) => entry.name === safeFilename);
    if (!file) {
      return { ready: false, status: "processing", reason: "The original file is still being ingested." };
    }
    if (expectedSize && Number(file.size) !== Number(expectedSize)) {
      return {
        ready: false,
        status: "processing",
        reason: "The archive is still indexing the uploaded file size.",
      };
    }
    const verifiedSize = Number(expectedSize || file.size);
    if (!Number.isSafeInteger(verifiedSize) || verifiedSize < 2) {
      return {
        ready: false,
        status: "verification_failed",
        reason: "The archived file size could not be verified.",
      };
    }
    if (expectedChecksum && !file.md5) {
      return {
        ready: false,
        status: "processing",
        reason: "The archive checksum is not available yet.",
      };
    }
    if (
      expectedChecksum &&
      String(file.md5).toLowerCase() !== String(expectedChecksum).toLowerCase()
    ) {
      return {
        ready: false,
        status: "processing",
        reason: "The archive is still indexing the uploaded file checksum.",
      };
    }

    const playbackUrl = archivePublicUrl(itemIdentifier, safeFilename);
    const headResponse = await fetchImpl(playbackUrl, { method: "HEAD" });
    if (!headResponse.ok) {
      return { ready: false, status: "processing", reason: "The public download is not available yet." };
    }
    const headSize = Number(headResponse.headers.get("content-length"));
    if (!Number.isSafeInteger(headSize) || headSize !== verifiedSize) {
      return {
        ready: false,
        status: "processing",
        reason: "The public download size does not match the archived file yet.",
      };
    }

    const rangeResponse = await fetchImpl(playbackUrl, {
      headers: { Range: "bytes=0-1" },
    });
    const contentRange = String(rangeResponse.headers.get("content-range") || "");
    const rangeMatch = contentRange.match(/^bytes (\d+)-(\d+)\/(\d+)$/i);
    if (
      rangeResponse.status !== 206 ||
      !rangeMatch ||
      Number(rangeMatch[1]) !== 0 ||
      Number(rangeMatch[2]) !== 1 ||
      Number(rangeMatch[3]) !== verifiedSize
    ) {
      await rangeResponse.body?.cancel?.();
      return {
        ready: false,
        status: "processing",
        reason: "The public download endpoint is not ready for byte-range playback yet.",
      };
    }
    await rangeResponse.body?.cancel?.();

    const responseType = String(headResponse.headers.get("content-type") || "").split(";")[0];
    if (responseType && !responseType.startsWith("video/")) {
      return {
        ready: false,
        status: "verification_failed",
        reason: "The public download is not served with a video content type.",
      };
    }

    return {
      ready: true,
      status: "ready",
      filename: safeFilename,
      playbackUrl,
      itemUrl: archiveItemUrl(itemIdentifier),
      size: verifiedSize,
      mimeType: responseType || mimeType,
      checksum: file.md5 || file.sha1 || null,
      verifiedAt: now(),
    };
  }

  return { upload, verify };
}

export const ARCHIVE_RETRY_LIMIT = 8;
export const ARCHIVE_VERIFY_RETRY_LIMIT = 24;
