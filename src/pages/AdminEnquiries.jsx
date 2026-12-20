import { useEffect, useMemo, useState } from "react";
import { Check, Inbox, Mail, RefreshCw, Save, Trash2, X } from "lucide-react";

import Seo from "../components/Seo";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import {
  Badge,
  EmptyState,
  LoadingState,
  SectionHeader,
} from "../components/admin/AdminShared.jsx";
import {
  deleteAdminEnquiry,
  fetchAdminEnquiries,
  updateAdminEnquiry,
} from "../services/adminService.js";
import "../styles/pages/admincms.css";

const STATUS_FILTERS = ["all", "new", "in_progress", "completed", "archived"];

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState("new");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchAdminEnquiries();
      setEnquiries(items);
    } catch (err) {
      setError(err.message || "Could not load enquiries.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (filter === "all") return enquiries;
    return enquiries.filter((item) => item.status === filter);
  }, [enquiries, filter]);

  const selected = useMemo(
    () => enquiries.find((item) => item.id === selectedId) || null,
    [enquiries, selectedId]
  );

  const openEnquiry = (item) => {
    setSelectedId(item.id);
    setStatusDraft(item.status || "new");
    setNotesDraft(item.notes || "");
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await updateAdminEnquiry(selected.id, {
        status: statusDraft,
        notes: notesDraft,
      });
      setEnquiries((prev) =>
        prev.map((item) =>
          item.id === selected.id
            ? { ...item, status: statusDraft, notes: notesDraft }
            : item
        )
      );
      setFeedback("Enquiry updated.");
    } catch (err) {
      setError(err.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Permanently delete this enquiry?")) return;
    setError(null);
    setFeedback(null);
    try {
      await deleteAdminEnquiry(id);
      setEnquiries((prev) => prev.filter((item) => item.id !== id));
      if (selectedId === id) setSelectedId(null);
      setFeedback("Enquiry deleted.");
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  };

  return (
    <div className="admin-shell">
      <Seo title="Enquiries — Big Day Admin" noIndex />
      <AdminNavigation />

      <main className="admin-shell__content">
        <div className="admin-cms theme-dark" data-theme="dark">
          <section className="admin-panel">
            <div className="admin-panel__inner">
              <SectionHeader
                eyebrow="Inbox"
                title={
                  <>
                    Project Enquiries{" "}
                    <span className="count">[{filtered.length}]</span>
                  </>
                }
                subtitle="Private submissions persisted by the backend API. Protected by Firebase Admin claims."
                actions={
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={load}
                    disabled={loading}
                  >
                    <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
                  </button>
                }
              />

              {feedback && (
                <div className="alert-banner alert-banner--success" role="status">
                  <div>
                    <Check size={14} />
                    <span>{feedback}</span>
                  </div>
                  <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
                    <X size={14} />
                  </button>
                </div>
              )}

              {error && (
                <div className="alert-banner" role="alert">
                  <span>{error}</span>
                  <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
                    <X size={14} />
                  </button>
                </div>
              )}

              <div className="cms-filter-strip" role="group" aria-label="Filter enquiries">
                {STATUS_FILTERS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-chip ${filter === key ? "is-active" : ""}`}
                    onClick={() => setFilter(key)}
                  >
                    {key === "all" ? "All" : key.replace("_", " ")}
                  </button>
                ))}
              </div>

              {loading ? (
                <LoadingState label="Loading enquiries…" />
              ) : filtered.length === 0 ? (
                <EmptyState
                  title="No enquiries found"
                  text="New project briefs submitted on the Contact page will appear here."
                  icon={Inbox}
                />
              ) : (
                <div className="enquiries-layout">
                  <div className="enquiries-list">
                    {filtered.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`enquiry-row ${
                          selectedId === item.id ? "is-active" : ""
                        }`}
                        onClick={() => openEnquiry(item)}
                      >
                        <div className="enquiry-row__head">
                          <strong>{item.name}</strong>
                          <Badge tone={item.status === "new" ? "success" : "neutral"}>
                            {item.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <span className="enquiry-row__meta">
                          {item.projectType || "General enquiry"}
                          {item.company ? ` · ${item.company}` : ""}
                        </span>
                        <span className="enquiry-row__snippet">
                          {item.message}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="enquiry-detail">
                    {!selected ? (
                      <p className="cms-muted">
                        Select an enquiry from the list to inspect the brief and update its status.
                      </p>
                    ) : (
                      <>
                        <div className="enquiry-detail__head">
                          <div>
                            <h3>{selected.name}</h3>
                            <a href={`mailto:${selected.email}`} className="enquiry-detail__email">
                              <Mail size={14} aria-hidden="true" />
                              {selected.email}
                            </a>
                          </div>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            onClick={() => handleDelete(selected.id)}
                            aria-label="Delete enquiry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <dl className="enquiry-specs">
                          <div>
                            <dt>Project focus</dt>
                            <dd>{selected.projectType || "—"}</dd>
                          </div>
                          <div>
                            <dt>Company</dt>
                            <dd>{selected.company || "—"}</dd>
                          </div>
                          <div>
                            <dt>Phone</dt>
                            <dd>{selected.phone || "—"}</dd>
                          </div>
                          <div>
                            <dt>Budget</dt>
                            <dd>{selected.budget || "—"}</dd>
                          </div>
                          <div>
                            <dt>Timeline</dt>
                            <dd>{selected.timeline || "—"}</dd>
                          </div>
                        </dl>

                        <div className="enquiry-message">
                          <span className="section-label">Message</span>
                          <p>{selected.message}</p>
                        </div>

                        <div className="enquiry-controls">
                          <label className="admin-field">
                            <span>Status</span>
                            <select
                              value={statusDraft}
                              onChange={(e) => setStatusDraft(e.target.value)}
                            >
                              <option value="new">New</option>
                              <option value="in_progress">In progress</option>
                              <option value="completed">Completed</option>
                              <option value="archived">Archived</option>
                            </select>
                          </label>

                          <label className="admin-field admin-field--full">
                            <span>Internal notes</span>
                            <textarea
                              rows={4}
                              value={notesDraft}
                              onChange={(e) => setNotesDraft(e.target.value)}
                              placeholder="Add follow-up notes or scoping decisions…"
                            />
                          </label>

                          <button
                            type="button"
                            className="btn-solid"
                            onClick={handleSave}
                            disabled={saving}
                          >
                            <Save size={14} />
                            {saving ? "Saving…" : "Save Update"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
