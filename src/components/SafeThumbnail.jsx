import { useEffect, useState } from "react";
import videoPlaceholder from "../assets/images/video-placeholder.webp";
import {
  hasUnexpectedThumbnailDimensions,
  isThumbnailKnownFailed,
  recordThumbnailFailure,
} from "../utils/thumbnailFallback.js";

function archiveThumbnailUrl(backup) {
  if (
    backup?.status !== "ready" ||
    !backup?.verificationTimestamp ||
    !backup?.itemIdentifier
  ) {
    return "";
  }
  return `https://archive.org/services/img/${encodeURIComponent(
    backup.itemIdentifier
  )}`;
}

export default function SafeThumbnail({
  src,
  backup,
  alt = "",
  className = "",
  loading = "lazy",
  decoding = "async",
  style,
  onLoad,
}) {
  const primary = typeof src === "string" ? src : "";
  const archive = archiveThumbnailUrl(backup);
  const [attempted, setAttempted] = useState([]);
  const source = [primary, archive, videoPlaceholder].find(
    (candidate) =>
      candidate &&
      !attempted.includes(candidate) &&
      !isThumbnailKnownFailed(candidate)
  );

  useEffect(() => {
    setAttempted([]);
  }, [primary, archive]);

  if (!source) {
    return (
      <div
        className={`${className} safe-thumbnail--empty`.trim()}
        style={style}
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
      />
    );
  }

  return (
    <img
      src={source}
      alt={alt}
      className={className}
      loading={loading}
      decoding={decoding}
      style={style}
      onLoad={(event) => {
        const image = event.currentTarget;
        if (
          hasUnexpectedThumbnailDimensions(
            source,
            image.naturalWidth,
            image.naturalHeight
          )
        ) {
          recordThumbnailFailure(source);
          setAttempted((previous) =>
            previous.includes(source) ? previous : [...previous, source]
          );
          return;
        }
        onLoad?.(event);
      }}
      onError={() => {
        recordThumbnailFailure(source);
        setAttempted((previous) =>
          previous.includes(source) ? previous : [...previous, source]
        );
      }}
    />
  );
}
