import admin, { db as defaultDb } from "../firebaseAdmin.js";
import { structuredError } from "../utils/serviceError.js";

const VALID_STATUSES = new Set(["new", "in_progress", "completed", "archived"]);

function serializeTimestamp(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  if (typeof value.seconds === "number") return new Date(value.seconds * 1000).toISOString();
  return value;
}

export function createEnquiriesHandlers({ db = defaultDb } = {}) {
  async function listEnquiries(_req, res) {
    if (!db) {
      return res.status(503).json({ success: false, error: "Database is not configured." });
    }

    try {
      const snapshot = await db
        .collection("enquiries")
        .orderBy("createdAt", "desc")
        .limit(200)
        .get();

      const enquiries = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || "",
          email: data.email || "",
          company: data.company || "",
          phone: data.phone || "",
          projectType: data.projectType || "",
          budget: data.budget || "",
          timeline: data.timeline || "",
          message: data.message || "",
          status: data.status || "new",
          notes: data.notes || "",
          createdAt: serializeTimestamp(data.createdAt),
          updatedAt: serializeTimestamp(data.updatedAt),
        };
      });

      return res.json({ success: true, enquiries });
    } catch (err) {
      console.error(
        "[enquiries] List failed:",
        structuredError(err, { operation: "list.enquiries" })
      );
      return res.status(500).json({
        success: false,
        error: "Could not load enquiries.",
        code: "ENQUIRIES_LOAD_FAILED",
        details: structuredError(err, { operation: "list.enquiries" }),
      });
    }
  }

  async function updateEnquiry(req, res) {
    if (!db) {
      return res.status(503).json({ success: false, error: "Database is not configured." });
    }

    const id = String(req.params.id || "").trim();
    if (!id || id.length > 128) {
      return res.status(400).json({ success: false, error: "Invalid enquiry ID." });
    }

    const { status, notes } = req.body || {};
    const updates = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };

    if (status !== undefined) {
      if (!VALID_STATUSES.has(status)) {
        return res.status(400).json({
          success: false,
          error: "Status must be new, in_progress, completed, or archived.",
        });
      }
      updates.status = status;
    }

    if (notes !== undefined) {
      if (typeof notes !== "string" || notes.length > 2000) {
        return res.status(400).json({ success: false, error: "Notes must be under 2000 characters." });
      }
      updates.notes = notes.trim();
    }

    try {
      const ref = db.collection("enquiries").doc(id);
      const snap = await ref.get();
      if (!snap.exists) {
        return res.status(404).json({ success: false, error: "Enquiry not found." });
      }
      await ref.update(updates);
      return res.json({ success: true, id, status: updates.status, notes: updates.notes });
    } catch (err) {
      console.error("Failed to update enquiry:", err.message);
      return res.status(500).json({ success: false, error: "Could not update enquiry." });
    }
  }

  async function deleteEnquiry(req, res) {
    if (!db) {
      return res.status(503).json({ success: false, error: "Database is not configured." });
    }

    const id = String(req.params.id || "").trim();
    if (!id || id.length > 128) {
      return res.status(400).json({ success: false, error: "Invalid enquiry ID." });
    }

    try {
      await db.collection("enquiries").doc(id).delete();
      return res.json({ success: true, id });
    } catch (err) {
      console.error("Failed to delete enquiry:", err.message);
      return res.status(500).json({ success: false, error: "Could not delete enquiry." });
    }
  }

  return { listEnquiries, updateEnquiry, deleteEnquiry };
}
