import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";

// Identifies exactly which code is running. Shown only by the dev-server badge.
const git = (cmd, fallback) => {
  try {
    return execSync(`git ${cmd}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || fallback;
  } catch {
    return fallback;
  }
};
const BUILD = git("rev-parse --short HEAD", "unknown");
const BRANCH = git("rev-parse --abbrev-ref HEAD", "unknown");
const DIRTY = git("status --porcelain", "") ? "+uncommitted" : "";

export default defineConfig({
  plugins: [react()],
  define: {
    __VF_BUILD__: JSON.stringify(BUILD + DIRTY),
    __VF_BRANCH__: JSON.stringify(BRANCH),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("/react/") || id.includes("/react-dom/") || id.includes("/scheduler/")) return "react-vendor";
          if (id.includes("/firebase/")) return "firebase-vendor";
          if (id.includes("/framer-motion/")) return "motion-vendor";
          if (id.includes("/lucide-react/")) return "icons-vendor";
          if (id.includes("/react-router/")) return "router-vendor";
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
