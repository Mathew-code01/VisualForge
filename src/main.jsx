import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/globals.css";
import "./styles/theme.css";
import "./styles/layout.css";
import "./styles/cinematic-refinement.css";

import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRouteWrapper from "./components/ProtectedRouteWrapper";
import RouteErrorBoundary from "./components/RouteErrorBoundary.jsx";
import "./styles/route-loading.css";

if (
  import.meta.env.DEV &&
  import.meta.env.VITE_SHOW_BUILD_BADGE === "true" &&
  typeof document !== "undefined"
) {
  const badge = document.createElement("div");
  badge.id = "vf-build-badge";
  badge.textContent = `VisualForge · ${__VF_BRANCH__} @ ${__VF_BUILD__}`;
  badge.setAttribute("aria-hidden", "true");
  badge.style.cssText =
    "position:fixed;left:8px;bottom:8px;z-index:2147483647;font:11px/1.2 ui-monospace,Menlo,Consolas,monospace;padding:4px 8px;background:rgba(0,0,0,.82);color:#93c5fd;border:1px solid rgba(147,197,253,.35);border-radius:4px;pointer-events:none";
  document.body.appendChild(badge);
  console.info(`[VisualForge] ${__VF_BRANCH__} @ ${__VF_BUILD__}`);
}

const Home = lazy(() => import("./pages/Home"));
const Services = lazy(() => import("./pages/Services"));
const Work = lazy(() => import("./pages/Work"));
const Insights = lazy(() => import("./pages/Insights"));
const WorkDetail = lazy(() => import("./pages/WorkDetail"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminMedia = lazy(() => import("./pages/AdminMedia"));
const AdminUpload = lazy(() => import("./pages/AdminUpload"));
const AdminVideos = lazy(() => import("./pages/AdminVideos"));
const AdminPublitioImports = lazy(() => import("./pages/AdminPublitioImports"));
const AdminContent = lazy(() => import("./pages/AdminContent"));
const AdminEnquiries = lazy(() => import("./pages/AdminEnquiries"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "services", element: <Services /> },
      { path: "work", element: <Work /> },
      { path: "insights", element: <Insights /> },
      { path: "work/:id", element: <WorkDetail /> },
      { path: "about", element: <About /> },
      { path: "contact", element: <Contact /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  { path: "/admin-login", element: <AdminLogin /> },
  {
    path: "/admin",
    element: (
      <ProtectedRouteWrapper>
        <AdminDashboard />
      </ProtectedRouteWrapper>
    ),
  },
  {
    path: "/admin-media",
    element: (
      <ProtectedRouteWrapper>
        <AdminMedia />
      </ProtectedRouteWrapper>
    ),
  },
  {
    path: "/admin-upload",
    element: (
      <ProtectedRouteWrapper>
        <AdminUpload />
      </ProtectedRouteWrapper>
    ),
  },
  {
    path: "/admin-videos",
    element: (
      <ProtectedRouteWrapper>
        <AdminVideos />
      </ProtectedRouteWrapper>
    ),
  },
  {
    path: "/admin-publitio-imports",
    element: (
      <ProtectedRouteWrapper>
        <AdminPublitioImports />
      </ProtectedRouteWrapper>
    ),
  },
  {
    path: "/admin-content",
    element: (
      <ProtectedRouteWrapper>
        <AdminContent />
      </ProtectedRouteWrapper>
    ),
  },
  {
    path: "/admin-enquiries",
    element: (
      <ProtectedRouteWrapper>
        <AdminEnquiries />
      </ProtectedRouteWrapper>
    ),
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <RouteErrorBoundary>
        <Suspense
          fallback={
            <main className="route-loading" role="status" aria-busy="true">
              <div className="route-loading__shell">
                <span className="route-loading__eyebrow mono">Big Day / Moving image studio</span>
                <div className="route-loading__stage" aria-hidden="true" />
                <div className="route-loading__copy" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="route-loading__label">Preparing the page</span>
              </div>
            </main>
          }
        >
          <RouterProvider router={router} />
        </Suspense>
      </RouteErrorBoundary>
    </AuthProvider>
  </StrictMode>
);
