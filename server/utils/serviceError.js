export function structuredError(err, context = {}) {
  const details = err?.details || err?.errorDetails || [];
  return {
    type: err?.constructor?.name || "Error",
    code: err?.code ?? null,
    statusCode: err?.statusCode || err?.status || null,
    message: String(err?.message || err || "").slice(0, 500),
    details: Array.isArray(details)
      ? details
          .slice(0, 5)
          .map((detail) => {
            if (typeof detail === "string") return detail.slice(0, 300);
            return {
              reason: detail?.reason,
              domain: detail?.domain,
              metadata: detail?.metadata
                ? Object.fromEntries(
                    Object.entries(detail.metadata).slice(0, 10)
                  )
                : undefined,
            };
          })
      : [],
    context,
  };
}

export function isPermanentGoogleError(err) {
  const code = Number(err?.code);
  const status = Number(err?.statusCode || err?.status);
  return (
    code === 7 ||
    code === 16 ||
    status === 401 ||
    status === 403 ||
    /permission denied|unauthenticated|invalid credential/i.test(
      String(err?.message || "")
    )
  );
}

export function isTransientGoogleError(err) {
  const code = Number(err?.code);
  const status = Number(err?.statusCode || err?.status);
  return (
    code === 8 ||
    code === 4 ||
    code === 14 ||
    status === 429 ||
    status >= 500
  );
}
