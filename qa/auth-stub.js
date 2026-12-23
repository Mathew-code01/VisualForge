// QA-only replacement for "firebase/auth". Signed in as an admin only when the
// test sets globalThis.__QA_ADMIN__ = true; otherwise nobody is signed in.
const user = () => ({
  uid: "qa-admin",
  email: "qa-admin@example.invalid",
  getIdToken: async () => "qa-token",
  getIdTokenResult: async () => ({ claims: { admin: true } }),
});
const auth = {
  get currentUser() { return globalThis.__QA_ADMIN__ ? (auth.__u ||= user()) : null; },
};
export const getAuth = () => auth;
export const onAuthStateChanged = (_auth, cb) => {
  setTimeout(() => cb(auth.currentUser), 30);
  return () => {};
};
export const signOut = async () => {};
export const signInWithEmailAndPassword = async () => { throw Object.assign(new Error("QA stub"), { code: "auth/invalid-credential" }); };
export const sendPasswordResetEmail = async () => {};
