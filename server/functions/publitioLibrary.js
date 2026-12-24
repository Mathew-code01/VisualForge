import crypto from "crypto";

const PUBLITIO_API_BASE = "https://api.publit.io/v1";
const PUBLITIO_LIST_LIMIT = 1000;
const MAX_PUBLITIO_PAGES = 100;
const VIDEO_CATEGORIES = new Set([
  "Video Editing",
  "Corporate",
  "Commercial",
  "Motivational",
  "Sports",
  "Social Media Content",
  "Promotional Video",
  "Motion Design",
  "Explainer",
  "Event Promo",
  "Documentary",
]);
const VIDEO_SECTIONS = {
  home: ["hero", "featured"],
  services: ["hero", "featured"],
  work: ["hero", "featured"],
  about: ["hero", "featured"],
  insights: ["hero", "featured"],
  contact: ["hero", "featured"],
};
const PAGE_KEYS = Object.keys(VIDEO_SECTIONS);
const VIDEO_STATUSES = new Set(["active", "draft", "archived"]);
const VIDEO_PRIORITIES = new Set(["low", "normal", "high"]);
const ASSET_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;

class PublitioApiError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.statusCode = statusCode;
  }
}

function getCredentials() {
  const { PUBLITIO_API_KEY: apiKey, PUBLITIO_API_SECRET: apiSecret } = process.env;
  if (!apiKey || !apiSecret) {
    throw new PublitioApiError("Publitio integration is not configured.", 503);
  }
  return { apiKey, apiSecret };
}

function signedQuery(apiSecret, apiKey, params = {}) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomBytes(4).toString("hex");
  const signature = crypto
    .createHash("sha1")
    .update(timestamp + nonce + apiSecret)
    .digest("hex");

  return new URLSearchParams({
    ...params,
    api_key: apiKey,
    api_timestamp: timestamp,
    api_nonce: nonce,
    api_signature: signature,
  });
}

function safeProviderMessage(payload, credentials) {
  const message =
    payload?.error?.message ||
    payload?.message ||
    "Publitio could not complete the request.";
  let safeMessage =
    typeof message === "string" ? message : "Publitio could not complete the request.";

  for (const secret of Object.values(credentials)) {
    if (secret) safeMessage = safeMessage.split(secret).join("[redacted]");
  }
  return safeMessage.slice(0, 500);
}

function normalizedUrlPath(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    if (hostname !== "publit.io" && !hostname.endsWith(".publit.io")) {
      return null;
    }
    return url.pathname.replace(/\/+$/, "") || "/";
  } catch {
    return null;
  }
}

function isPublitioRecord(data) {
  const platform = String(data?.platform || "").trim().toLowerCase();
  return platform === "publitio" || platform === "";
}

function assetMatchesRecord(asset, record) {
  if (!record || typeof record !== "object") return false;
  const data = record.data || record;
  const resourceId = String(data.resourceId || "").trim();

  if (
    resourceId === asset.id &&
    isPublitioRecord(data)
  ) {
    return true;
  }

  const assetPaths = new Set(
    [
      asset.url,
      asset.streamUrl,
      asset.shortUrl,
      asset.embedUrl,
      asset.downloadUrl,
    ]
      .map(normalizedUrlPath)
      .filter(Boolean)
  );
  const existingPath = normalizedUrlPath(data.url);
  return Boolean(existingPath && assetPaths.has(existingPath));
}

