import { apiUrl } from "../config/api.js";

export function validateContactForm(values) {
  const errors = {};
  const name = String(values.name || "").trim();
  const email = String(values.email || "").trim();
  const projectType = String(values.projectType || "").trim();
  const message = String(values.message || "").trim();

  if (name.length < 2) {
    errors.name = "Please enter your name (at least 2 characters).";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!projectType) {
    errors.projectType = "Please select a project focus.";
  }

  if (message.length < 10) {
    errors.message = "Please share a short outline (at least 10 characters).";
  }

  return errors;
}

export function buildMailtoFallback(form, to = "hello@bigday.com") {
  const subject = `Project enquiry — ${form.projectType || "New film"}`;
  const body = [
    `Name: ${form.name}`,
    form.company ? `Company: ${form.company}` : null,
    `Email: ${form.email}`,
    form.phone ? `Phone: ${form.phone}` : null,
    `Project type: ${form.projectType}`,
    form.budget ? `Budget: ${form.budget}` : null,
    form.timeline ? `Timeline: ${form.timeline}` : null,
    "",
    form.message,
  ]
    .filter((line) => line !== null)
    .join("\n");

  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function submitContactEnquiry(payload) {
  const response = await fetch(apiUrl("/api/contact"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.ok && data.success) {
    return { ok: true, status: response.status, message: data.message };
  }

  return {
    ok: false,
    status: response.status,
    unconfigured: response.status === 503,
    error: data.error || "Unable to submit your enquiry right now.",
  };
}
