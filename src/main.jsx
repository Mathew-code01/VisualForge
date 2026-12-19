// src/main.jsx
// src/main.jsx
import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/globals.css";
import "./styles/theme.css";
import "./styles/layout.css";

import { createBrowserRouter, RouterProvider } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

const Home = lazy(() => import("./pages/Home"));
const Services = lazy(() => import("./pages/Services"));
const Work = lazy(() => import("./pages/Work"));
const Insights = lazy(() => import("./pages/Insights"));
const WorkDetail = lazy(() => import("./pages/WorkDetail"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AdminUpload = lazy(() => import("./pages/AdminUpload"));
const AdminVideos = lazy(() => import("./pages/AdminVideos"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));

import MainLayout from "./layouts/MainLayout";
import ProtectedRouteWrapper from "./components/ProtectedRouteWrapper"; // âœ… import wrapper

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,

    children: [
      { index: true, element: <Home /> },
      { path: "services", element: <Services/>},
      { path: "work", element: <Work /> },
      { path: "insights", element: <Insights />},
      { path: "work/:id", element: <WorkDetail /> },
      { path: "about", element: <About /> },
      { path: "contact", element: <Contact /> },
      { path: "admin-login", element: <AdminLogin /> },
      {
        path: "admin-upload",
        element: (
          <ProtectedRouteWrapper>
            <AdminUpload />
          </ProtectedRouteWrapper>
        ),
      },
      {
  path: "admin-videos",
  element: (
    <ProtectedRouteWrapper>
      <AdminVideos />
    </ProtectedRouteWrapper>
  ),
},
    ],
  },
  { path: "*", element: <NotFound /> },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <Suspense fallback={<div className="route-loading" role="status">Loading page...</div>}>
        <RouterProvider router={router} />
      </Suspense>
    </AuthProvider>
  </StrictMode>
);
