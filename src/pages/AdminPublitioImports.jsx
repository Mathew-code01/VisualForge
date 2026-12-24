import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Database,
  FileVideo2,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";

import Seo from "../components/Seo";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import {
  Badge,
  CATEGORIES,
  EmptyState,
  LoadingState,
  SectionHeader,
  WEBSITE_SECTIONS,
  formatDuration,
  getSectionPositions,
} from "../components/admin/AdminShared.jsx";
import {
  importPublitioAsset,
  syncPublitioLibrary,
} from "../firebase/uploadVideo.js";
import { findLibraryEntry, libraryPrefill } from "../data/projectLibrary.js";
import videoPlaceholder from "../assets/images/video-placeholder.webp";

import "../styles/pages/adminpublitioimports.css";

const PAGE_OPTIONS = [
  ["home", "Home"],
  ["services", "Services"],
  ["work", "Work"],
  ["about", "About"],
  ["insights", "Insights"],
  ["contact", "Contact"],
];

const EMPTY_VISIBILITY = Object.fromEntries(
  PAGE_OPTIONS.map(([key]) => [key, false])
);

function formatFileSize(bytes) {
  const sizeMb = Number(bytes || 0) / (1024 * 1024);
  return sizeMb >= 1024
    ? `${(sizeMb / 1024).toFixed(1)} GB`
    : `${sizeMb.toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return "Not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not provided"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function initialMetadata(asset) {
  const libraryEntry = findLibraryEntry(
    asset.originalFilename || asset.title || asset.publicId
  ) || findLibraryEntry(asset.title) || findLibraryEntry(asset.suggestedTitle);
  const suggested = libraryPrefill(libraryEntry);
  const section = libraryEntry?.suggest?.slot?.section || "";
  const position = libraryEntry?.suggest?.slot?.position || "";

  return {
    title: suggested?.title || asset.suggestedTitle || asset.title || "",
    description: suggested?.description || asset.description || "",
    category: suggested?.category || "",
    tags: suggested?.tags || asset.tags || [],
    client: suggested?.client || "",
    year: "",
    section,
    placement:
      section && position ? [{ section, position }] : [],
    featured: Boolean(suggested?.featured),
    order: 0,
    status: "draft",
    pageVisibility: {
      ...EMPTY_VISIBILITY,
      ...(suggested?.pageVisibility || {}),
    },
    displaySettings: {
      autoplay: true,
      muted: true,
      loop: true,
      priority: "normal",
    },
    duration: asset.duration ?? 0,
    resolution: asset.resolution || "",
    width: asset.width || 0,
    height: asset.height || 0,
    thumbnail: asset.thumbnail || "",
  };
}

export default function AdminPublitioImports() {
  const [assets, setAssets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [syncedAt, setSyncedAt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("unintegrated");
  const [selectedId, setSelectedId] = useState(null);
  const [metadata, setMetadata] = useState(null);

  const selectedAsset = assets.find((asset) => asset.id === selectedId) || null;

  useEffect(() => {
    if (!selectedAsset) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        setSelectedId(null);
        setMetadata(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedAsset, saving]);

  const filteredAssets = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return assets.filter((asset) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "integrated" && asset.integrated) ||
        (filter === "unintegrated" && !asset.integrated);
      const matchesSearch =
        !searchTerm ||
        [
          asset.originalFilename,
          asset.title,
          asset.suggestedTitle,
          asset.publicId,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(searchTerm));
      return matchesFilter && matchesSearch;
    });
  }, [assets, filter, search]);

  const handleSync = async () => {
    setLoading(true);
    setError("");
    setFeedback("");
    try {
      const result = await syncPublitioLibrary();
      setAssets(result.assets);
      setSummary(result.summary);
      setSyncedAt(result.syncedAt);
      setSelectedId(null);
      setMetadata(null);
    } catch (syncError) {
      setError(syncError.message || "Could not synchronize the Publitio library.");
    } finally {
      setLoading(false);
    }
  };

  const openEditor = (asset) => {
    if (asset.integrated) return;
    setSelectedId(asset.id);
    setMetadata(initialMetadata(asset));
    setError("");
    setFeedback("");
  };

  const updateMetadata = (updates) => {
    setMetadata((current) => ({ ...current, ...updates }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!selectedAsset || !metadata || saving) return;
    if (!metadata.title.trim()) {
      setError("Enter a title before saving.");
      return;
    }
    if (!metadata.category) {
      setError("Choose a category before saving.");
      return;
    }

    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const result = await importPublitioAsset(selectedAsset.id, metadata);
      if (!result.success || !result.videoId) {
        throw new Error("VisualForge did not confirm the metadata save.");
      }

      setAssets((current) =>
        current.map((asset) =>
          asset.id === selectedAsset.id
            ? {
                ...asset,
                integrated: true,
                videoDocumentId: result.videoId,
                integratedTitle: metadata.title.trim(),
              }
            : asset
        )
      );
      setSummary((current) =>
        current
          ? {
              ...current,
              integrated: current.integrated + 1,
              unintegrated: Math.max(0, current.unintegrated - 1),
            }
          : current
      );
      setSelectedId(null);
      setMetadata(null);
      setFeedback(`“${metadata.title.trim()}” was added to VisualForge.`);
    } catch (saveError) {
      setError(saveError.message || "Metadata could not be saved. Your edits are still here.");
    } finally {
      setSaving(false);
    }
  };

  const selectedPosition =
    metadata?.placement?.[0]?.position || "";

  return (
    <div className="admin-shell">
      <Seo title="Publitio Imports — Big Day Admin" noIndex />
      <AdminNavigation />

      <main className="admin-shell__content">
        <div className="admin-publitio-imports theme-dark" data-theme="dark">
          <section className="admin-panel">
            <div className="admin-panel__inner">
              <SectionHeader
                eyebrow="Cloud Library"
                title="Publitio Imports"
                subtitle="Find existing Publitio videos and add their metadata to VisualForge. Importing never uploads or copies the video."
                actions={
                  <button
                    type="button"
                    className="btn-solid"
                    onClick={handleSync}
                    disabled={loading || saving}
                  >
                    {loading ? (
                      <LoaderCircle size={15} className="spin" />
                    ) : (
                      <RefreshCw size={15} />
                    )}
                    {loading ? "Syncing library…" : "Sync Library"}
                  </button>
                }
              />

              {error && !selectedAsset && (
                <div className="alert-banner" role="alert">
                  <span>{error}</span>
                  {loading && <LoaderCircle size={16} className="spin" />}
                </div>
              )}
              {feedback && (
                <div className="alert-banner alert-banner--success" role="status">
                  <CheckCircle2 size={16} />
                  <span>{feedback}</span>
                </div>
              )}

              {summary && (
                <div className="publitio-import-stats" aria-label="Publitio library counts">
                  <div className="publitio-import-stat">
                    <span className="mono">Publitio videos</span>
                    <strong>{summary.totalAssets}</strong>
                  </div>
                  <div className="publitio-import-stat">
                    <span className="mono">Ready to import</span>
                    <strong>{summary.unintegrated}</strong>
                  </div>
                  <div className="publitio-import-stat">
                    <span className="mono">Already in VisualForge</span>
                    <strong>{summary.integrated}</strong>
                  </div>
                  <p className="publitio-import-synced">
                    Last synced {syncedAt ? new Date(syncedAt).toLocaleString() : "—"}
                  </p>
                </div>
              )}

              <div className="publitio-import-toolbar">
                <label className="publitio-import-search">
                  <Search size={16} aria-hidden="true" />
                  <span className="sr-only">Search filename, title, or Public ID</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search filename, title, or Public ID"
                    disabled={!summary}
                  />
                </label>
                <div className="publitio-import-filters" aria-label="Filter videos">
                  {[
                    ["unintegrated", "Unintegrated"],
                    ["integrated", "Already integrated"],
                    ["all", "All videos"],
                  ].map(([value, label]) => (
                    <button
                      type="button"
                      key={value}
                      className={`btn-outline ${filter === value ? "active" : ""}`}
                      onClick={() => setFilter(value)}
                      disabled={!summary}
                    >
                      {label}
                      {value === "unintegrated" && summary && (
                        <span className="publitio-import-filter-count">
                          {summary.unintegrated}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {loading && !summary ? (
                <LoadingState label="Connecting to the Publitio library…" />
              ) : !summary ? (
                <div className="publitio-import-empty">
                  <EmptyState
                    icon={Database}
                    title="Sync the Publitio library"
                    text="Synchronize only when you’re ready. Existing videos are matched against VisualForge before they’re shown as import candidates."
                  />
                  <button
                    type="button"
                    className="btn-solid"
                    onClick={handleSync}
                    disabled={loading}
                  >
                    <RefreshCw size={15} />
                    Sync Library
                  </button>
                </div>
              ) : filteredAssets.length === 0 ? (
                <EmptyState
                  icon={FileVideo2}
                  title={
                    search
                      ? "No videos match this search"
                      : filter === "unintegrated"
                        ? "All videos are integrated"
                        : "No videos in this view"
                  }
                  text={
                    search
                      ? "Try another filename, title, or Publitio Public ID."
                      : "The selected filter has no videos to show."
                  }
                />
              ) : (
                <div className="publitio-import-grid">
                  {filteredAssets.map((asset) => (
                    <article
                      className={`publitio-import-card ${asset.integrated ? "is-integrated" : ""}`}
                      key={asset.id}
                    >
                      <div className="publitio-import-card__image">
                        <img
                          src={asset.thumbnail || videoPlaceholder}
                          alt=""
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.src = videoPlaceholder;
                          }}
                        />
                        <span className="publitio-import-card__duration">
                          {asset.duration === null
                            ? "Duration unavailable"
                            : formatDuration(asset.duration)}
                        </span>
                      </div>
                      <div className="publitio-import-card__body">
                        <div className="publitio-import-card__heading">
                          <div>
                            <p className="publitio-import-card__filename">
                              {asset.originalFilename || "Filename not provided by Publitio"}
                            </p>
                            <h2>{asset.suggestedTitle || asset.title || "Untitled video"}</h2>
                          </div>
                          <Badge tone={asset.integrated ? "success" : "warning"}>
                            {asset.integrated ? "Integrated" : "Not linked"}
                          </Badge>
                        </div>
                        <dl className="publitio-import-card__facts">
                          <div>
                            <dt>Resolution</dt>
                            <dd>{asset.resolution || "Not provided"}</dd>
                          </div>
                          <div>
                            <dt>File size</dt>
                            <dd>{formatFileSize(asset.size)}</dd>
                          </div>
                          <div>
                            <dt>Public ID</dt>
                            <dd className="mono">{asset.publicId || "Not provided"}</dd>
                          </div>
                          <div>
                            <dt>Uploaded</dt>
                            <dd>{formatDate(asset.createdAt)}</dd>
                          </div>
                        </dl>
                        {asset.integrated ? (
                          <p className="publitio-import-card__linked">
                            <ShieldCheck size={14} />
                            Linked as {asset.integratedTitle || "a VisualForge video"}
                          </p>
                        ) : (
                          <button
                            type="button"
                            className="btn-outline publitio-import-card__action"
                            onClick={() => openEditor(asset)}
                          >
                            <Upload size={15} />
                            Review &amp; import
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {selectedAsset && metadata && (
                <div
                  className="publitio-import-dialog-backdrop"
                  onMouseDown={(event) => {
                    if (event.target === event.currentTarget && !saving) {
                      setSelectedId(null);
                      setMetadata(null);
                    }
                  }}
                >
                  <section
                    className="publitio-import-dialog"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="publitio-import-editor-title"
                  >
                    <header className="publitio-import-dialog__header">
                      <div>
                        <span className="section-label">Metadata review</span>
                        <h2 id="publitio-import-editor-title">Add to VisualForge</h2>
                        <p>The existing Publitio video stays where it is. Only metadata is saved.</p>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Close metadata editor"
                        disabled={saving}
                        onClick={() => {
                          setSelectedId(null);
                          setMetadata(null);
                        }}
                      >
                        <X size={17} />
                      </button>
                    </header>

                    <form className="publitio-import-form" onSubmit={handleSave}>
                      {error && (
                        <div className="alert-banner" role="alert">
                          {error}
                        </div>
                      )}

                      <section className="publitio-import-form__section">
                        <h3>Content</h3>
                        <div className="publitio-import-form__grid">
                          <label className="admin-field admin-field--full">
                            <span>Title <b aria-hidden="true">*</b></span>
                            <input
                              value={metadata.title}
                              maxLength={200}
                              required
                              onChange={(event) => updateMetadata({ title: event.target.value })}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Category <b aria-hidden="true">*</b></span>
                            <select
                              value={metadata.category}
                              required
                              onChange={(event) => updateMetadata({ category: event.target.value })}
                            >
                              <option value="">Select category</option>
                              {CATEGORIES.map((category) => (
                                <option key={category} value={category}>{category}</option>
                              ))}
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Publication status</span>
                            <select
                              value={metadata.status}
                              onChange={(event) => updateMetadata({ status: event.target.value })}
                            >
                              <option value="draft">Draft — hidden</option>
                              <option value="active">Active</option>
                              <option value="archived">Archived</option>
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Client</span>
                            <input
                              value={metadata.client}
                              onChange={(event) => updateMetadata({ client: event.target.value })}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Year</span>
                            <input
                              value={metadata.year}
                              onChange={(event) => updateMetadata({ year: event.target.value })}
                            />
                          </label>
                          <label className="admin-field admin-field--full">
                            <span>Description</span>
                            <textarea
                              rows={4}
                              maxLength={5000}
                              value={metadata.description}
                              onChange={(event) => updateMetadata({ description: event.target.value })}
                            />
                          </label>
                          <label className="admin-field admin-field--full">
                            <span>Tags <small>Separate with commas</small></span>
                            <input
                              value={metadata.tags.join(", ")}
                              onChange={(event) =>
                                updateMetadata({
                                  tags: event.target.value
                                    .split(",")
                                    .map((tag) => tag.trim())
                                    .filter(Boolean),
                                })
                              }
                              placeholder="commercial, brand, campaign"
                            />
                          </label>
                        </div>
                      </section>

                      <section className="publitio-import-form__section">
                        <h3>Website placement</h3>
                        <div className="publitio-import-form__grid">
                          <label className="admin-field">
                            <span>Section</span>
                            <select
                              value={metadata.section}
                              onChange={(event) =>
                                updateMetadata({
                                  section: event.target.value,
                                  placement: [],
                                })
                              }
                            >
                              <option value="">No section</option>
                              {WEBSITE_SECTIONS.map((section) => (
                                <option key={section.id} value={section.id}>{section.label}</option>
                              ))}
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Position</span>
                            <select
                              value={selectedPosition}
                              disabled={!metadata.section}
                              onChange={(event) =>
                                updateMetadata({
                                  placement: event.target.value
                                    ? [{ section: metadata.section, position: event.target.value }]
                                    : [],
                                })
                              }
                            >
                              <option value="">No placement</option>
                              {getSectionPositions(metadata.section).map((position) => (
                                <option key={position.id} value={position.id}>{position.label}</option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <div className="publitio-import-checks">
                          {PAGE_OPTIONS.map(([key, label]) => (
                            <label key={key}>
                              <input
                                type="checkbox"
                                checked={Boolean(metadata.pageVisibility[key])}
                                onChange={(event) =>
                                  updateMetadata({
                                    pageVisibility: {
                                      ...metadata.pageVisibility,
                                      [key]: event.target.checked,
                                    },
                                  })
                                }
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                        <div className="publitio-import-form__grid">
                          <label className="admin-field">
                            <span>Display order</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={metadata.order}
                              onChange={(event) => updateMetadata({ order: event.target.value })}
                            />
                          </label>
                          <label className="publitio-import-check">
                            <input
                              type="checkbox"
                              checked={metadata.featured}
                              onChange={(event) => updateMetadata({ featured: event.target.checked })}
                            />
                            Featured video
                          </label>
                        </div>
                      </section>

                      <section className="publitio-import-form__section">
                        <h3>Playback settings</h3>
                        <div className="publitio-import-form__grid">
                          {[
                            ["autoplay", "Autoplay"],
                            ["muted", "Muted"],
                            ["loop", "Loop"],
                          ].map(([key, label]) => (
                            <label className="publitio-import-check" key={key}>
                              <input
                                type="checkbox"
                                checked={metadata.displaySettings[key]}
                                onChange={(event) =>
                                  updateMetadata({
                                    displaySettings: {
                                      ...metadata.displaySettings,
                                      [key]: event.target.checked,
                                    },
                                  })
                                }
                              />
                              {label}
                            </label>
                          ))}
                          <label className="admin-field">
                            <span>Priority</span>
                            <select
                              value={metadata.displaySettings.priority}
                              onChange={(event) =>
                                updateMetadata({
                                  displaySettings: {
                                    ...metadata.displaySettings,
                                    priority: event.target.value,
                                  },
                                })
                              }
                            >
                              <option value="low">Low</option>
                              <option value="normal">Normal</option>
                              <option value="high">High</option>
                            </select>
                          </label>
                        </div>
                      </section>

                      <section className="publitio-import-form__section">
                        <h3>Existing Publitio asset</h3>
                        <div className="publitio-import-form__grid">
                          <label className="admin-field">
                            <span>Duration (seconds)</span>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              value={metadata.duration}
                              onChange={(event) => updateMetadata({ duration: event.target.value })}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Resolution</span>
                            <input
                              value={metadata.resolution}
                              onChange={(event) => updateMetadata({ resolution: event.target.value })}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Width (pixels)</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={metadata.width}
                              onChange={(event) => updateMetadata({ width: event.target.value })}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Height (pixels)</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={metadata.height}
                              onChange={(event) => updateMetadata({ height: event.target.value })}
                            />
                          </label>
                          <label className="admin-field admin-field--full">
                            <span>Thumbnail URL</span>
                            <input
                              type="url"
                              value={metadata.thumbnail}
                              onChange={(event) => updateMetadata({ thumbnail: event.target.value })}
                            />
                          </label>
                        </div>
                        <dl className="publitio-import-source">
                          <div><dt>Source filename</dt><dd>{selectedAsset.originalFilename || "Not exposed by Publitio"}</dd></div>
                          <div><dt>Publitio title</dt><dd>{selectedAsset.title || "Not provided"}</dd></div>
                          <div><dt>File size</dt><dd>{formatFileSize(selectedAsset.size)} · verified from Publitio</dd></div>
                          <div><dt>Asset ID</dt><dd className="mono">{selectedAsset.id}</dd></div>
                          <div><dt>Public ID</dt><dd className="mono">{selectedAsset.publicId || "Not provided"}</dd></div>
                          <div><dt>Media type</dt><dd>{selectedAsset.mimeType || selectedAsset.extension || "Not provided"}</dd></div>
                          <div className="publitio-import-source__url">
                            <dt>Playback URL</dt>
                            <dd>
                              {selectedAsset.url ? (
                                <a href={selectedAsset.url} target="_blank" rel="noreferrer">
                                  {selectedAsset.url}
                                </a>
                              ) : "Not provided"}
                            </dd>
                          </div>
                        </dl>
                        <p className="publitio-import-note">
                          This import saves metadata only. The video, source URL, and Publitio asset ID remain attached to the existing cloud asset.
                        </p>
                      </section>

                      <footer className="publitio-import-form__actions">
                        <button
                          type="button"
                          className="btn-outline"
                          disabled={saving}
                          onClick={() => {
                            setSelectedId(null);
                            setMetadata(null);
                          }}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="btn-solid" disabled={saving}>
                          {saving ? (
                            <LoaderCircle size={15} className="spin" />
                          ) : (
                            <CheckCircle2 size={15} />
                          )}
                          {saving ? "Saving metadata…" : "Save to VisualForge"}
                        </button>
                      </footer>
                    </form>
                  </section>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
