import { useEffect } from "react";

const SITE_URL = "https://bigdayma.com";
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;

function setMeta(attribute, key, content) {
  if (!content) return;
  let node = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!node) {
    node = document.createElement("meta");
    node.setAttribute(attribute, key);
    document.head.appendChild(node);
  }
  node.setAttribute("content", content);
}

export default function Seo({
  title,
  description,
  image,
  path,
  type = "website",
  noIndex = false,
  jsonLd = null,
}) {
  useEffect(() => {
    const pathname = path || window.location.pathname;
    const canonicalUrl = `${SITE_URL}${pathname}`;
    const resolvedImage = image || DEFAULT_IMAGE;

    if (title) {
      document.title = title;
      setMeta("name", "title", title);
      setMeta("property", "og:title", title);
      setMeta("name", "twitter:title", title);
    }

    if (description) {
      setMeta("name", "description", description);
      setMeta("property", "og:description", description);
      setMeta("name", "twitter:description", description);
    }

    setMeta("name", "robots", noIndex ? "noindex, nofollow" : "index, follow");
    setMeta("property", "og:type", type);
    setMeta("property", "og:site_name", "Big Day");
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:image", resolvedImage);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:url", canonicalUrl);
    setMeta("name", "twitter:image", resolvedImage);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [description, image, noIndex, path, title, type]);

  useEffect(() => {
    const id = "vf-jsonld";
    const existing = document.getElementById(id);
    if (!jsonLd) {
      existing?.remove();
      return;
    }

    const script = existing || document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(jsonLd);
    if (!existing) document.head.appendChild(script);

    return () => {
      document.getElementById(id)?.remove();
    };
  }, [jsonLd]);

  return null;
}
