/**
 * Resumable (tus 1.0.0) upload of a Blob to an already-created upload URL.
 *
 * The file is sent in chunks. After each 204 the confirmed offset advances; if a
 * chunk fails (dropped connection, server restart) the offset is re-read with HEAD
 * and the upload resumes from there instead of starting over.
 */
const TUS = { "Tus-Resumable": "1.0.0" };

export async function tusUpload({
  uploadUrl,
  file,
  onProgress = () => {},
  chunkSize = 8 * 1024 * 1024,
  maxRetries = 4,
  retryDelayMs = 800,
  fetchImpl = (...args) => fetch(...args),
}) {
  const total = file.size;
  let offset = 0;
  let failures = 0;

  const readOffset = async () => {
    const res = await fetchImpl(uploadUrl, { method: "HEAD", headers: TUS });
    const value = Number(res.headers.get("Upload-Offset"));
    if (!res.ok || !Number.isFinite(value)) throw new Error(`Could not read upload offset (${res.status})`);
    return value;
  };

  onProgress(0);
  while (offset < total) {
    const end = Math.min(offset + chunkSize, total);
    try {
      const res = await fetchImpl(uploadUrl, {
        method: "PATCH",
        headers: {
          ...TUS,
          "Content-Type": "application/offset+octet-stream",
          "Upload-Offset": String(offset),
        },
        body: file.slice(offset, end),
      });
      if (res.status !== 204) throw Object.assign(new Error(`tus chunk rejected (${res.status})`), { status: res.status });
      const confirmed = Number(res.headers.get("Upload-Offset"));
      offset = Number.isFinite(confirmed) && confirmed > offset ? confirmed : end;
      failures = 0;
      onProgress(Number(((offset / total) * 100).toFixed(2)));
    } catch (error) {
      // 4xx other than an offset conflict will not fix itself.
      if (error.status && error.status < 500 && error.status !== 409) throw error;
      failures += 1;
      if (failures > maxRetries) throw new Error(`Upload failed after ${maxRetries} retries: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * failures));
      try {
        offset = await readOffset();
      } catch {
        /* keep the last confirmed offset and retry the same chunk */
      }
    }
  }
  onProgress(100);
  return { bytes: total };
}
