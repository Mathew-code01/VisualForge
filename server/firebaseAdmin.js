// server/firebaseAdmin.js
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";

// Load the server's own .env before initializing Firebase Admin.
// ESM evaluates imported modules before server/index.js executes dotenv.config(),
// so loading dotenv only in index.js is too late for this module.
const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(serverDirectory, ".env") });

/**
 * VisualForge Metadata Sync Engine
 * High-End Agency Infrastructure (Style: ideasdesignpro.com)
 */

const getCredentials = () => {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } =
    process.env;

  if (!FIREBASE_PROJECT_ID || !FIREBASE_PRIVATE_KEY) return null;

  // Remove wrapping quotes and convert escaped newlines into real newlines.
  const cleanKey = FIREBASE_PRIVATE_KEY.replace(/^['"]|['"]$/g, "").replace(
    /\\n/g,
    "\n"
  );

  return {
    projectId: FIREBASE_PROJECT_ID,
    clientEmail: FIREBASE_CLIENT_EMAIL,
    privateKey: cleanKey,
  };
};

const initializeSync = () => {
  if (admin.apps.length > 0) return admin.app();

  const credentials = getCredentials();

  if (!credentials) {
    console.error("\n--- [DEPLOYMENT ERROR] ---");
    console.error("Status: Missing Firebase Admin environment variables.");
    console.error("Action: Verify server/.env locally or Render environment settings.");
    return null;
  }

  try {
    const app = admin.initializeApp({
      credential: admin.credential.cert(credentials),
    });

    console.log("\n--- [INFRASTRUCTURE READY] ---");
    console.log(`Firebase Admin SDK active for project ${credentials.projectId}`);
    return app;
  } catch (error) {
    console.error("\n--- [STORAGE SYNC FAILED] ---");
    console.error(`Reason: ${error.message}`);
    return null;
  }
};

const app = initializeSync();

// Export db safely; handlers return a clear service error if initialization failed.
export const db = app ? admin.firestore() : null;
export default admin;
