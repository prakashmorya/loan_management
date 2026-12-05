import axios from 'axios'

const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        const refresh = localStorage.getItem('refresh_token')
        if (refresh) {
          const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh })
          localStorage.setItem('access_token', data.access)
          originalRequest.headers.Authorization = `Bearer ${data.access}`
          return api(originalRequest)
        }
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  login: (data) => api.post('/auth/login/', data),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  profile: () => api.get('/auth/profile/'),
  updateProfile: (data) => api.patch('/auth/profile/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
}

export const userAPI = {
  list: (params) => api.get('/auth/users/', { params }),
  create: (data) => api.post('/auth/users/', data),
  update: (id, data) => api.put(`/auth/users/${id}/`, data),
  delete: (id) => api.delete(`/auth/users/${id}/`),
  resetPassword: (data) => api.post('/auth/reset-password/', data),
}

export const institutionAPI = {
  list: (params) => api.get('/institutions/', { params }),
  create: (data) => api.post('/institutions/', data),
  update: (id, data) => api.put(`/institutions/${id}/`, data),
  delete: (id) => api.delete(`/institutions/${id}/`),
}

export const customerAPI = {
  list: (params) => api.get('/loans/customers/', { params }),
  create: (data) => api.post('/loans/customers/', data),
  update: (id, data) => api.put(`/loans/customers/${id}/`, data),
  delete: (id) => api.delete(`/loans/customers/${id}/`),
}

export const loanAPI = {
  list: (params) => api.get('/loans/', { params }),
  create: (data) => api.post('/loans/', data),
  detail: (id) => api.get(`/loans/${id}/`),
  update: (id, data) => api.put(`/loans/${id}/`, data),
  delete: (id) => api.delete(`/loans/${id}/`),
  updateStatus: (id, data) => api.patch(`/loans/${id}/status/`, data),
  sendStatusEmail: (id, data) => api.post(`/loans/${id}/send-status-email/`, data),
  notes: (loanId) => api.get(`/loans/${loanId}/notes/`),
  addNote: (loanId, data) => api.post(`/loans/${loanId}/notes/`, data),
  dashboardStats: () => api.get('/loans/dashboard/stats/'),
}

export const leadAPI = {
  list: (params) => api.get('/leads/', { params }),
  create: (data) => api.post('/leads/', data),
  detail: (id) => api.get(`/leads/${id}/`),
  update: (id, data) => api.patch(`/leads/${id}/`, data),
  delete: (id) => api.delete(`/leads/${id}/`),
  assign: (id, data) => api.post(`/leads/${id}/assign/`, data),
  stats: () => api.get('/leads/stats/'),
}

export const documentAPI = {
  list: (params) => api.get('/documents/', { params }),
  upload: (formData) => api.post('/documents/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id) => api.delete(`/documents/${id}/`),
}

export const reportAPI = {
  activityLogs: (params) => api.get('/shared/activity-logs/', { params }),
  exportExcel: (type, params = {}) => api.get('/shared/export/excel/', {
    params: { type, ...params },
    responseType: 'blob',
  }),
  exportPDF: (type, params = {}) => api.get('/shared/export/pdf/', {
    params: { type, ...params },
    responseType: 'blob',
  }),
}

export default api