function normalizeAsset(file) {
  const id = typeof file?.id === "string" ? file.id.trim() : "";
  if (!ASSET_ID_PATTERN.test(id)) return null;

  const extension = typeof file.extension === "string" ? file.extension : "";
  const originalFilename =
    [file.original_filename, file.filename, file.file_name].find(
      (value) => typeof value === "string" && value.trim()
    ) || null;
  const title =
    typeof file.title === "string" && file.title.trim()
      ? file.title.trim()
      : "";
  const titleSource = originalFilename || title;
  const fileExtension = extension ? `.${extension.toLowerCase()}` : "";
  const suggestedTitle =
    fileExtension && titleSource.toLowerCase().endsWith(fileExtension)
      ? titleSource.slice(0, -fileExtension.length).trim()
      : titleSource.trim();
  const width = Number(file.width) || 0;
  const height = Number(file.height) || 0;
  const durationValue = file.duration;

  return {
    id,
    publicId: typeof file.public_id === "string" ? file.public_id : "",
    originalFilename,
    title,
    suggestedTitle: suggestedTitle || title,
    description: typeof file.description === "string" ? file.description : "",
    tags:
      typeof file.tags === "string"
        ? file.tags.split(/[,\s]+/).filter(Boolean)
        : Array.isArray(file.tags)
          ? file.tags.filter((tag) => typeof tag === "string")
          : [],
    url: typeof file.url_preview === "string" ? file.url_preview : "",
    streamUrl: typeof file.url_stream === "string" ? file.url_stream : "",
    shortUrl: typeof file.url_short === "string" ? file.url_short : "",
    embedUrl: typeof file.url_embed === "string" ? file.url_embed : "",
    downloadUrl: typeof file.url_download === "string" ? file.url_download : "",
    thumbnail:
      typeof file.url_thumbnail === "string" ? file.url_thumbnail : "",
    size: Number.isFinite(Number(file.size)) ? Number(file.size) : 0,
    duration:
      durationValue !== null &&
      durationValue !== undefined &&
      durationValue !== "" &&
      Number.isFinite(Number(durationValue))
      ? Number(file.duration)
      : null,
    width,
    height,
    resolution: width && height ? `${width}x${height}` : "",
    mimeType:
      typeof file.mime_type === "string"
        ? file.mime_type
        : typeof file.mimetype === "string"
          ? file.mimetype
          : "",
    extension,
    createdAt: typeof file.created_at === "string" ? file.created_at : null,
    type: typeof file.type === "string" ? file.type : "",
    privacy: typeof file.privacy === "string" ? file.privacy : "",
    options: {
      hls: typeof file.option_hls === "string" ? file.option_hls : "",
      download:
        typeof file.option_download === "string" ? file.option_download : "",
      ads: typeof file.option_ad === "string" ? file.option_ad : "",
      transform:
        typeof file.option_transform === "string"
          ? file.option_transform
          : "",
    },
  };
}

function isVideoAsset(file) {
  return (
    String(file?.type || "").toLowerCase() === "video" ||
    String(file?.mime_type || file?.mimetype || "")
      .toLowerCase()
      .startsWith("video/")
  );
}

async function requestPublitio(url, credentials, fetchImpl, retryRateLimit = true) {
  const maxAttempts = retryRateLimit ? 3 : 1;
  let lastError;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(20000),
      });
    } catch (error) {
      if (error?.name === "TimeoutError" || error?.name === "AbortError") {
        throw new PublitioApiError("Publitio request timed out.", 504);
      }
      throw new PublitioApiError("Unable to reach Publitio.", 502);
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new PublitioApiError("Publitio returned an unreadable response.", 502);
    }

    if (response.ok && payload?.success === true) return payload;

    const statusCode = response.status || 502;
    const providerMessage = safeProviderMessage(payload, credentials);
    if (
      attempt < maxAttempts - 1 &&
      (statusCode === 429 || statusCode >= 500)
    ) {
      const retryAfter = Number(response.headers?.get?.("retry-after"));
      const delay = Number.isFinite(retryAfter)
        ? Math.min(Math.max(retryAfter, 0), 3) * 1000
        : 250 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }

    lastError = new PublitioApiError(
      providerMessage,
      statusCode === 404 ? 404 : statusCode === 429 ? 429 : 502
    );
    break;
  }

  throw lastError || new PublitioApiError("Publitio request failed.", 502);
}

async function fetchLibrary(credentials, fetchImpl) {
  const files = [];
  let offset = 0;
  let total = null;
  let pageCount = 0;

  while (pageCount === 0 || total === null || offset < total) {
    pageCount += 1;
    if (pageCount > MAX_PUBLITIO_PAGES) {
      throw new PublitioApiError(
        "Publitio library exceeds the supported synchronization limit.",
        413
      );
    }

    const query = signedQuery(credentials.apiSecret, credentials.apiKey, {
      limit: String(PUBLITIO_LIST_LIMIT),
      offset: String(offset),
      order: "date:desc",
      filter_type: "video",
    });
    const payload = await requestPublitio(
      `${PUBLITIO_API_BASE}/files/list?${query}`,
      credentials,
      fetchImpl
    );
    const pageFiles = Array.isArray(payload.files) ? payload.files : [];
    if (Number.isFinite(Number(payload.files_total))) {
      total = Number(payload.files_total);
    }

    files.push(...pageFiles);
    if (!pageFiles.length || (total !== null && offset + pageFiles.length >= total)) {
      break;
    }
    offset += pageFiles.length;
  }

  return files
    .filter(isVideoAsset)
    .map(normalizeAsset)
    .filter(Boolean);
}

function findExistingRecord(asset, docs) {
  return (
    docs.find((doc) => assetMatchesRecord(asset, doc)) ||
    null
  );
}

function deterministicDocumentId(assetId) {
  return `publitio_${crypto.createHash("sha256").update(assetId).digest("hex")}`;
}

