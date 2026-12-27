import { auth } from "../firebase/config.js";
import { apiUrl } from "../config/api.js";

async function adminHeaders(extra = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("An authenticated admin session is required.");
  const token = await user.getIdToken();
  return { ...extra, Authorization: `Bearer ${token}` };
}

export async function fetchAdminEnquiries() {
  const response = await fetch(apiUrl("/api/admin/enquiries"), {
    headers: await adminHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Could not load enquiries.");
  }
  return data.enquiries || [];
}

export async function updateAdminEnquiry(id, updates) {
  const response = await fetch(apiUrl(`/api/admin/enquiries/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: await adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(updates),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Could not update enquiry.");
  }
  return data;
}

export async function deleteAdminEnquiry(id) {
  const response = await fetch(apiUrl(`/api/admin/enquiries/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: await adminHeaders(),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Could not delete enquiry.");
  }
  return data;
}

export async function saveAdminContent(content) {
  const response = await fetch(apiUrl("/api/admin/content"), {
    method: "PUT",
    headers: await adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(content),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Could not save site content.");
  }
  return data;
}

export async function saveAdminMediaPlacements(placements) {
  const response = await fetch(apiUrl("/api/admin/media-placements"), {
    method: "PUT",
    headers: await adminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(placements),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Could not save website media placements.");
  }
  return data;
}
