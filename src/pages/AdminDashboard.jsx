import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Database,
  FileText,
  Film,
  Inbox,
  RefreshCw,
  UploadCloud,
} from "lucide-react";

import Seo from "../components/Seo";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import { Badge, LoadingState, SectionHeader } from "../components/admin/AdminShared.jsx";
import { getVideos } from "../firebase/uploadVideo.js";
import { fetchAdminEnquiries } from "../services/adminService.js";
import "../styles/pages/admincms.css";

export default function AdminDashboard() {
  const [videos, setVideos] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enquiryError, setEnquiryError] = useState(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    setEnquiryError(null);

    const [videosResult, enquiriesResult] = await Promise.allSettled([
      getVideos(),
      fetchAdminEnquiries(),
    ]);

    if (videosResult.status === "fulfilled") {
      setVideos(videosResult.value);
    } else {
      setError("Could not load video library metrics.");
    }

    if (enquiriesResult.status === "fulfilled") {
      setEnquiries(enquiriesResult.value);
    } else {
      setEnquiryError(enquiriesResult.reason?.message || "Enquiry inbox unavailable.");
    }

    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const stats = useMemo(() => {
    const active = videos.filter(
      (v) => String(v.status || "active").toLowerCase() === "active"
    ).length;
    const drafts = videos.filter(
      (v) => String(v.status || "active").toLowerCase() === "draft"
    ).length;
    const archived = videos.filter(
      (v) => String(v.status || "active").toLowerCase() === "archived"
    ).length;
    const categories = new Set(videos.map((v) => v.category).filter(Boolean)).size;
    const newEnquiries = enquiries.filter((e) => e.status === "new").length;
    return { total: videos.length, active, drafts, archived, categories, newEnquiries };
  }, [videos, enquiries]);

  const recentVideos = videos.slice(0, 5);
  const recentEnquiries = enquiries.slice(0, 5);

  return (
    <div className="admin-shell">
      <Seo title="Overview — Big Day Admin" noIndex />
      <AdminNavigation />

      <main className="admin-shell__content">
        <div className="admin-cms theme-dark" data-theme="dark">
          <section className="admin-panel">
            <div className="admin-panel__inner">
              <SectionHeader
                eyebrow="Studio Operations"
                title="Dashboard Overview"
                subtitle="Live counts backed by Firestore and your authenticated API."
                actions={
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={loadOverview}
                    disabled={loading}
                  >
                    <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
                  </button>
                }
              />

              {error && (
                <div className="alert-banner" role="alert">
                  <span>{error}</span>
                </div>
              )}

              {loading ? (
                <LoadingState label="Loading workspace overview…" />
              ) : (
                <>
                  <div className="cms-stats-grid">
                    <div className="cms-stat">
                      <span className="mono">Published films</span>
                      <strong>{stats.active}</strong>
                      <small>{stats.total} total in library</small>
                    </div>
                    <div className="cms-stat">
                      <span className="mono">Draft / Archived</span>
                      <strong>
                        {stats.drafts} / {stats.archived}
                      </strong>
                      <small>{stats.categories} active categories</small>
                    </div>
                    <div className="cms-stat">
                      <span className="mono">New enquiries</span>
                      <strong>{enquiryError ? "—" : stats.newEnquiries}</strong>
                      <small>
                        {enquiryError ? "API offline or unconfigured" : `${enquiries.length} total`}
                      </small>
                    </div>
                  </div>

                  <div className="cms-quick-actions">
                    <Link to="/admin-media" className="cms-action-card">
                      <Film size={18} aria-hidden="true" />
                      <div>
                        <strong>Choose Website Videos</strong>
                        <span>Assign videos to the homepage hero and each page</span>
                      </div>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>

                    <Link to="/admin-upload" className="cms-action-card">
                      <UploadCloud size={18} aria-hidden="true" />
                      <div>
                        <strong>Upload Videos</strong>
                        <span>Add MP4/WebM/MOV assets to Publitio or Vimeo</span>
                      </div>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>

                    <Link to="/admin-videos" className="cms-action-card">
                      <Film size={18} aria-hidden="true" />
                      <div>
                        <strong>Manage Videos</strong>
                        <span>Edit titles, visibility, featured order, and status</span>
                      </div>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>

                    <Link to="/admin-publitio-imports" className="cms-action-card">
                      <Database size={18} aria-hidden="true" />
                      <div>
                        <strong>Publitio Imports</strong>
                        <span>Review existing cloud videos and add their metadata to VisualForge</span>
                      </div>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>

                    <Link to="/admin-content" className="cms-action-card">
                      <FileText size={18} aria-hidden="true" />
                      <div>
                        <strong>Edit Website Copy</strong>
                        <span>Update hero text, services, about, and SEO details</span>
                      </div>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>

                    <Link to="/admin-enquiries" className="cms-action-card">
                      <Inbox size={18} aria-hidden="true" />
                      <div>
                        <strong>View Enquiries</strong>
                        <span>Review project briefs and update status</span>
                      </div>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="cms-columns">
                    <section className="cms-card">
                      <div className="cms-card__head">
                        <h3>Recent Films</h3>
                        <Link to="/admin-videos" className="cms-card__link">
                          View all
                        </Link>
                      </div>
                      {recentVideos.length ? (
                        <ul className="cms-list">
                          {recentVideos.map((vid) => (
                            <li key={vid.id} className="cms-list__item">
                              <div>
                                <strong>{vid.title || "Untitled"}</strong>
                                <span>{vid.category || "Uncategorised"}</span>
                              </div>
                              <Badge
                                tone={
                                  String(vid.status || "active").toLowerCase() === "active"
                                    ? "success"
                                    : "neutral"
                                }
                              >
                                {vid.status || "active"}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="cms-muted">No videos in the library yet.</p>
                      )}
                    </section>

                    <section className="cms-card">
                      <div className="cms-card__head">
                        <h3>Recent Enquiries</h3>
                        <Link to="/admin-enquiries" className="cms-card__link">
                          Open inbox
                        </Link>
                      </div>
                      {enquiryError ? (
                        <p className="cms-muted">{enquiryError}</p>
                      ) : recentEnquiries.length ? (
                        <ul className="cms-list">
                          {recentEnquiries.map((item) => (
                            <li key={item.id} className="cms-list__item">
                              <div>
                                <strong>{item.name}</strong>
                                <span>{item.projectType || item.email}</span>
                              </div>
                              <Badge tone={item.status === "new" ? "success" : "neutral"}>
                                {item.status.replace("_", " ")}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="cms-muted">No enquiries submitted yet.</p>
                      )}
                    </section>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
