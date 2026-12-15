import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled React render error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-lg rounded-lg border border-status-error-border bg-status-error-bg p-6 text-status-error-text shadow-sm"
        >
          <h1 className="text-lg font-semibold text-status-error-text">Something went wrong</h1>
          <p className="mt-2 text-sm text-status-error-text">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 min-h-[var(--control-height-md)] rounded-md bg-status-error-solid px-4 py-2 text-sm font-medium text-ink-inverse hover:bg-status-error-solid-hover"
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

