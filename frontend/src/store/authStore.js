import { create } from 'zustand'
import { authAPI } from '../services/api'
import useThemeStore from './themeStore'

const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  isAuthenticated: !!localStorage.getItem('access_token'),
  loading: false,

  login: async (email, password) => {
    set({ loading: true })
    try {
      const { data } = await authAPI.login({ email, password })
      localStorage.setItem('access_token', data.access)
      localStorage.setItem('refresh_token', data.refresh)
      localStorage.setItem('user', JSON.stringify(data.user))
      set({ user: data.user, isAuthenticated: true, loading: false })
      useThemeStore.getState().syncUser()
      return data.user
    } catch (error) {
      set({ loading: false })
      throw error
    }
  },

  logout: async () => {
    const refresh = localStorage.getItem('refresh_token')
    try {
      await authAPI.logout(refresh)
    } catch {
      // ignore
    }
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
    set({ user: null, isAuthenticated: false })
    useThemeStore.getState().syncUser()
  },

  updateProfile: async (data) => {
    const res = await authAPI.updateProfile(data)
    localStorage.setItem('user', JSON.stringify(res.data))
    set({ user: res.data })
    return res.data
  },

  isAdmin: () => {
    const user = get().user
    return user && (user.role === 'admin' || user.role === 'super_admin')
  },

  isEmployee: () => {
    const user = get().user
    return user && user.role === 'employee'
  },

  isTelecaller: () => {
    const user = get().user
    return user && user.role === 'telecaller'
  },
}))

export default useAuthStore
