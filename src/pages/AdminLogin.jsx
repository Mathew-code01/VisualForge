import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase/config";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Film,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
} from "lucide-react";

import Seo from "../components/Seo";
import logoWhite from "../assets/BIG DAY LOGO-02.png";
import "../styles/pages/adminlogin.css";

const DISCIPLINES = [
  { icon: Film, label: "Commercial editing" },
  { icon: Smartphone, label: "Short-form content" },
  { icon: Layers, label: "Motion & titles" },
  { icon: Sliders, label: "Colour & finishing" },
];

const MAX_ATTEMPTS = 5;
const LOCK_REDIRECT_SECONDS = 6;

export default function AdminLogin() {
  const navigate = useNavigate();

  const [view, setView] = useState("gate");
  const [mounted, setMounted] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const [attempts, setAttempts] = useState(0);
  const [countdown, setCountdown] = useState(LOCK_REDIRECT_SECONDS);

  const remainingAttempts = Math.max(MAX_ATTEMPTS - attempts, 0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (view !== "locked") return;

    if (countdown === 0) {
      navigate("/");
      return;
    }

    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [view, countdown, navigate]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setStatus("verifying");

    try {
      const sanitizedEmail = email.trim().toLowerCase();
      const credential = await signInWithEmailAndPassword(
        auth,
        sanitizedEmail,
        password
      );
      const tokenResult = await credential.user.getIdTokenResult(true);

      if (!tokenResult.claims.admin) {
        setError("This account does not have admin access.");
        await auth.signOut();
        setStatus("idle");
        return;
      }

      setStatus("granted");
      setTimeout(() => {
        navigate("/admin");
      }, 600);
    } catch (err) {
      console.error(err);

      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      if (nextAttempts >= MAX_ATTEMPTS) {
        setView("locked");
      } else {
        setError("We could not verify those credentials.");
      }

      setStatus("idle");
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError("Enter your email address first.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setError("");
      setStatus("reset-sent");
    } catch (err) {
      console.error(err);
      setError("We could not send a reset link to that address.");
    }
  };

  return (
    <div
      className={`admin-auth theme-dark ${mounted ? "is-mounted" : ""}`}
      data-theme="dark"
    >
      <Seo title="Admin Sign In — Big Day" noIndex />

      <div className="admin-auth__grid">
        <aside className="admin-brand" aria-hidden="true">
          <div className="admin-brand__content">
            <div className="admin-brand__top">
              <img src={logoWhite} alt="Big Day" className="admin-brand__logo" />
              <span className="admin-brand__system mono">Archive Operations</span>
            </div>

            <div className="admin-brand__statement">
              <h1>
                Manage published films &amp; <em>archive visibility.</em>
              </h1>
              <p>
                Internal workspace for uploading masters, organising categories,
                and controlling public archive placement.
              </p>
            </div>

            <div className="admin-brand__disciplines">
              {DISCIPLINES.map((item) => {
                const Icon = item.icon;
                return (
                  <span className="admin-brand__discipline" key={item.label}>
                    <Icon size={14} strokeWidth={1.8} />
                    {item.label}
                  </span>
                );
              })}
            </div>

            <div className="admin-brand__meta">
              <div className="admin-brand__meta-row">
                <span>Workspace</span>
                <strong>Big Day Media Archive</strong>
              </div>
              <div className="admin-brand__meta-row">
                <span>Protection</span>
                <strong className="admin-brand__status">
                  <span className="admin-brand__status-dot" />
                  Firebase Admin Claims
                </strong>
              </div>
            </div>
          </div>
        </aside>

        <section className="admin-panel">
          <div className="admin-panel__inner">
            {view === "gate" && (
              <div className="admin-card admin-card--gate">
                <span className="eyebrow admin-card__eyebrow">
                  Restricted Access
                </span>

                <h2 className="admin-card__title">
                  Authorized team members only.
                </h2>

                <p className="admin-card__text">
                  Sign in with an authorized Big Day administrator account to
                  manage videos, storage, and public visibility.
                </p>

                <button
                  type="button"
                  className="btn btn-primary btn-lg admin-card__cta"
                  onClick={() => setView("form")}
                >
                  Continue to Sign In
                  <ArrowRight size={16} strokeWidth={2} />
                </button>

                <Link to="/" className="admin-card__back-link">
                  <ArrowLeft size={14} strokeWidth={1.8} />
                  Back to Public Site
                </Link>
              </div>
            )}

            {view === "form" && (
              <div className="admin-card admin-card--form">
                <button
                  type="button"
                  className="admin-card__nav-back"
                  onClick={() => {
                    setView("gate");
                    setError("");
                  }}
                >
                  <ArrowLeft size={15} strokeWidth={1.8} />
                  Back
                </button>

                <div className="admin-card__status-badge">
                  <ShieldCheck size={13} strokeWidth={1.8} />
                  Authentication Required
                </div>

                <h2 className="admin-card__title admin-card__title--form">
                  Secure sign in.
                </h2>

                {error && (
                  <div className="admin-alert" role="alert">
                    {error}
                  </div>
                )}

                {status === "reset-sent" && (
                  <div className="admin-alert admin-alert--success" role="status">
                    Recovery link sent — check your inbox.
                  </div>
                )}

                <form className="admin-form" onSubmit={handleLogin} noValidate>
                  <div className="admin-field">
                    <label htmlFor="admin-email">Email Address</label>
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      placeholder="admin@bigdayma.com"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>

                  <div className="admin-field">
                    <div className="admin-field__label-row">
                      <label htmlFor="admin-password">Password</label>
                      <button
                        type="button"
                        className="admin-field__forgot"
                        onClick={handleForgotPassword}
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="admin-field__password">
                      <input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />

                      <button
                        type="button"
                        className="admin-field__toggle"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff size={17} strokeWidth={1.8} />
                        ) : (
                          <Eye size={17} strokeWidth={1.8} />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={`btn btn-primary btn-lg admin-form__submit ${
                      status === "verifying" ? "is-loading" : ""
                    } ${status === "granted" ? "is-granted" : ""}`}
                    disabled={status === "verifying" || status === "granted"}
                  >
                    {status === "verifying" && "Verifying Identity…"}
                    {status === "granted" && "Access Granted"}
                    {(status === "idle" || status === "reset-sent") && "Sign In"}
                  </button>

                  <div className="admin-form__footer mono">
                    <Lock size={12} strokeWidth={1.8} />
                    Secure session · {remainingAttempts} attempt
                    {remainingAttempts === 1 ? "" : "s"} remaining
                  </div>
                </form>
              </div>
            )}

            {view === "locked" && (
              <div className="admin-card admin-card--locked">
                <span className="admin-card__lock-icon">
                  <ShieldAlert size={28} strokeWidth={1.6} />
                </span>

                <h2 className="admin-card__title">Access temporarily locked.</h2>

                <p className="admin-card__text">
                  Too many failed attempts. For security, this session has been
                  suspended.
                </p>

                <div className="admin-card__countdown">
                  <span className="mono">
                    {String(countdown).padStart(2, "0")}
                  </span>
                  <span>Redirecting to the public site…</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
