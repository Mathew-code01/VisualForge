import { defineConfig, mergeConfig } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";
import base from "../vite.config.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// QA harness: fixtures instead of Firestore, fake (non-secret) Firebase env.
export default mergeConfig(
  base,
  defineConfig({
    root: path.resolve(here, ".."),
    publicDir: path.resolve(here, "public"),
    resolve: { alias: { "firebase/firestore": path.resolve(here, "firestore-stub.js"), "firebase/auth": path.resolve(here, "auth-stub.js") } },
    define: {
      "import.meta.env.VITE_FIREBASE_API_KEY": JSON.stringify("qa-placeholder-key"),
      "import.meta.env.VITE_FIREBASE_AUTH_DOMAIN": JSON.stringify("qa.invalid"),
      "import.meta.env.VITE_FIREBASE_PROJECT_ID": JSON.stringify("qa-project"),
      "import.meta.env.VITE_FIREBASE_STORAGE_BUCKET": JSON.stringify("qa.invalid"),
      "import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID": JSON.stringify("0"),
      "import.meta.env.VITE_FIREBASE_APP_ID": JSON.stringify("qa"),
    },
    server: { proxy: {} },
  })
);
