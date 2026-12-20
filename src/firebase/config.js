// src/firebase/config.js
// src/firebase/config.js
// src/firebase/config.js
// src/firebase/config.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth"; // <--- ADD THIS
import { initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

// Auth can fail to initialise (e.g. a missing/invalid API key). That must not
// blank the whole public site: public pages never need auth. Consumers treat
// `auth === null` as "nobody is signed in", which is fail-closed for admin.
let authInstance = null;
try {
  authInstance = getAuth(app);
} catch (error) {
  console.error("[firebase] Auth unavailable:", error?.code || error?.message);
}
export const auth = authInstance;

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  useFetchStreams: false,
});

let storageInstance = null;
try {
  storageInstance = getStorage(app);
} catch (error) {
  console.error("[firebase] Storage unavailable:", error?.code || error?.message);
}
export const storage = storageInstance;