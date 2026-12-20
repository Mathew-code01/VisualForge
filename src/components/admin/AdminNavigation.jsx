import { Link, NavLink } from "react-router-dom";
import {
  ExternalLink,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  UploadCloud,
  Video,
} from "lucide-react";
import { useAuth } from "../../context/useAuth";
import logoWhite from "../../assets/BIG DAY LOGO-02.png";

export default function AdminNavigation() {
  const { logout } = useAuth();

  return (
    <aside className="admin-nav" aria-label="Admin navigation">
      <div className="admin-nav__inner">
        <div className="admin-nav__brand">
          <img src={logoWhite} alt="Big Day" className="admin-nav__logo" />
          <span className="admin-nav__brand-label mono">Admin Workspace</span>
        </div>

        <nav className="admin-nav__links">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <LayoutDashboard size={17} aria-hidden="true" />
            <span>Overview</span>
          </NavLink>

          <NavLink
            to="/admin-upload"
            end
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <UploadCloud size={17} aria-hidden="true" />
            <span>Upload Media</span>
          </NavLink>

          <NavLink
            to="/admin-videos"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <Video size={17} aria-hidden="true" />
            <span>Video Library</span>
          </NavLink>

          <NavLink
            to="/admin-content"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <FileText size={17} aria-hidden="true" />
            <span>Site Content</span>
          </NavLink>

          <NavLink
            to="/admin-enquiries"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <Inbox size={17} aria-hidden="true" />
            <span>Enquiries</span>
          </NavLink>

          <Link to="/work" className="admin-nav__link">
            <ExternalLink size={17} aria-hidden="true" />
            <span>Public Archive</span>
          </Link>
        </nav>

        <div className="admin-nav__footer">
          <span className="admin-nav__status mono">
            <span className="admin-nav__status-dot" aria-hidden="true" />
            Authenticated session
          </span>
          <button
            type="button"
            className="admin-nav__link admin-nav__logout"
            onClick={logout}
          >
            <LogOut size={17} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
