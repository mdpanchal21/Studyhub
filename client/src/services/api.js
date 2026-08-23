import axios from 'axios'

const API_BASE_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api')

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthRoute = err.config?.url?.startsWith('/auth/')
    if (err.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('token')
      window.location.href = '/auth'
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  resendVerification: (email) => api.post('/auth/resend-verification', { email }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, newPassword }),
  getMe: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  uploadAvatar: (formData) => api.post('/auth/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  changePassword: (data) => api.post('/auth/change-password', data),
}

export const roomAPI = {
  create: (data) => api.post('/rooms', data),
  getAll: (params) => api.get('/rooms', { params }),
  getOne: (id) => api.get(`/rooms/${id}`),
  preview: (id) => api.get(`/rooms/${id}/preview`),
  getByCode: (inviteCode) => api.get(`/rooms/by-code/${inviteCode}`),
  getHistory: (params) => api.get('/rooms/history', { params }),
  join: (inviteCode) => api.post('/rooms/join', { inviteCode }),
  requestJoin: (id) => api.post(`/rooms/${id}/request-join`),
  pin: (id) => api.post(`/rooms/${id}/pin`),
  unpin: (id) => api.post(`/rooms/${id}/unpin`),
  leave: (id) => api.post(`/rooms/${id}/leave`),
  delete: (id) => api.delete(`/rooms/${id}`),
  deactivate: (id) => api.post(`/rooms/${id}/deactivate`),
  getPendingRequests: (id) => api.get(`/rooms/${id}/requests`),
  acceptRequest: (id, userId) => api.post(`/rooms/${id}/requests/${userId}/accept`),
  declineRequest: (id, userId) => api.post(`/rooms/${id}/requests/${userId}/decline`),
  kickMember: (id, userId) => api.post(`/rooms/${id}/members/${userId}/kick`),
}

export const messageAPI = {
  get: (roomId, params) => api.get(`/messages/${roomId}`, { params }),
  send: (roomId, data) => api.post(`/messages/${roomId}`, data),
  delete: (roomId, id) => api.delete(`/messages/${roomId}/${id}`),
}

export const doubtAPI = {
  get: (roomId, params) => api.get(`/doubts/${roomId}`, { params }),
  create: (roomId, data) => api.post(`/doubts/${roomId}`, data),
  resolve: (id) => api.patch(`/doubts/${id}/resolve`),
  retry: (id) => api.post(`/doubts/${id}/retry`),
}

export const flashcardAPI = {
  get: (roomId, params) => api.get(`/flashcards/${roomId}`, { params }),
  create: (roomId, data) => api.post(`/flashcards/${roomId}`, data),
  generate: (roomId, topic) => api.post(`/flashcards/${roomId}/generate`, { topic }),
  delete: (id) => api.delete(`/flashcards/${id}`),
}

export const sessionAPI = {
  start: (roomId) => api.post(`/sessions/${roomId}/start`),
  end: (id) => api.patch(`/sessions/${id}/end`),
  getAll: (params) => api.get('/sessions', { params }),
}

export const notificationAPI = {
  get: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
}

export const aiAPI = {
  ask: (question) => api.post('/ai/ask', { question }),
  explainDoubt: (id) => api.post(`/ai/explain/${id}`),
  quiz: (topic, count = 5, roomId, topics) => api.post('/ai/quiz', { topic, count, roomId, topics }),
}

export const quizAPI = {
  save: (data) => api.post('/quizzes', data),
  list: (params) => api.get('/quizzes', { params }),
  getOne: (id) => api.get(`/quizzes/${id}`),
}

export const dashboardAPI = {
  get: () => api.get('/dashboard'),
}

export const activityAPI = {
  get: (params) => api.get('/activity', { params }),
}

export const roadmapAPI = {
  list: (params) => api.get('/roadmaps', { params }),
  getLatest: () => api.get('/roadmaps/latest'),
  getOne: (id) => api.get(`/roadmaps/${id}`),
  create: (data) => api.post('/roadmaps', data),
}

export const fileAPI = {
  upload: (roomId, formData) => api.post(`/files/${roomId}/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  list: (roomId, params) => api.get(`/files/${roomId}`, { params }),
  delete: (id) => api.delete(`/files/${id}`),
  download: async (id, fileName, fileUrl) => {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE_URL}/files/download?url=${encodeURIComponent(fileUrl || '')}&fileName=${encodeURIComponent(fileName || 'download')}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('Download failed')
    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(blobUrl)
  },
}

export const roomSessionAPI = {
  getActive: (roomId) => api.get(`/rooms/${roomId}/active-session`),
  start: (roomId, topic) => api.post(`/rooms/${roomId}/sessions/start`, { topic }),
  join: (roomId) => api.post(`/rooms/${roomId}/sessions/join`),
  leave: (roomId) => api.post(`/rooms/${roomId}/sessions/leave`),
  end: (roomId) => api.post(`/rooms/${roomId}/sessions/end`),
}

export default api
