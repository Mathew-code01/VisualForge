export function createRequestCache({ ttlMs = 30_000, maxEntries = 100 } = {}) {
  const entries = new Map();
  const inflight = new Map();

  function prune(now = Date.now()) {
    for (const [key, entry] of entries) {
      if (entry.expiresAt <= now) entries.delete(key);
    }
  }

  function set(key, value, ttl = ttlMs) {
    prune();
    if (entries.size >= maxEntries) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }
    entries.set(key, { value, expiresAt: Date.now() + ttl });
  }

  function get(key) {
    prune();
    const entry = entries.get(key);
    return entry ? entry.value : undefined;
  }

  function dedupe(key, operation) {
    if (inflight.has(key)) return inflight.get(key);
    const promise = Promise.resolve()
      .then(operation)
      .finally(() => inflight.delete(key));
    inflight.set(key, promise);
    return promise;
  }

  function invalidate(prefix = "") {
    for (const key of entries.keys()) {
      if (!prefix || key.startsWith(prefix)) entries.delete(key);
    }
  }

  return { get, set, dedupe, invalidate, inflightSize: () => inflight.size };
}