function validateMetadata(input, asset) {
  const errors = [];
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  const description =
    typeof input?.description === "string" ? input.description.trim() : "";
  const category = typeof input?.category === "string" ? input.category : "";
  const status = typeof input?.status === "string" ? input.status : "draft";
  const order = Number(input?.order ?? 0);

  if (!title || title.length > 200) errors.push("Enter a title of 1–200 characters.");
  if (description.length > 5000) errors.push("Description must be 5,000 characters or fewer.");
  if (!VIDEO_CATEGORIES.has(category)) errors.push("Select a valid video category.");
  if (!VIDEO_STATUSES.has(status)) errors.push("Select a valid publication status.");
  if (!Number.isInteger(order) || order < 0 || order > 1000000) {
    errors.push("Display order must be a non-negative whole number.");
  }

  const client =
    typeof input?.client === "string" ? input.client.trim() : "";
  const year = typeof input?.year === "string" ? input.year.trim() : "";
  if (client.length > 200) errors.push("Client name must be 200 characters or fewer.");
  if (year.length > 20) errors.push("Year must be 20 characters or fewer.");

  const tags = Array.isArray(input?.tags) ? input.tags : [];
  if (
    tags.length > 50 ||
    tags.some((tag) => typeof tag !== "string" || tag.trim().length > 100)
  ) {
    errors.push("Tags must be up to 50 text values of 100 characters or fewer.");
  }

  const section = typeof input?.section === "string" ? input.section : "";
  const placement = Array.isArray(input?.placement) ? input.placement : [];
  if (section && !Object.hasOwn(VIDEO_SECTIONS, section)) {
    errors.push("Select a valid website section.");
  }
  if (
    placement.length > 1 ||
    placement.some(
      (item) =>
        !item ||
        item.section !== section ||
        !VIDEO_SECTIONS[item.section]?.includes(item.position)
    )
  ) {
    errors.push("Select a valid section and display position.");
  }
  if (!section && placement.length) {
    errors.push("Choose a website section before choosing a placement.");
  }

  const displaySettings = input?.displaySettings || {};
  if (
    ["autoplay", "muted", "loop"].some(
      (key) => typeof displaySettings[key] !== "boolean"
    ) ||
    !VIDEO_PRIORITIES.has(displaySettings.priority)
  ) {
    errors.push("Choose valid video display settings.");
  }

  const visibility = input?.pageVisibility || {};
  if (
    PAGE_KEYS.some((key) => typeof visibility[key] !== "boolean") ||
    Object.keys(visibility).some((key) => !PAGE_KEYS.includes(key))
  ) {
    errors.push("Choose valid page visibility settings.");
  }
  if (typeof input?.featured !== "boolean") {
    errors.push("Featured status must be selected.");
  }

  const width = Number(input?.width ?? asset.width);
  const height = Number(input?.height ?? asset.height);
  const duration = Number(input?.duration ?? asset.duration);
  const resolution =
    typeof input?.resolution === "string"
      ? input.resolution.trim()
      : asset.resolution;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 0 ||
    height < 0 ||
    width > 100000 ||
    height > 100000
  ) {
    errors.push("Width and height must be valid non-negative pixel values.");
  }
  if (!Number.isFinite(duration) || duration < 0 || duration > 1000000) {
    errors.push("Duration must be a valid non-negative number of seconds.");
  }
  if (resolution.length > 80) errors.push("Resolution must be 80 characters or fewer.");

  const thumbnail =
    typeof input?.thumbnail === "string" && input.thumbnail.trim()
      ? input.thumbnail.trim()
      : asset.thumbnail;
  if (thumbnail) {
    try {
      if (!["http:", "https:"].includes(new URL(thumbnail).protocol)) {
        errors.push("Thumbnail must be an HTTP or HTTPS URL.");
      }
    } catch {
      errors.push("Thumbnail must be a valid HTTP or HTTPS URL.");
    }
  }

  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  return {
    title,
    description,
    category,
    client,
    year,
    tags: tags.map((tag) => tag.trim()).filter(Boolean),
    section,
    placement,
    status,
    featured: input.featured === true,
    order,
    displaySettings: {
      autoplay: displaySettings.autoplay,
      muted: displaySettings.muted,
      loop: displaySettings.loop,
      priority: displaySettings.priority,
    },
    pageVisibility: Object.fromEntries(
      PAGE_KEYS.map((key) => [key, visibility[key]])
    ),
    width,
    height,
    duration,
    resolution,
    thumbnail: thumbnail || null,
  };
}

function buildVideoDocument(asset, metadata, now) {
  const orientation =
    metadata.width && metadata.height
      ? metadata.width === metadata.height
        ? "square"
        : metadata.width > metadata.height
          ? "landscape"
          : "portrait"
      : "landscape";

  return {
    title: metadata.title,
    category: metadata.category,
    client: metadata.client,
    year: metadata.year,
    uploaderId: "ADMIN_IMPORT",
    createdAt: now(),
    size: Number((asset.size / (1024 * 1024)).toFixed(2)),
    duration: metadata.duration,
    resolution: metadata.resolution,
    width: metadata.width,
    height: metadata.height,
    orientation,
    thumbnail: metadata.thumbnail,
    accent: "",
    libraryKey: "",
    platform: "publitio",
    url: asset.url,
    resourceId: asset.id,
    description: metadata.description,
    tags: metadata.tags,
    placement: metadata.placement,
    section: metadata.section,
    status: metadata.status,
    featured: metadata.featured,
    order: metadata.order,
    displaySettings: metadata.displaySettings,
    pageVisibility: metadata.pageVisibility,
  };
}

