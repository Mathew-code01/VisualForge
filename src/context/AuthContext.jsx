// src/context/AuthContext.jsx
// src/context/AuthContext.jsx
// src/context/AuthContext.jsx
import { createContext, useEffect, useState, useCallback } from "react";
import { auth } from "../firebase/config";
import { onAuthStateChanged, signOut } from "firebase/auth";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // --- Professional Logout Function ---
  const logout = useCallback(async () => {
    try {
      if (auth) await signOut(auth);
      window.location.href = "/admin-login"; // Hard redirect to clear any states
    } catch (error) {
      console.error("Logout Error:", error);
    }
  }, []);

  useEffect(() => {
    // Auth failed to initialise: treat as signed out (fail-closed) and stop loading.
    if (!auth) {
      setLoading(false);
      return undefined;
    }

    // Never leave the admin gate spinning forever if Firebase does not answer.
    // Loading ends with user === null / isAdmin === false, so protected routes
    // redirect to login rather than open.
    const safetyTimer = setTimeout(() => setLoading(false), 8000);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        setUser(currentUser);
        try {
          const tokenResult = await currentUser.getIdTokenResult(true);
          setIsAdmin(!!tokenResult.claims.admin);
        } catch (error) {
          console.error("Admin claim check failed:", error?.code || error?.message);
          setIsAdmin(false);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      clearTimeout(safetyTimer);
      setLoading(false);
    });

    return () => {
      clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, []);

  // --- Session Timeout Logic ---
  useEffect(() => {
    if (!isAdmin) return;

    let timeout;
    const resetTimer = () => {
      clearTimeout(timeout);
      // Auto logout after 15 minutes of inactivity
      timeout = setTimeout(() => {
        alert("Session expired due to inactivity.");
        logout();
      }, 15 * 60 * 1000);
    };

    // Events that reset the timer
    const activityEvents = ["mousemove", "keydown", "pointerdown", "touchstart", "scroll"];
    activityEvents.forEach((name) =>
      window.addEventListener(name, resetTimer, { passive: true })
    );

    resetTimer(); // Start timer on mount

    return () => {
      activityEvents.forEach((name) => window.removeEventListener(name, resetTimer));
      clearTimeout(timeout);
    };
  }, [isAdmin, logout]);

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext };