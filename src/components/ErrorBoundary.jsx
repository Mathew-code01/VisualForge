import { Component } from "react";
import { Link } from "react-router-dom";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled UI error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          data-theme="dark"
          style={{
            minHeight: "65svh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
            gap: "16px",
            padding: "120px clamp(1.25rem, 5.5vw, 5.5rem) 80px",
            background: "var(--ink-canvas, #111210)",
            color: "var(--paper-text, #f4f2ed)",
          }}
          role="alert"
        >
          <p className="eyebrow">Page view unavailable</p>
          <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
            This section could not be displayed.
          </h1>
          <p style={{ maxWidth: "46ch", color: "var(--paper-text-muted, #b5b4ac)" }}>
            An unexpected page error interrupted this view. Media failures should
            fall back locally; reload or return to the archive if the issue persists.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
            <Link
              to="/"
              className="btn btn-secondary"
              onClick={() => this.setState({ hasError: false })}
            >
              Return Home
            </Link>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
