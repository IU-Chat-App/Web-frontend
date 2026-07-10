import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  title?: string;
}

interface State {
  error: Error | null;
}

/**
 * Catches render errors in the admin shell so a single bad widget does not
 * leave the user staring at a blank screen.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    const { children, title = 'Admin console error' } = this.props;

    if (!error) return children;

    return (
      <div className="min-h-[50vh] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 shadow-soft-lg p-6 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-4">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <h2 className="font-display text-lg font-semibold text-text-dark dark:text-white">{title}</h2>
          <p className="text-sm text-text-light dark:text-slate-400 mt-2">
            Something went wrong while rendering this page. Your session is still active — try
            reloading or go back to the dashboard.
          </p>
          {import.meta.env.DEV && (
            <pre className="mt-4 text-left text-xs p-3 rounded-lg bg-slate-100 dark:bg-slate-950 text-rose-700 dark:text-rose-300 overflow-x-auto">
              {error.message}
            </pre>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-4 py-2 rounded-lg bg-primary-blue text-white text-sm font-semibold hover:bg-dark-blue transition"
            >
              Try again
            </button>
            <a
              href="/admin/dashboard"
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-text-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Back to dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }
}
