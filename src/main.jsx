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
      <Suspense fallback={<div className="route-loading" role="status">Loading page…</div>}>
        <RouterProvider router={router} />
      </Suspense>
    </AuthProvider>
  </StrictMode>
);
