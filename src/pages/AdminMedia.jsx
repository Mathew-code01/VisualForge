import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ExternalLink, Film, RefreshCw, Save, Trash2, X } from "lucide-react";

import Seo from "../components/Seo";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import SafeThumbnail from "../components/SafeThumbnail.jsx";
import { LoadingState, SectionHeader } from "../components/admin/AdminShared.jsx";
import { getVideos } from "../firebase/uploadVideo.js";
import {
  DEFAULT_MEDIA_PLACEMENTS,
  fetchMediaPlacements,
  invalidateMediaPlacementsCache,
} from "../hooks/useMediaPlacements.js";
import { saveAdminMediaPlacements } from "../services/adminService.js";
import { getAspectCss, getOrientation } from "../utils/orientation.js";
import "../styles/pages/admincms.css";

const SINGLE_SLOTS = [
  {
    key: "homeHero",
    label: "Homepage Hero Video",
    description: "Plays full-bleed behind the main opening headline on the homepage.",
    previewPath: "/",
  },
  {
    key: "homeSecondary",
    label: "Homepage Secondary Spotlight",
    description: "Optional supporting film slot used in editorial highlights.",
    previewPath: "/",
  },
  {
    key: "servicesHero",
    label: "Services Page Video",
    description: "Optional video featured on the Services page.",
    previewPath: "/services",
  },
  {
    key: "aboutFeature",
    label: "About Page Featured Film",
    description: "Displayed alongside the studio story on the About page.",
    previewPath: "/about",
  },
  {
    key: "contactFeature",
    label: "Contact Page Supporting Video",
    description: "Optional video preview shown on the Contact page.",
    previewPath: "/contact",
  },
];

