import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export default function DarkModeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className="p-2.5 rounded-xl text-text-light dark:text-slate-300
        hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-mid
        transition-all duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-mid"
    >
      {isDark ? (
        <Sun className="w-5 h-5" strokeWidth={1.8} />
      ) : (
        <Moon className="w-5 h-5" strokeWidth={1.8} />
      )}
    </button>
  );
}
