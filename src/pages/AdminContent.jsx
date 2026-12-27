import { useEffect, useState } from "react";
import { Check, RotateCcw, Save, X } from "lucide-react";

import Seo from "../components/Seo";
import AdminNavigation from "../components/admin/AdminNavigation.jsx";
import { LoadingState, SectionHeader } from "../components/admin/AdminShared.jsx";
import { DEFAULT_SITE_CONTENT } from "../config/defaultContent.js";
import { fetchSiteContent, invalidateSiteContentCache } from "../hooks/useSiteContent.js";
import { saveAdminContent } from "../services/adminService.js";
import "../styles/pages/admincms.css";

export default function AdminContent() {
  const [form, setForm] = useState(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    fetchSiteContent()
      .then((content) => {
        if (active) setForm(content);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = (section, key, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  const updateService = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      services: prev.services.map((svc, idx) =>
        idx === index ? { ...svc, [key]: value } : svc
      ),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await saveAdminContent(form);
      invalidateSiteContentCache();
      setFeedback("Site content saved to Firestore.");
    } catch (err) {
      setError(err.message || "Failed to save site content.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (!window.confirm("Restore default copy in the editor? Save to apply publicly.")) {
      return;
    }
    setForm(DEFAULT_SITE_CONTENT);
    setFeedback("Defaults loaded in editor. Click Save Changes to publish.");
  };

  return (
    <div className="admin-shell">
      <Seo title="Site Content — Big Day Admin" noIndex />
      <AdminNavigation />

      <main className="admin-shell__content">
        <div className="admin-cms theme-dark" data-theme="dark">
          <section className="admin-panel">
            <div className="admin-panel__inner">
              <SectionHeader
                eyebrow="CMS"
                title="Site Content &amp; Settings"
                subtitle="Edit public copy, services, contact emails, and SEO defaults without touching source code."
                actions={
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleResetDefaults}
                    disabled={saving || loading}
                  >
                    <RotateCcw size={14} /> Load Defaults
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

              {loading ? (
                <LoadingState label="Loading site content…" />
              ) : (
                <form className="cms-form" onSubmit={handleSave}>
                  <section className="cms-card">
                    <h3>Homepage Hero &amp; Story</h3>
                    <div className="cms-grid">
                      <label className="admin-field admin-field--full">
                        <span>Hero Kicker</span>
                        <input
                          type="text"
                          value={form.home.kicker}
                          onChange={(e) => updateField("home", "kicker", e.target.value)}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Headline Line 1</span>
                        <input
                          type="text"
                          value={form.home.headlineLine1}
                          onChange={(e) => updateField("home", "headlineLine1", e.target.value)}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Headline Emphasis (italic blue)</span>
                        <input
                          type="text"
                          value={form.home.headlineEmphasis}
                          onChange={(e) => updateField("home", "headlineEmphasis", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Headline Line 2</span>
                        <input
                          type="text"
                          value={form.home.headlineLine2}
                          onChange={(e) => updateField("home", "headlineLine2", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Hero Subheadline</span>
                        <textarea
                          rows={2}
                          value={form.home.subheadline}
                          onChange={(e) => updateField("home", "subheadline", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Services Intro Description</span>
                        <textarea
                          rows={2}
                          value={form.home.servicesDescription}
                          onChange={(e) => updateField("home", "servicesDescription", e.target.value)}
                        />
                      </label>
                    </div>
                  </section>

                  <section className="cms-card">
                    <h3>Services</h3>
                    <div className="cms-services-list">
                      {form.services.map((service, index) => (
                        <div className="cms-service-editor" key={service.id || index}>
                          <span className="mono cms-service-editor__num">
                            {service.number || String(index + 1).padStart(2, "0")}
                          </span>
                          <div className="cms-grid">
                            <label className="admin-field">
                              <span>Name</span>
                              <input
                                type="text"
                                value={service.name}
                                onChange={(e) => updateService(index, "name", e.target.value)}
                              />
                            </label>
                            <label className="admin-field">
                              <span>Linked Work Category</span>
                              <input
                                type="text"
                                value={service.workCategory || ""}
                                onChange={(e) => updateService(index, "workCategory", e.target.value)}
                              />
                            </label>
                            <label className="admin-field admin-field--full">
                              <span>Summary</span>
                              <textarea
                                rows={2}
                                value={service.summary}
                                onChange={(e) => updateService(index, "summary", e.target.value)}
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="cms-card">
                    <h3>About Page</h3>
                    <div className="cms-grid">
                      <label className="admin-field">
                        <span>Headline Line 1</span>
                        <input
                          type="text"
                          value={form.about.headlineLine1}
                          onChange={(e) => updateField("about", "headlineLine1", e.target.value)}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Headline Emphasis</span>
                        <input
                          type="text"
                          value={form.about.headlineEmphasis}
                          onChange={(e) => updateField("about", "headlineEmphasis", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Lead Copy</span>
                        <textarea
                          rows={3}
                          value={form.about.lead}
                          onChange={(e) => updateField("about", "lead", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Creative Evolution Copy</span>
                        <textarea
                          rows={3}
                          value={form.about.evolutionCopy}
                          onChange={(e) => updateField("about", "evolutionCopy", e.target.value)}
                        />
                      </label>
                    </div>
                  </section>

                  <section className="cms-card">
                    <h3>Contact &amp; SEO Defaults</h3>
                    <div className="cms-grid">
                      <label className="admin-field">
                        <span>General Email</span>
                        <input
                          type="email"
                          value={form.contact.email}
                          onChange={(e) => updateField("contact", "email", e.target.value)}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Booking Email</span>
                        <input
                          type="email"
                          value={form.contact.bookingEmail}
                          onChange={(e) => updateField("contact", "bookingEmail", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Default Site Title</span>
                        <input
                          type="text"
                          value={form.seo.siteTitle}
                          onChange={(e) => updateField("seo", "siteTitle", e.target.value)}
                        />
                      </label>
                      <label className="admin-field admin-field--full">
                        <span>Default Meta Description</span>
                        <textarea
                          rows={2}
                          value={form.seo.defaultDescription}
                          onChange={(e) => updateField("seo", "defaultDescription", e.target.value)}
                        />
                      </label>
                    </div>
                  </section>

                  <div className="cms-form__actions">
                    <button type="submit" className="btn-solid" disabled={saving}>
                      <Save size={15} />
                      {saving ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
