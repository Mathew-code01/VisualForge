import { Component } from "react";
import { RefreshCw } from "lucide-react";

/**
 * Isolates rendering or media errors to a single section so header, footer,
 * and unrelated homepage sections remain intact.
 */
export default class SectionErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error(`[section:${this.props.name || "unknown"}] Render error:`, error, info);
  }

  handleRetry() {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    if (this.props.fallback) {
      return typeof this.props.fallback === "function"
        ? this.props.fallback({ retry: this.handleRetry })
        : this.props.fallback;
    }

    return (
      <div className="st-section-fallback" role="status">
        <p className="st-section-fallback__label mono">
          {this.props.label || "Section temporarily unavailable"}
        </p>
        <p className="st-section-fallback__copy">
          {this.props.message || "This media view could not be displayed right now."}
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={this.handleRetry}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }
}
