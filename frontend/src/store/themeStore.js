import { create } from 'zustand'

const GUEST_KEY = 'crm-theme:guest'

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

function storageKey(user) {
  return user?.id ? `crm-theme:${user.id}` : GUEST_KEY
}

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false
}

function readTheme(user) {
  const stored = localStorage.getItem(storageKey(user))
  if (stored === 'dark' || stored === 'light') return stored

  // Fall back to the choice made on the login screen (guest preference).
  if (user?.id) {
    const guest = localStorage.getItem(GUEST_KEY)
    if (guest === 'dark' || guest === 'light') return guest
  }

  return systemPrefersDark() ? 'dark' : 'light'
}

function applyTheme(theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

const initialTheme = readTheme(currentUser())
applyTheme(initialTheme)

const useThemeStore = create((set, get) => ({
  theme: initialTheme,
  isDark: initialTheme === 'dark',

  setTheme: (theme) => {
    localStorage.setItem(storageKey(currentUser()), theme)
    applyTheme(theme)
    set({ theme, isDark: theme === 'dark' })
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark'
    get().setTheme(next)
  },

  // Reload the saved preference for whoever is currently signed in.
  syncUser: () => {
    const theme = readTheme(currentUser())
    applyTheme(theme)
    set({ theme, isDark: theme === 'dark' })
  },
}))

export default useThemeStore
