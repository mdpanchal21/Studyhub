import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { authAPI, sessionAPI } from '../services/api'
import Pagination from '../components/common/Pagination'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [sessions, setSessions] = useState([])
  const [sessionPagination, setSessionPagination] = useState({ page: 1, pages: 1, total: 0 })

  const [showEdit, setShowEdit] = useState(false)
  const [name, setName] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const editAvatarInputRef = useRef(null)

  const [showPassword, setShowPassword] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  const fetchSessions = useCallback(async (page = 1) => {
    try {
      const res = await sessionAPI.getAll({ page, limit: 10 })
      setSessions(res.data.sessions)
      setSessionPagination(res.data.pagination)
    } catch {}
  }, [])

  useEffect(() => {
    fetchSessions(1)
  }, [fetchSessions])

  const totalMinutes = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0)

  const openEditModal = () => {
    setName(user?.name || '')
    setAvatarFile(null)
    setAvatarPreview(null)
    setShowEdit(true)
  }

  const closeEditModal = () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setShowEdit(false)
    setAvatarFile(null)
    setAvatarPreview(null)
  }

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please select an image file')
    if (file.size > 5 * 1024 * 1024) return toast.error('Image must be under 5MB')
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!name.trim()) return toast.error('Name cannot be empty')
    setSavingProfile(true)
    try {
      let updatedUser = user
      if (avatarFile) {
        const formData = new FormData()
        formData.append('avatar', avatarFile)
        const res = await authAPI.uploadAvatar(formData)
        updatedUser = res.data.user
      }
      if (name.trim() !== user?.name) {
        const res = await authAPI.updateMe({ name: name.trim() })
        updatedUser = res.data.user
      }
      updateUser(updatedUser)
      toast.success('Profile updated')
      closeEditModal()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!currentPassword || !newPassword) return toast.error('Please fill all fields')
    if (newPassword.length < 6) return toast.error('New password must be at least 6 characters')
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match')
    setSavingPassword(true)
    try {
      await authAPI.changePassword({ currentPassword, newPassword })
      toast.success('Password changed successfully')
      setShowPassword(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password')
    } finally {
      setSavingPassword(false)
    }
  }

  const stats = [
    { label: 'Study Sessions', value: sessionPagination.total, icon: '📚' },
    { label: 'Total Minutes', value: totalMinutes, icon: '⏱️' },
    { label: 'Day Streak', value: user?.studyStreak || 0, icon: '🔥' },
  ]

  return (
    <div className="max-w-3xl mx-auto">
      <p className="section-label">Account</p>
      <h1 className="mt-1.5 text-3xl font-bold text-ink mb-6">Profile</h1>

      <div className="card card-body mb-6">
        <div className="flex items-center gap-4">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user?.name}
              className="w-16 h-16 rounded-full object-cover border border-line"
            />
          ) : (
            <div className="w-16 h-16 bg-accent-soft rounded-full flex items-center justify-center text-2xl font-bold text-accent">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-ink truncate">{user?.name}</h2>
            <p className="text-sm text-ink-muted truncate">{user?.email}</p>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <button
              onClick={openEditModal}
              className="btn-primary btn-sm"
            >
              Edit Profile
            </button>
            <button
              onClick={() => setShowPassword(true)}
              className="btn-secondary btn-sm"
            >
              Change Password
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6">
          {stats.map((s) => (
            <div key={s.label} className="bg-white/5 border border-line rounded-xl p-3 text-center">
              <p className="text-xs">{s.icon}</p>
              <p className="text-2xl font-bold text-accent mt-1">{s.value}</p>
              <p className="text-xs text-ink-muted mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="card card-body">
          <h3 className="font-bold text-ink mb-4">Recent Study Sessions</h3>
          <div className="space-y-3">
            {sessions.map((s) => (
              <div key={s._id} className="flex justify-between items-center border-b border-line pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-ink">{s.room?.name || 'Unknown Room'}</p>
                  <p className="text-xs text-ink-faint mt-0.5">
                    {new Date(s.startTime).toLocaleDateString()}
                  </p>
                  {s.sessionGroup && (
                    <div className="flex items-center gap-1 mt-1 flex-wrap">
                      <span className="text-[10px] text-success font-medium">Group:</span>
                      {s.sessionGroup.members?.slice(0, 3).map((m) => (
                        <span key={m.user?._id} className="text-[10px] bg-success-soft text-success px-1.5 py-0.5 rounded">
                          {m.user?.name}
                        </span>
                      ))}
                      {s.sessionGroup.members?.length > 3 && (
                        <span className="text-[10px] text-ink-faint">
                          +{s.sessionGroup.members.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <span className="text-sm text-accent font-medium">
                  {s.durationMinutes || 0} min
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Pagination
              page={sessionPagination.page}
              totalPages={sessionPagination.pages}
              onPageChange={(p) => fetchSessions(p)}
            />
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-md">
            <h3 className="text-lg font-bold text-ink mb-4">Edit Profile</h3>
            <form onSubmit={handleSaveProfile}>
              <div className="flex flex-col items-center mb-4">
                {avatarPreview || user?.avatar ? (
                  <img
                    src={avatarPreview || user?.avatar}
                    alt="Avatar"
                    className="w-20 h-20 rounded-full object-cover mb-2 border border-line"
                  />
                ) : (
                  <div className="w-20 h-20 bg-accent-soft rounded-full flex items-center justify-center text-3xl font-bold text-accent mb-2">
                    {user?.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => editAvatarInputRef.current?.click()}
                  className="text-xs text-accent hover:text-accent-hover"
                >
                  Change photo
                </button>
                <input
                  ref={editAvatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-ink-muted mb-1">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-primary"
                >
                  {savingProfile ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPassword && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-md">
            <h3 className="text-lg font-bold text-ink mb-4">Change Password</h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-ink-muted mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-muted mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-muted mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowPassword(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="btn-primary"
                >
                  {savingPassword ? 'Changing...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
