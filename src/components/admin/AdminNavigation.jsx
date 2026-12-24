import { Link, NavLink } from "react-router-dom";
import {
  Clapperboard,
  Database,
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
          <span className="admin-nav__brand-label mono">Studio Admin</span>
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
            to="/admin-media"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <Clapperboard size={17} aria-hidden="true" />
            <span>Website Videos</span>
          </NavLink>

          <NavLink
            to="/admin-upload"
            end
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <UploadCloud size={17} aria-hidden="true" />
            <span>Upload Videos</span>
          </NavLink>

          <NavLink
            to="/admin-videos"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <Video size={17} aria-hidden="true" />
            <span>Manage Videos</span>
          </NavLink>

          <NavLink
            to="/admin-publitio-imports"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <Database size={17} aria-hidden="true" />
            <span>Publitio Imports</span>
          </NavLink>

          <NavLink
            to="/admin-content"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <FileText size={17} aria-hidden="true" />
            <span>Edit Website Copy</span>
          </NavLink>

          <NavLink
            to="/admin-enquiries"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? "is-active" : ""}`
            }
          >
            <Inbox size={17} aria-hidden="true" />
            <span>View Enquiries</span>
          </NavLink>

          <Link to="/work" className="admin-nav__link">
            <ExternalLink size={17} aria-hidden="true" />
            <span>View Live Site</span>
          </Link>
        </nav>

        <div className="admin-nav__footer">
          <span className="admin-nav__status mono">
            <span className="admin-nav__status-dot" aria-hidden="true" />
            Signed in as Admin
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
