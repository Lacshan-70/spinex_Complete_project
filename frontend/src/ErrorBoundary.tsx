import { Component, ErrorInfo, ReactNode } from "react";

type Props = { children: ReactNode; fallback?: ReactNode };

type State = { hasError: boolean; message: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(err: Error): State {
    return { hasError: true, message: err.message || "Unknown error" };
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    console.error("[SPINEX]", err, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="min-h-screen flex items-center justify-center p-8">
            <div className="glass max-w-lg p-8 text-center space-y-3">
              <p className="text-xs uppercase tracking-widest text-spinex-cyan/80">SPINEX</p>
              <h1 className="font-display text-xl font-semibold">Something went wrong</h1>
              <p className="text-sm text-white/60 break-words">{this.state.message}</p>
              <button
                type="button"
                className="mt-4 rounded-xl border border-white/15 px-4 py-2 text-sm hover:border-spinex-cyan/40"
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