export default function AdminMedia() {
  const [videos, setVideos] = useState([]);
  const [placements, setPlacements] = useState(DEFAULT_MEDIA_PLACEMENTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [videoItems, placementData] = await Promise.all([
        getVideos(),
        fetchMediaPlacements(),
      ]);
      setVideos(videoItems);
      setPlacements({ ...DEFAULT_MEDIA_PLACEMENTS, ...placementData });
    } catch (err) {
      setError(err.message || "Could not load videos or section placements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateSlot = (key, updates) => {
    setPlacements((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || { videoId: "", enabled: true }),
        ...updates,
      },
    }));
  };

  const toggleShowcaseVideo = (videoId) => {
    setPlacements((prev) => {
      const current = Array.isArray(prev.homeShowcase?.videoIds)
        ? prev.homeShowcase.videoIds
        : [];
      const exists = current.includes(videoId);
      const nextIds = exists
        ? current.filter((id) => id !== videoId)
        : [...current, videoId].slice(0, 8);
      return {
        ...prev,
        homeShowcase: {
          enabled: prev.homeShowcase?.enabled !== false,
          videoIds: nextIds,
        },
      };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await saveAdminMediaPlacements(placements);
      invalidateMediaPlacementsCache();
      setFeedback("Website video assignments saved. Changes are now live.");
    } catch (err) {
      setError(err.message || "Could not save video assignments.");
    } finally {
      setSaving(false);
    }
  };

  const findVideo = (id) => videos.find((v) => v.id === id) || null;

  return (
    <div className="admin-shell">
      <Seo title="Choose Website Videos — Big Day Admin" noIndex />
      <AdminNavigation />

      <main className="admin-shell__content">
        <div className="admin-cms theme-dark" data-theme="dark">
          <section className="admin-panel">
            <div className="admin-panel__inner">
              <SectionHeader
                eyebrow="Website Media"
                title="Choose Website Videos"
                subtitle="Pick which uploaded video appears in each section of your site. Removing a video from a section never deletes the original file."
                actions={
                  <>
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={loadData}
                      disabled={loading || saving}
                    >
                      <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
                    </button>
                    <button
                      type="button"
                      className="btn-solid"
                      onClick={handleSave}
                      disabled={loading || saving}
                    >
                      <Save size={14} /> {saving ? "Saving…" : "Save Assignments"}
                    </button>
                  </>
                }
              />

              {feedback && (
                <div className="alert-banner alert-banner--success" role="status">
                  <div>
                    <Check size={15} aria-hidden="true" />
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

              {loading ? (
                <LoadingState label="Loading your video library and placements…" />
              ) : videos.length === 0 ? (
                <div className="cms-card">
                  <p className="cms-muted">
                    No videos uploaded yet. Go to{" "}
                    <Link to="/admin-upload" className="cms-card__link">
                      Upload Videos
                    </Link>{" "}
                    to add your first film.
                  </p>
                </div>
              ) : (
                <>
                  <div className="cms-placements-grid">
                    {SINGLE_SLOTS.map((slot) => {
                      const entry = placements[slot.key] || { videoId: "", enabled: true };
                      const assigned = entry.videoId ? findVideo(entry.videoId) : null;

                      return (
                        <article className="cms-card cms-placement-card" key={slot.key}>
                          <div className="cms-card__head">
                            <div>
                              <h3>{slot.label}</h3>
                              <p className="cms-muted">{slot.description}</p>
                            </div>
                            <Link
                              to={slot.previewPath}
                              className="cms-card__link"
                              target="_blank"
                              rel="noreferrer"
                            >
                              Preview <ExternalLink size={12} aria-hidden="true" />
                            </Link>
                          </div>

                          <div
                            className="cms-placement-preview"
                            data-orientation={assigned ? getOrientation(assigned) : "landscape"}
                            style={assigned ? { aspectRatio: getAspectCss(assigned) } : undefined}
                          >
                            {assigned?.thumbnail ? (
                              <SafeThumbnail
                                src={assigned.thumbnail}
                                backup={assigned.archiveBackup}
                                alt=""
                              />
                            ) : (
                              <div className="cms-placement-empty">
                                <Film size={20} aria-hidden="true" />
                                <span>
                                  {assigned
                                    ? assigned.title
                                    : "Using automatic fallback"}
                                </span>
                              </div>
                            )}
                            <span className="cms-placement-format mono">
                              {assigned
                                ? getOrientation(assigned) === "portrait"
                                  ? "VERTICAL / 9:16"
                                  : getOrientation(assigned) === "square"
                                    ? "SQUARE / 1:1"
                                    : "WIDESCREEN"
                                : "AUTO SELECT"}
                            </span>
                          </div>

                          <label className="admin-field">
                            <span>Selected video</span>
                            <select
                              value={entry.videoId || ""}
                              onChange={(e) => updateSlot(slot.key, { videoId: e.target.value })}
                            >
                              <option value="">Automatic (most recent / featured)</option>
                              {videos.map((video) => (
                                <option key={video.id} value={video.id}>
                                  {video.title || "Untitled"} — {video.category || "Film"} · {getOrientation(video) === "portrait" ? "Vertical" : getOrientation(video) === "square" ? "Square" : "Widescreen"}
                                  {video.status && video.status !== "active" ? ` (${video.status})` : ""}
                                </option>
                              ))}
                            </select>
                          </label>

                          <div className="cms-placement-actions">
                            <label className="cms-toggle">
                              <input
                                type="checkbox"
                                checked={entry.enabled !== false}
                                onChange={(e) => updateSlot(slot.key, { enabled: e.target.checked })}
                              />
                              <span>Section enabled</span>
                            </label>

                            {entry.videoId && (
                              <button
                                type="button"
                                className="btn-text-only"
                                onClick={() => updateSlot(slot.key, { videoId: "" })}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                                Remove assignment
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <section className="cms-card">
                    <div className="cms-card__head">
                      <div>
                        <h3>Homepage Featured Work Selection</h3>
                        <p className="cms-muted">
                          Select up to 8 films to feature in the homepage showcase grid. If none are picked, featured/newest active films appear automatically.
                        </p>
                      </div>
                      <span className="mono cms-muted">
                        {(placements.homeShowcase?.videoIds || []).length} selected
                      </span>
                    </div>

                    <div className="cms-showcase-picker">
                      {videos.map((video) => {
                        const selectedIds = placements.homeShowcase?.videoIds || [];
                        const orderIndex = selectedIds.indexOf(video.id);
                        const isPicked = orderIndex !== -1;
                        return (
                          <button
                            key={video.id}
                            type="button"
                            className={`cms-pick-tile ${isPicked ? "is-picked" : ""}`}
                            onClick={() => toggleShowcaseVideo(video.id)}
                          >
                            <div className="cms-pick-tile__thumb">
                              {video.thumbnail ? (
                                <SafeThumbnail
                                  src={video.thumbnail}
                                  backup={video.archiveBackup}
                                  alt=""
                                />
                              ) : (
                                <div className="cms-placement-empty">
                                  <Film size={16} aria-hidden="true" />
                                </div>
                              )}
                              {isPicked && (
                                <span className="cms-pick-tile__badge mono">
                                  #{orderIndex + 1}
                                </span>
                              )}
                            </div>
                            <span className="cms-pick-tile__title">
                              {video.title || "Untitled"}
                            </span>
                            <small>{video.category || "Film"}</small>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <div className="cms-form__actions">
                    <button
                      type="button"
                      className="btn-solid"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      <Save size={15} />
                      {saving ? "Saving…" : "Save Assignments"}
                    </button>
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
