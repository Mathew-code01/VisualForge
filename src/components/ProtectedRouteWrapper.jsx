import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export default function ProtectedRouteWrapper({ children }) {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="route-loading"
        data-theme="dark"
        style={{ minHeight: "100svh" }}
        role="status"
        aria-live="polite"
      >
        Verifying admin session…
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin-login" replace />;
  }

  return children;
}
