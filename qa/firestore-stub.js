// QA-only replacement for "firebase/firestore" (aliased in vite.qa.config.js).
import { FIXTURE_VIDEOS, HIDDEN_VIDEO } from "./fixtures-entry.js";

const scenario = () => globalThis.__QA_SCENARIO__ || "full";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const added = [];
const all = () => (scenario() === "empty" ? [] : [...added, ...FIXTURE_VIDEOS, ...(HIDDEN_VIDEO ? [HIDDEN_VIDEO] : [])]);
const snap = (v) => ({ id: v.id, data: () => Object.fromEntries(Object.entries(v).filter(([k]) => k !== "id")), exists: () => true });

export const initializeFirestore = () => ({ __stub: true });
export const getFirestore = initializeFirestore;
export const collection = (_db, name) => ({ __col: name });
export const query = (c) => c;
export const orderBy = () => ({});
export const where = () => ({});
export const limit = () => ({});
export const doc = (_db, col, id) => ({ __doc: true, col, id });
export const serverTimestamp = () => ({ seconds: Date.now() / 1000 });
export const addDoc = async (_col, data) => {
  // Records writes so QA can assert exactly what the admin would save, and shows the new film publicly in-session.
  const id = `qa-new-${added.length + 1}`;
  const doc = { ...data, id, createdAt: { seconds: Date.now() / 1000 } };
  added.unshift(doc);
  (globalThis.__QA_WRITES__ = globalThis.__QA_WRITES__ || []).push(doc);
  return { id };
};
export const setDoc = async () => {};
export const updateDoc = async () => {};
export const deleteDoc = async () => {};
export const onSnapshot = () => () => {};
export const writeBatch = () => ({ set() {}, update() {}, delete() {}, commit: async () => {} });
export const Timestamp = { now: () => ({ seconds: Date.now() / 1000 }) };

export async function getDocs() {
  if (scenario() === "slow") await wait(4000);
  if (scenario() === "error") throw Object.assign(new Error("QA: firestore unavailable"), { code: "unavailable" });
  await wait(120);
  return { docs: all().map(snap) };
}
export async function getDoc(ref) {
  if (scenario() === "error") throw Object.assign(new Error("QA: firestore unavailable"), { code: "unavailable" });
  await wait(80);
  const v = all().find((x) => x.id === ref.id);
  return v ? snap(v) : { id: ref.id, exists: () => false, data: () => undefined };
}
