export const API_BASE = (
  import.meta.env?.VITE_BACKEND_URL || "http://localhost:3000"
).replace(/\/$/, "");

export function apiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalizedPath}`;
}
