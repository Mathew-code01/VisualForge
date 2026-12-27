import { Component } from "react";
import { RefreshCw } from "lucide-react";

export default class RouteErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("[app] Route failed to render:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="route-error" role="alert">
        <span className="route-loading__eyebrow mono">Big Day / Studio</span>
        <h1>This page could not be loaded.</h1>
        <p>Try again. Your project details and saved work have not been changed.</p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => window.location.reload()}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Reload page
        </button>
      </main>
    );
  }
}