export function createPublitioLibraryHandlers({
  db,
  fetchImpl = fetch,
  now = () => new Date(),
} = {}) {
  async function getLibrary(_req, res) {
    if (!db) {
      return res.status(503).json({
        success: false,
        error: "Video metadata service is unavailable.",
      });
    }

    try {
      const credentials = getCredentials();
      const assets = await fetchLibrary(credentials, fetchImpl);
      const videoSnapshot = await db.collection("videos").get();
      const docs = videoSnapshot.docs.map((doc) => ({
        id: doc.id,
        data: doc.data(),
      }));
      const listedAssets = assets.map((asset) => {
        const existing = findExistingRecord(asset, docs);
        return {
          ...asset,
          integrated: Boolean(existing),
          videoDocumentId: existing?.id || null,
          integratedTitle: existing?.data.title || null,
        };
      });
      const integratedCount = listedAssets.filter((asset) => asset.integrated).length;

      return res.json({
        success: true,
        assets: listedAssets,
        summary: {
          totalAssets: listedAssets.length,
          integrated: integratedCount,
          unintegrated: listedAssets.length - integratedCount,
        },
        syncedAt: now().toISOString(),
      });
    } catch (error) {
      const status = error.statusCode || 502;
      return res.status(status).json({
        success: false,
        error: error.message || "Publitio library synchronization failed.",
      });
    }
  }

  async function importAsset(req, res) {
    if (!db) {
      return res.status(503).json({
        success: false,
        error: "Video metadata service is unavailable.",
      });
    }

    const assetId = String(req.params.id || "").trim();
    if (!ASSET_ID_PATTERN.test(assetId)) {
      return res.status(400).json({
        success: false,
        error: "Invalid Publitio asset ID.",
      });
    }

    try {
      const credentials = getCredentials();
      const showQuery = signedQuery(credentials.apiSecret, credentials.apiKey);
      const payload = await requestPublitio(
        `${PUBLITIO_API_BASE}/files/show/${encodeURIComponent(assetId)}?${showQuery}`,
        credentials,
        fetchImpl,
        false
      );
      const asset = normalizeAsset(payload);
      if (!asset || asset.id !== assetId || !isVideoAsset(payload)) {
        return res.status(404).json({
          success: false,
          error: "The Publitio asset is not an accessible video.",
        });
      }
      if (!asset.url) {
        return res.status(422).json({
          success: false,
          error: "Publitio did not return a playable URL for this video.",
        });
      }

      const metadata = validateMetadata(req.body, asset);
      const videoSnapshot = await db.collection("videos").get();
      const existing = findExistingRecord(
        asset,
        videoSnapshot.docs.map((doc) => ({ id: doc.id, data: doc.data() }))
      );
      if (existing) {
        return res.status(409).json({
          success: false,
          error: "This Publitio video is already integrated in VisualForge.",
          alreadyIntegrated: true,
          videoId: existing.id,
        });
      }

      const documentId = deterministicDocumentId(asset.id);
      const videoRef = db.collection("videos").doc(documentId);
      const document = buildVideoDocument(asset, metadata, now);
      const result = await db.runTransaction(async (transaction) => {
        const saved = await transaction.get(videoRef);
        if (saved.exists) {
          const savedData = saved.data();
          if (
            savedData.platform === "publitio" &&
            savedData.resourceId === asset.id
          ) {
            return { alreadyIntegrated: true, id: saved.id };
          }
          const error = new Error(
            "A video document already occupies this import identifier."
          );
          error.statusCode = 409;
          throw error;
        }

        transaction.create(videoRef, document);
        return { alreadyIntegrated: false, id: documentId };
      });

      if (result.alreadyIntegrated) {
        return res.status(409).json({
          success: false,
          error: "This Publitio video is already integrated in VisualForge.",
          alreadyIntegrated: true,
          videoId: result.id,
        });
      }

      return res.status(201).json({
        success: true,
        videoId: result.id,
        video: { id: result.id, ...document },
      });
    } catch (error) {
      const status = error.statusCode || 500;
      return res.status(status).json({
        success: false,
        error:
          status === 500
            ? "Firestore could not save this video's metadata. The Publitio asset is unchanged; retry safely."
            : error.message,
      });
    }
  }

  return { getLibrary, importAsset };
}

export { assetMatchesRecord, deterministicDocumentId };
