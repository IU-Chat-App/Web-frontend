import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { initials, timeAgo } from '../utils/format';
import { useDebounce } from '../hooks/useDebounce';
import { SkeletonRows } from './LoadingSkeleton';
import type { AppUser } from '../types';

interface Props {
  users: AppUser[];
  loading?: boolean;
}

const PAGE_SIZE = 5;
type SortKey = 'latest' | 'name';

export default function RecentUsersTable({ users, loading }: Props) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('latest');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 200);

  const filtered = useMemo(() => {
    let list = [...users];
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.phone?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q),
      );
    }
    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [users, debouncedSearch, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const statusBadge = (status: AppUser['status']) => {
    const styles = {
      active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30',
      blocked: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30',
      pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
    };
    return (
      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${styles[status] ?? styles.active}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="rounded-card bg-white dark:bg-slate-900 border border-border-light dark:border-slate-800 shadow-card overflow-hidden animate-fade-in-up">
      <div className="px-5 py-4 border-b border-border-light dark:border-slate-800">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display font-bold text-lg text-text-dark dark:text-white">Recent Users</h3>
            <p className="text-xs text-text-light dark:text-slate-400 mt-0.5">Latest registrations</p>
          </div>
          <Link
            to="/admin/users"
            className="text-xs font-semibold text-brand-mid hover:text-brand-start transition-colors"
          >
            View all →
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-light" strokeWidth={2} />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search users…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border-light dark:border-slate-700
                bg-slate-50 dark:bg-slate-800/50 text-sm text-text-dark dark:text-white
                focus:outline-none focus:ring-2 focus:ring-brand-mid/30 focus:border-brand-mid
                placeholder:text-text-light"
            />
          </div>
          <button
            type="button"
            onClick={() => setSort((s) => (s === 'latest' ? 'name' : 'latest'))}
            className="p-2 rounded-xl border border-border-light dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title={sort === 'latest' ? 'Sort by name' : 'Sort by latest'}
          >
            <ArrowUpDown className="w-4 h-4 text-text-light" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div className="p-3">
        {loading ? (
          <SkeletonRows count={5} />
        ) : paged.length === 0 ? (
          <p className="px-2 py-10 text-center text-sm text-text-light dark:text-slate-400">
            {debouncedSearch ? 'No users match your search.' : 'No users yet.'}
          </p>
        ) : (
          <ul className="divide-y divide-border-light dark:divide-slate-800">
            {paged.map((u) => (
              <li
                key={u.id}
                className="px-3 py-3 flex items-center gap-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-brand text-white flex items-center justify-center text-xs font-bold">
                    {initials(u.name)}
                  </div>
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                      u.isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-text-dark dark:text-white truncate">{u.name}</p>
                    {statusBadge(u.status)}
                  </div>
                  <p className="text-xs text-text-light dark:text-slate-400 truncate">{u.phone}</p>
                </div>
                <span className="text-xs text-text-light dark:text-slate-500 whitespace-nowrap">
                  {timeAgo(u.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!loading && filtered.length > PAGE_SIZE && (
        <div className="px-5 py-3 border-t border-border-light dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-text-light dark:text-slate-400">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-1.5 rounded-lg border border-border-light dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-border-light dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
