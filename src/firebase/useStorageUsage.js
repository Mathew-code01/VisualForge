import { useState, useEffect, useCallback } from "react";
import { auth } from "./config.js";
import { apiUrl } from "../config/api.js";

export default function useStorageUsage() {
  const [isAuditing, setIsAuditing] = useState(false);
  const [data, setData] = useState({
    publitio: { usedMB: 0, limitMB: 0, percent: 0, fileCount: 0, error: null },
    vimeo: { usedGB: 0, totalGB: 0, percent: 0, connected: false, error: null },
  });
  const [loading, setLoading] = useState(true);
  const [globalError, setGlobalError] = useState(null);

  const refetch = useCallback(async (isDeepAudit = false) => {
    setLoading(true);
    if (isDeepAudit) setIsAuditing(true);
    setGlobalError(null);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        setGlobalError("Admin session required for storage metrics.");
        setLoading(false);
        setIsAuditing(false);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      const publitioPath = isDeepAudit
        ? "/api/getPublitioUsage?clean=true"
        : "/api/getPublitioUsage";

      const [publitioRes, vimeoRes] = await Promise.all([
        fetch(apiUrl(publitioPath), { headers })
          .then((r) => r.json())
          .catch(() => ({ success: false, error: "Publitio network error" })),
        getVimeoUsageSafe(headers),
      ]);

      setData({
        publitio: {
          ...publitioRes,
          error: publitioRes.success ? null : publitioRes.error,
        },
        vimeo: { ...vimeoRes, error: vimeoRes.success ? null : vimeoRes.error },
      });
    } catch {
      setGlobalError("Storage synchronization failed.");
    } finally {
      setLoading(false);
      setIsAuditing(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return {
    ...data,
    loading,
    isAuditing,
    error: globalError,
    refetch,
  };
}

async function getVimeoUsageSafe(headers) {
  try {
    const res = await fetch(apiUrl("/api/getVimeoUsage"), { headers });
    const data = await res.json();
    return data.success ? data : { ...data, success: false, connected: false };
  } catch {
    return { success: false, connected: false, error: "Vimeo Network Error" };
  }
}
