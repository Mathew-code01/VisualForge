import { useEffect, useState } from "react";
import { apiUrl } from "../config/api.js";
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from "../config/defaultContent.js";

let cachedContent = null;
let inflightPromise = null;

export function invalidateSiteContentCache() {
  cachedContent = null;
  inflightPromise = null;
}

export async function fetchSiteContent() {
  if (cachedContent) return cachedContent;
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch(apiUrl("/api/content"))
    .then(async (res) => {
      if (!res.ok) return DEFAULT_SITE_CONTENT;
      const data = await res.json();
      const merged = mergeSiteContent(data?.content);
      cachedContent = merged;
      return merged;
    })
    .catch(() => DEFAULT_SITE_CONTENT)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export default function useSiteContent() {
  const [content, setContent] = useState(cachedContent || DEFAULT_SITE_CONTENT);

  useEffect(() => {
    let active = true;
    fetchSiteContent().then((loaded) => {
      if (active) setContent(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return content;
}
