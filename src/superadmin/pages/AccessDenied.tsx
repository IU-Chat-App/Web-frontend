import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function AccessDenied() {
  const { admin } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | undefined)?.from?.pathname;

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-soft p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-300">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86a2 2 0 001.74-3L13.74 4a2 2 0 00-3.48 0L3.34 16a2 2 0 001.73 3z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-xl font-bold text-text-dark dark:text-white">
              Access denied (403)
            </h2>
            <p className="text-sm text-text-light dark:text-slate-400 mt-1">
              Your account doesn&apos;t have permission to view this module.
            </p>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-text-light dark:text-slate-400">Signed in as</dt>
                <dd className="font-semibold text-text-dark dark:text-white mt-0.5">{admin?.name ?? 'Admin'}</dd>
              </div>
              <div>
                <dt className="text-text-light dark:text-slate-400">Attempted route</dt>
                <dd className="font-mono text-xs text-text-dark dark:text-slate-200 mt-0.5 break-all">
                  {from ?? location.pathname}
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex items-center justify-end gap-2">
              <Link
                to="/admin/dashboard"
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-text-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Go to Dashboard
              </Link>
              <Link
                to="/admin/settings"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-primary-blue to-purple text-white shadow-glow hover:shadow-glow-lg"
              >
                Go to Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

