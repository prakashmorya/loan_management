import { Moon, Sun } from 'lucide-react'
import useThemeStore from '../../store/themeStore'

export default function ThemeToggle({ variant = 'default', compact = false }) {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const isDark = theme === 'dark'
  const label = isDark ? 'Dark mode' : 'Light mode'
  const nextLabel = isDark ? 'light' : 'dark'

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${nextLabel} mode`}
        aria-pressed={isDark}
        title={`Switch to ${nextLabel} mode`}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-400 transition-colors hover:bg-gray-700/30 hover:text-white ${
          compact ? 'justify-center' : ''
        }`}
      >
        {isDark ? (
          <Moon className="h-5 w-5 flex-shrink-0 text-indigo-300" />
        ) : (
          <Sun className="h-5 w-5 flex-shrink-0 text-amber-400" />
        )}
        {!compact && <span className="flex-1 text-left">{label}</span>}
        {!compact && (
          <span
            className={`relative flex h-5 w-9 items-center rounded-full transition-colors ${
              isDark ? 'bg-indigo-500' : 'bg-gray-600'
            }`}
          >
            <span
              className={`absolute h-3.5 w-3.5 rounded-full bg-[#ffffff] shadow transition-transform ${
                isDark ? 'translate-x-[18px]' : 'translate-x-1'
              }`}
            />
          </span>
        )}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextLabel} mode`}
      aria-pressed={isDark}
      title={`Switch to ${nextLabel} mode`}
      className={`inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white/90 py-1.5 pl-1.5 text-xs font-semibold text-gray-600 shadow-sm backdrop-blur transition-all hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:border-orange-500/50 dark:hover:text-orange-300 ${
        compact ? '' : 'pr-3'
      }`}
    >
      <span
        className={`relative flex h-6 w-11 items-center rounded-full transition-colors ${
          isDark ? 'bg-orange-500' : 'bg-slate-200'
        }`}
      >
        <span
          className={`absolute flex h-5 w-5 items-center justify-center rounded-full bg-[#ffffff] text-orange-500 shadow transition-transform ${
            isDark ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        >
          {isDark ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
        </span>
      </span>
      {!compact && <span className="hidden sm:inline">{label}</span>}
    </button>
  )
}
