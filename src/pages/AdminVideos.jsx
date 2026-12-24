import { useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshCw,
  Trash2,
  ExternalLink,
  Film,
  Search,
  Filter,
  Play,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Save,
  X,
  Check,
} from "lucide-react";

import Seo from "../components/Seo";
import { getVideos, updateVideoMetadata } from "../firebase/uploadVideo.js";
import { deleteVideo } from "../firebase/deleteVideo.js";
import {
  buildVimeoEmbedUrl,
  getMediaPlatform,
  resolveVimeoId,
} from "../utils/media.js";

import {
  SectionHeader,
  Badge,
  LoadingState,
  EmptyState,
  Modal,
  formatDuration,
  CATEGORIES,
  WEBSITE_SECTIONS,
  getSectionPositions,
} from "../components/admin/AdminShared.jsx";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import { getAspectCss, getOrientation } from "../utils/orientation.js";

import "../styles/pages/adminvideos.css";

function ModalVideoPlayer({ video }) {
  const platform = getMediaPlatform(video);
  const vimeoId = resolveVimeoId(video);

  if (platform === "vimeo" && vimeoId) {
    return (
      <iframe
        src={buildVimeoEmbedUrl(vimeoId, { ambient: false })}
        title={video.title || "Video preview"}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <video
      src={video.url}
      poster={video.thumbnail}
      controls
      playsInline
    />
  );
}

export default function AdminVideos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [statusFilter, setStatusFilter] = useState("all");

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const filterRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "",
    client: "",
    year: "",
    websiteSection: "",
    displayPosition: "",
    placement: [],
    tags: [],
    pageVisibility: {},
    displaySettings: {},
    featured: false,
    order: 0,
    status: "active",
  });

  const checkScroll = () => {
    if (filterRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = filterRef.current;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    loadVideos();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, []);

  useEffect(() => {
    checkScroll();
  }, [videos, activeCategory]);

  const loadVideos = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      setVideos(await getVideos());
    } catch (err) {
      console.error(err);
      setErrorMessage("Cloud synchronization failed.");
    } finally {
      setLoading(false);
    }
  };

  const scrollFilters = (direction) => {
    if (filterRef.current) {
      filterRef.current.scrollBy({
        left: direction === "left" ? -200 : 200,
        behavior: "smooth",
      });
      setTimeout(checkScroll, 350);
    }
  };

  const stats = useMemo(() => {
    const activeCount = videos.filter(
      (v) => String(v.status || "active").toLowerCase() === "active"
    ).length;
    const draftCount = videos.filter(
      (v) => String(v.status || "active").toLowerCase() !== "active"
    ).length;
    const vimeoCount = videos.filter(
      (v) => getMediaPlatform(v) === "vimeo"
    ).length;
    const publitioCount = videos.length - vimeoCount;
    return { total: videos.length, activeCount, draftCount, vimeoCount, publitioCount };
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return videos.filter((vid) => {
      const matchesSearch =
        String(vid.title || "").toLowerCase().includes(q) ||
        String(vid.client || "").toLowerCase().includes(q) ||
        String(vid.category || "").toLowerCase().includes(q);
      const matchesCategory =
        activeCategory === "All" || vid.category === activeCategory;
      const vidStatus = String(vid.status || "active").toLowerCase();
      const matchesStatus = statusFilter === "all" || vidStatus === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [videos, searchQuery, activeCategory, statusFilter]);

  const categories = useMemo(
    () => ["All", ...new Set(videos.map((v) => v.category || "General"))],
    [videos]
  );

  const handleDelete = async (vid) => {
    if (!window.confirm(`Permanently delete "${vid.title}"? This removes the asset from cloud storage and Firestore.`)) {
      return;
    }
    setDeleting(vid.id);
    setFeedback(null);
    setErrorMessage(null);
    try {
      await deleteVideo(vid.id, vid.platform, vid.resourceId);
      setVideos((prev) => prev.filter((v) => v.id !== vid.id));
      if (selectedVideo?.id === vid.id) setSelectedVideo(null);
      setFeedback(`Deleted "${vid.title}".`);
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || "Delete failed. Please try again.");
    } finally {
      setDeleting(null);
    }
  };

  const openVideo = (vid) => {
    const firstPlacement = vid.placement?.[0];
    setSelectedVideo(vid);
    setFeedback(null);

    setEditForm({
      title: vid.title || "",
      description: vid.description || "",
      category: vid.category || "",
      client: vid.client || vid.clientName || "",
      year: vid.year ? String(vid.year) : "",
      websiteSection: firstPlacement?.section || vid.section || "",
      displayPosition: firstPlacement?.position || "",
      placement: Array.isArray(vid.placement) ? vid.placement : [],
      tags: Array.isArray(vid.tags) ? vid.tags : [],
      pageVisibility: {
        home: false,
        about: false,
        services: false,
        insights: false,
        work: false,
        contact: false,
        ...(vid.pageVisibility || {}),
      },
      displaySettings: {
        autoplay: true,
        muted: true,
        loop: true,
        priority: "normal",
        ...(vid.displaySettings || {}),
      },
      featured: Boolean(vid.featured),
      order: Number(vid.order || 0),
      status: vid.status || "active",
    });

    setIsEditing(false);
  };

  const handleSaveVideo = async () => {
    if (!selectedVideo) return;
    if (!editForm.title.trim()) {
      setErrorMessage("Video title cannot be empty.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setFeedback(null);

    try {
      const placement =
        editForm.websiteSection && editForm.displayPosition
          ? [
              {
                section: editForm.websiteSection,
                position: editForm.displayPosition,
              },
            ]
          : [];

      const updates = {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        client: editForm.client.trim(),
        year: editForm.year.trim(),
        section: editForm.websiteSection,
        placement,
        tags: editForm.tags,
        pageVisibility: editForm.pageVisibility,
        displaySettings: editForm.displaySettings,
        featured: Boolean(editForm.featured),
        order: Number(editForm.order || 0),
        status: editForm.status,
      };

      await updateVideoMetadata(selectedVideo.id, updates);

      const updated = { ...selectedVideo, ...updates };
      setVideos((prev) =>
        prev.map((video) => (video.id === selectedVideo.id ? updated : video))
      );
      setSelectedVideo(updated);
      setIsEditing(false);
      setFeedback(`Saved changes for "${updated.title}".`);
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || "Failed to save video settings.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-shell">
      <Seo title="Video Library — Big Day Admin" noIndex />
      <AdminNavigation />

      <main className="admin-shell__content">
        <div className="admin-videos theme-dark" data-theme="dark">
          <section className="admin-panel">
            <div className="admin-panel__inner">
              <SectionHeader
                eyebrow="Library"
                title={
                  <>
                    Studio Assets{" "}
                    <span className="count">
                      [{filteredVideos.length}/{videos.length}]
                    </span>
                  </>
                }
                actions={
                  <button
                    type="button"
                    className={`btn-outline ${loading ? "is-disabled" : ""}`}
                    onClick={loadVideos}
                    disabled={loading}
                  >
                    <RefreshCw size={14} className={loading ? "spin" : ""} />{" "}
                    {loading ? "Syncing" : "Refresh"}
                  </button>
                }
              />

              <div className="admin-overview-grid">
                <div className="admin-stat">
                  <span className="mono">Total films</span>
                  <strong>{stats.total}</strong>
                </div>
                <div className="admin-stat">
                  <span className="mono">Active</span>
                  <strong>{stats.activeCount}</strong>
                </div>
                <div className="admin-stat">
                  <span className="mono">Draft / Archived</span>
                  <strong>{stats.draftCount}</strong>
                </div>
                <div className="admin-stat">
                  <span className="mono">Publitio / Vimeo</span>
                  <strong>
                    {stats.publitioCount} / {stats.vimeoCount}
                  </strong>
                </div>
              </div>

              <div className="library-toolbar">
                <div className="library-search">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Search library"
                    placeholder="Search title, client or category…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <label className="library-status-filter">
                  <span className="mono">Status</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
              </div>

              {feedback && (
                <div className="alert-banner alert-banner--success" role="status">
                  <div>
                    <Check size={15} aria-hidden="true" />
                    <span>{feedback}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    aria-label="Dismiss"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {errorMessage && (
                <div className="alert-banner" role="alert">
                  <div>
                    <span>{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    aria-label="Dismiss"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {!loading && videos.length > 0 && (
                <div className="filter-row">
                  <button
                    type="button"
                    className="filter-nav-btn"
                    onClick={() => scrollFilters("left")}
                    style={{
                      opacity: canScrollLeft ? 1 : 0,
                      pointerEvents: canScrollLeft ? "all" : "none",
                    }}
                    aria-label="Scroll filters left"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div className="filter-strip" ref={filterRef} onScroll={checkScroll}>
                    <Filter size={13} className="filter-strip__icon" />
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`filter-chip ${
                          activeCategory === cat ? "is-active" : ""
                        }`}
                        onClick={() => setActiveCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="filter-nav-btn"
                    onClick={() => scrollFilters("right")}
                    style={{
                      opacity: canScrollRight ? 1 : 0,
                      pointerEvents: canScrollRight ? "all" : "none",
                    }}
                    aria-label="Scroll filters right"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {loading ? (
                <LoadingState label="Loading library…" />
              ) : filteredVideos.length ? (
                <div className="library-grid">
                  {filteredVideos.map((vid) => (
                    <article className="library-card glass" key={vid.id}>
                      <button
                        type="button"
                        className="library-card__thumb"
                        data-orientation={getOrientation(vid)}
                        style={{ aspectRatio: getAspectCss(vid) }}
                        onClick={() => openVideo(vid)}
                        aria-label={`Preview ${vid.title}`}
                      >
                        {vid.thumbnail ? (
                          <img src={vid.thumbnail} alt="" loading="lazy" />
                        ) : (
                          <div className="library-card__no-thumb" aria-hidden="true" />
                        )}
                        <span className="library-card__play">
                          <Play size={16} fill="currentColor" />
                        </span>
                        <span className="mono library-card__duration">
                          {formatDuration(vid.duration)}
                        </span>
                        <span className="mono library-card__format">
                          {getOrientation(vid) === "portrait" ? "VERTICAL" : getOrientation(vid) === "square" ? "SQUARE" : "WIDESCREEN"}
                        </span>
                      </button>

                      <div className="library-card__body">
                        <h4>{vid.title}</h4>

                        <div className="library-card__meta">
                          <Badge tone="neutral">{vid.category || "General"}</Badge>
                          <Badge
                            tone={
                              String(vid.status || "active").toLowerCase() === "active"
                                ? "success"
                                : "neutral"
                            }
                          >
                            {vid.status || "active"}
                          </Badge>
                          {vid.resolution && (
                            <span className="mono">{vid.resolution}</span>
                          )}
                        </div>

                        <p className="library-card__desc">
                          {vid.description || "No description yet."}
                        </p>

                        <div className="library-card__actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => openVideo(vid)}
                            aria-label={`Edit ${vid.title}`}
                          >
                            <Edit3 size={13} />
                          </button>

                          {vid.url && (
                            <a
                              href={vid.url}
                              target="_blank"
                              rel="noreferrer"
                              className="icon-btn"
                              aria-label={`Open source for ${vid.title}`}
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}

                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            onClick={() => handleDelete(vid)}
                            disabled={deleting === vid.id}
                            aria-label={`Delete ${vid.title}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No assets found"
                  text="Try adjusting your search, status filter, or category filter."
                  icon={Film}
                />
              )}
            </div>
          </section>

          <Modal
            open={Boolean(selectedVideo)}
            onClose={() => {
              if (!isSaving) {
                setSelectedVideo(null);
                setIsEditing(false);
              }
            }}
            title={isEditing ? "Edit Video Asset" : selectedVideo?.title}
          >
            {selectedVideo && (
              <div className="video-modal">
                <div
                  className="video-modal__player"
                  data-orientation={getOrientation(selectedVideo)}
                  style={{ aspectRatio: getAspectCss(selectedVideo) }}
                >
                  <ModalVideoPlayer video={selectedVideo} />
                </div>

                <div className="video-modal__meta">
                  <Badge tone="neutral">
                    {selectedVideo.category || "General"}
                  </Badge>
                  <span className="mono">
                    {formatDuration(selectedVideo.duration)}
                  </span>
                  {selectedVideo.resolution && (
                    <span className="mono">{selectedVideo.resolution}</span>
                  )}
                  {selectedVideo.platform && (
                    <span className="mono">{selectedVideo.platform}</span>
                  )}
                </div>

                {!isEditing ? (
                  <>
                    <div className="video-details-grid">
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">Title</span>
                        <strong>{selectedVideo.title || "Untitled"}</strong>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">Category</span>
                        <strong>{selectedVideo.category || "General"}</strong>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">Client</span>
                        <strong>
                          {selectedVideo.client ||
                            selectedVideo.clientName ||
                            "Not set"}
                        </strong>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">Year</span>
                        <strong>{selectedVideo.year || "Not set"}</strong>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">
                          Website Section
                        </span>
                        <strong>
                          {selectedVideo.section ||
                            selectedVideo.placement?.[0]?.section ||
                            "Not assigned"}
                        </strong>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">Status</span>
                        <Badge
                          tone={
                            selectedVideo.status === "active"
                              ? "success"
                              : "neutral"
                          }
                        >
                          {selectedVideo.status || "active"}
                        </Badge>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">Order</span>
                        <strong>{Number(selectedVideo.order || 0)}</strong>
                      </div>
                      <div className="video-detail-card">
                        <span className="video-detail-card__label">
                          Featured
                        </span>
                        <strong>{selectedVideo.featured ? "Yes" : "No"}</strong>
                      </div>
                    </div>

                    <div className="video-modal__desc">
                      <div className="video-modal__desc-head">
                        <h4>Description</h4>
                      </div>
                      <p>{selectedVideo.description || "No description yet."}</p>
                    </div>

                    <div className="video-settings-section">
                      <div className="video-settings-section__head">
                        <div>
                          <span className="section-label">Visibility</span>
                          <h4>Website Pages</h4>
                        </div>
                      </div>
                      <div className="visibility-summary">
                        {Object.entries(selectedVideo.pageVisibility || {})
                          .filter(([, enabled]) => enabled)
                          .map(([page]) => (
                            <Badge key={page} tone="neutral">
                              {page}
                            </Badge>
                          ))}
                        {!Object.values(
                          selectedVideo.pageVisibility || {}
                        ).some(Boolean) && (
                          <span className="muted">Not visible on any page</span>
                        )}
                      </div>
                    </div>

                    <div className="video-modal__footer-actions">
                      <button
                        type="button"
                        className="btn-solid"
                        onClick={() => setIsEditing(true)}
                      >
                        <Edit3 size={14} />
                        Edit Video
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="video-editor">
                    <section className="video-editor__section">
                      <div className="video-editor__section-head">
                        <span className="section-label">Content</span>
                        <h4>Basic Information</h4>
                      </div>

                      <div className="video-editor__grid">
                        <label className="admin-field admin-field--full">
                          <span>Title</span>
                          <input
                            type="text"
                            value={editForm.title}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                title: e.target.value,
                              }))
                            }
                            placeholder="Video title"
                          />
                        </label>

                        <label className="admin-field">
                          <span>Category</span>
                          <select
                            value={editForm.category}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                category: e.target.value,
                              }))
                            }
                          >
                            <option value="">Select category</option>
                            {CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="admin-field">
                          <span>Status</span>
                          <select
                            value={editForm.status}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                status: e.target.value,
                              }))
                            }
                          >
                            <option value="active">Active</option>
                            <option value="draft">Draft</option>
                            <option value="archived">Archived</option>
                          </select>
                        </label>

                        <label className="admin-field">
                          <span>Client</span>
                          <input
                            type="text"
                            value={editForm.client}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                client: e.target.value,
                              }))
                            }
                            placeholder="Optional client name"
                          />
                        </label>

                        <label className="admin-field">
                          <span>Year</span>
                          <input
                            type="text"
                            value={editForm.year}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                year: e.target.value,
                              }))
                            }
                            placeholder="e.g. 2026"
                          />
                        </label>

                        <label className="admin-field admin-field--full">
                          <span>Description</span>
                          <textarea
                            rows={5}
                            value={editForm.description}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                description: e.target.value,
                              }))
                            }
                            placeholder="Describe this video…"
                          />
                        </label>
                      </div>
                    </section>

                    <section className="video-editor__section">
                      <div className="video-editor__section-head">
                        <span className="section-label">Placement</span>
                        <h4>Where should this video appear?</h4>
                      </div>

                      <div className="video-editor__grid">
                        <label className="admin-field">
                          <span>Website Section</span>
                          <select
                            value={editForm.websiteSection}
                            onChange={(e) => {
                              const section = e.target.value;
                              setEditForm((prev) => ({
                                ...prev,
                                websiteSection: section,
                                displayPosition: "",
                              }));
                            }}
                          >
                            <option value="">Select section</option>
                            {WEBSITE_SECTIONS.map((section) => (
                              <option key={section.id} value={section.id}>
                                {section.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="admin-field">
                          <span>Display Position</span>
                          <select
                            value={editForm.displayPosition}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                displayPosition: e.target.value,
                              }))
                            }
                            disabled={!editForm.websiteSection}
                          >
                            <option value="">Select position</option>
                            {getSectionPositions(editForm.websiteSection).map(
                              (position) => (
                                <option key={position.id} value={position.id}>
                                  {position.label}
                                </option>
                              )
                            )}
                          </select>
                        </label>
                      </div>
                    </section>

                    <section className="video-editor__section">
                      <div className="video-editor__section-head">
                        <span className="section-label">Visibility</span>
                        <h4>Show On Pages</h4>
                      </div>

                      <div className="checkbox-grid">
                        {[
                          ["home", "Home"],
                          ["services", "Services"],
                          ["work", "Work"],
                          ["about", "About"],
                          ["insights", "Insights"],
                          ["contact", "Contact"],
                        ].map(([key, label]) => (
                          <label key={key} className="admin-checkbox">
                            <input
                              type="checkbox"
                              checked={Boolean(editForm.pageVisibility[key])}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  pageVisibility: {
                                    ...prev.pageVisibility,
                                    [key]: e.target.checked,
                                  },
                                }))
                              }
                            />
                            <span className="admin-checkbox__box">
                              <Check size={12} />
                            </span>
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </section>

                    <section className="video-editor__section">
                      <div className="video-editor__section-head">
                        <span className="section-label">Playback</span>
                        <h4>Display Settings</h4>
                      </div>

                      <div className="checkbox-grid">
                        {[
                          ["autoplay", "Autoplay"],
                          ["muted", "Muted"],
                          ["loop", "Loop"],
                        ].map(([key, label]) => (
                          <label key={key} className="admin-checkbox">
                            <input
                              type="checkbox"
                              checked={Boolean(editForm.displaySettings[key])}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  displaySettings: {
                                    ...prev.displaySettings,
                                    [key]: e.target.checked,
                                  },
                                }))
                              }
                            />
                            <span className="admin-checkbox__box">
                              <Check size={12} />
                            </span>
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>

                      <div className="video-editor__grid">
                        <label className="admin-field">
                          <span>Priority</span>
                          <select
                            value={editForm.displaySettings.priority || "normal"}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                displaySettings: {
                                  ...prev.displaySettings,
                                  priority: e.target.value,
                                },
                              }))
                            }
                          >
                            <option value="low">Low</option>
                            <option value="normal">Normal</option>
                            <option value="high">High</option>
                          </select>
                        </label>

                        <label className="admin-field">
                          <span>Display Order</span>
                          <input
                            type="number"
                            min="0"
                            value={editForm.order}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                order: e.target.value,
                              }))
                            }
                          />
                        </label>
                      </div>
                    </section>

                    <section className="video-editor__section">
                      <div className="video-editor__section-head">
                        <span className="section-label">Curation</span>
                        <h4>Featured Content</h4>
                      </div>

                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={editForm.featured}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              featured: e.target.checked,
                            }))
                          }
                        />
                        <span className="admin-checkbox__box">
                          <Check size={12} />
                        </span>
                        <span>Feature this video on the website</span>
                      </label>
                    </section>

                    <section className="video-editor__section">
                      <div className="video-editor__section-head">
                        <span className="section-label">Organization</span>
                        <h4>Tags</h4>
                      </div>

                      <label className="admin-field admin-field--full">
                        <span>
                          Tags <small>Separate with commas</small>
                        </span>
                        <input
                          type="text"
                          value={editForm.tags.join(", ")}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              tags: e.target.value
                                .split(",")
                                .map((tag) => tag.trim())
                                .filter(Boolean),
                            }))
                          }
                          placeholder="commercial, brand, campaign"
                        />
                      </label>
                    </section>

                    <div className="video-editor__actions">
                      <button
                        type="button"
                        className="btn-outline"
                        disabled={isSaving}
                        onClick={() => openVideo(selectedVideo)}
                      >
                        <X size={14} />
                        Cancel
                      </button>

                      <button
                        type="button"
                        className="btn-solid"
                        disabled={isSaving}
                        onClick={handleSaveVideo}
                      >
                        <Save size={14} />
                        {isSaving ? "Saving…" : "Save Changes"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Modal>
        </div>
      </main>
    </div>
  );
}
