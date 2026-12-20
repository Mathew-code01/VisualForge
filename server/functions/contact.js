import admin, { db as defaultDb } from "../firebaseAdmin.js";

const LIMIT = 5;
const WINDOW_MS = 15 * 60 * 1000;

export function validateContact(body = {}) {
  const {
    name,
    email,
    message,
    company = "",
    projectType = "",
    phone = "",
    budget = "",
    timeline = "",
    website = "",
  } = body;

  if (website) {
    return { ok: false, status: 400, error: "Invalid submission." };
  }

  if (typeof name !== "string" || name.trim().length < 2 || name.length > 120) {
    return { ok: false, status: 400, error: "Enter a valid name." };
  }

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return { ok: false, status: 400, error: "Enter a valid email address." };
  }

  if (typeof message !== "string" || message.trim().length < 10 || message.length > 5000) {
    return {
      ok: false,
      status: 400,
      error: "Message must be between 10 and 5000 characters.",
    };
  }

  for (const [field, value] of Object.entries({
    company,
    projectType,
    phone,
    budget,
    timeline,
  })) {
    if (typeof value !== "string" || value.length > 300) {
      return { ok: false, status: 400, error: `Invalid ${field}.` };
    }
  }

  return {
    ok: true,
    data: {
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      company: company.trim(),
      projectType: projectType.trim(),
      phone: phone.trim(),
      budget: budget.trim(),
      timeline: timeline.trim(),
    },
  };
}

export function createRateLimiter({ limit = LIMIT, windowMs = WINDOW_MS, now = Date.now } = {}) {
  const buckets = new Map();
  return (key) => {
    const time = now();
    const bucket = buckets.get(key);
    if (!bucket || time - bucket.start >= windowMs) {
      buckets.set(key, { start: time, count: 1 });
      return true;
    }
    if (bucket.count >= limit) return false;
    bucket.count += 1;
    return true;
  };
}

export function createContactHandler({ db = defaultDb, fetchImpl = fetch } = {}) {
  const allowRequest = createRateLimiter();

  return async function contactHandler(req, res) {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    if (!allowRequest(ip)) {
      return res
        .status(429)
        .json({ success: false, error: "Too many enquiries. Please try again later." });
    }

    const parsed = validateContact(req.body);
    if (!parsed.ok) {
      return res.status(parsed.status).json({ success: false, error: parsed.error });
    }

    const resendConfigured = Boolean(
      process.env.RESEND_API_KEY &&
        process.env.CONTACT_TO_EMAIL &&
        process.env.CONTACT_FROM_EMAIL
    );

    let persisted = false;
    let enquiryId = null;

    if (db) {
      try {
        const docRef = await db.collection("enquiries").add({
          ...parsed.data,
          status: "new",
          notes: "",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        persisted = true;
        enquiryId = docRef.id;
      } catch (err) {
        console.error("Failed to persist enquiry to Firestore:", err.message);
      }
    }

    let emailSent = false;
    if (resendConfigured) {
      try {
        const response = await fetchImpl("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.CONTACT_FROM_EMAIL,
            to: [process.env.CONTACT_TO_EMAIL],
            reply_to: parsed.data.email,
            subject: `Website enquiry: ${parsed.data.projectType || "Project"}`,
            text: [
              `Name: ${parsed.data.name}`,
              `Email: ${parsed.data.email}`,
              `Company: ${parsed.data.company}`,
              `Project: ${parsed.data.projectType}`,
              `Phone: ${parsed.data.phone}`,
              `Budget: ${parsed.data.budget}`,
              `Timeline: ${parsed.data.timeline}`,
              "",
              parsed.data.message,
            ].join("\n"),
          }),
        });
        emailSent = response.ok;
      } catch (err) {
        console.error("Resend email error:", err.message);
      }
    }

    if (persisted) {
      return res.status(201).json({
        success: true,
        id: enquiryId,
        persisted: true,
        emailSent,
        message: emailSent
          ? "Your enquiry has been saved and delivered."
          : "Your enquiry has been saved to the studio inbox.",
      });
    }

    if (emailSent) {
      return res.status(202).json({
        success: true,
        persisted: false,
        emailSent: true,
        message: "Your enquiry was accepted for email delivery.",
      });
    }

    return res.status(503).json({
      success: false,
      error:
        "Enquiry delivery and database storage are not configured on this server. Please email hello@bigday.com directly.",
    });
  };
}

export default createContactHandler();
