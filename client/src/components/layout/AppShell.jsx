import { useState, useEffect, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { roomAPI, notificationAPI } from '../../services/api'
import { on as onSocketEvent } from '../../services/socket'

const NAV_LINKS = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: 'M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10',
  },
  {
    to: '/rooms',
    label: 'Study rooms',
    icon: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  },
  {
    to: '/flashcards',
    label: 'Study Lab',
    icon: 'M3 6h18M3 12h18M3 18h18',
  },
  {
    to: '/roadmap',
    label: 'Roadmap',
    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  },
]

const TITLES = {
  '/dashboard': 'Dashboard',
  '/rooms': 'Study rooms',
  '/flashcards': 'Study Lab',
  '/roadmap': 'Roadmap',
  '/profile': 'Profile',
}

function getPageTitle(pathname) {
  if (pathname.startsWith('/room/')) return 'Study Room'
  if (pathname.startsWith('/join/')) return 'Join Room'
  return TITLES[pathname] || 'StudyHub'
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth()
  const { isDark, toggle } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [recentRooms, setRecentRooms] = useState([])
  const [notifications, setNotifications] = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [notifPage, setNotifPage] = useState(1)
  const [notifHasMore, setNotifHasMore] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const fetchPinnedRooms = useCallback(() => {
    roomAPI
      .getAll({ page: 1, limit: 5, pinned: true })
      .then((res) => setRecentRooms(res.data.rooms || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchPinnedRooms()
    const handleUpdate = () => fetchPinnedRooms()
    window.addEventListener('pinned-rooms-updated', handleUpdate)
    return () => window.removeEventListener('pinned-rooms-updated', handleUpdate)
  }, [fetchPinnedRooms])

  const fetchNotifications = useCallback(async (page = 1) => {
    try {
      const res = await notificationAPI.get({ page, limit: 10 })
      if (page === 1) {
        setNotifications(res.data.notifications)
      } else {
        setNotifications((prev) => [...prev, ...res.data.notifications])
      }
      setNotifHasMore(res.data.pagination.page < res.data.pagination.pages)
      setNotifPage(res.data.pagination.page)
    } catch {}
  }, [])

  useEffect(() => {
    if (!user) return
    fetchNotifications(1)
    const unsub = onSocketEvent('new-notification', (notification) => {
      setNotifications((prev) => [notification, ...prev].slice(0, 30))
    })
    return unsub
  }, [user, fetchNotifications])

  useEffect(() => {
    setMobileOpen(false)
    setShowDropdown(false)
    fetchPinnedRooms()
  }, [location.pathname, fetchPinnedRooms])

  const handleMarkRead = async (id) => {
    try {
      await notificationAPI.markRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      )
    } catch {}
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch {}
  }

  const isActive = (to) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

  const sidebar = (
    <div className="flex h-full w-64 flex-col bg-surface border-r border-line">
      <div className="flex h-14 items-center px-5 border-b border-line">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/favicon.svg"
            alt="StudyHub"
            className="h-8 w-8 rounded-sm"
          />
          <div className="leading-tight">
            <span className="font-display block text-sm font-bold text-ink">StudyHub</span>
            <span className="tab-label block text-ink-faint">Archive</span>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        <nav className="space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition ${
                isActive(link.to)
                  ? 'bg-accent text-bg'
                  : 'text-ink-muted hover:bg-ink/5 hover:text-ink'
              }`}
            >
              <svg className="w-4.5 h-4.5 shrink-0" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={link.icon} />
              </svg>
              {link.label}
            </Link>
          ))}
        </nav>

        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Pinned
            </p>
            <Link to="/rooms" className="text-xs font-medium text-accent hover:text-accent-hover transition">
              See all
            </Link>
          </div>
          {recentRooms.length === 0 ? (
            <p className="px-3 text-sm text-ink-faint">No pinned classes yet</p>
          ) : (
            <div className="space-y-1">
              {recentRooms.map((room) => (
                <Link
                  key={room._id}
                  to={`/room/${room._id}`}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-sm text-sm text-ink-muted hover:bg-ink/5 hover:text-ink transition"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                  <span className="truncate">{room.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl p-2">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user?.name}
              className="w-9 h-9 rounded-full object-cover border border-line"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink truncate">{user?.name}</p>
            <p className="text-xs text-ink-faint truncate">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg text-ink-faint hover:text-danger hover:bg-danger-soft transition"
            title="Logout"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 z-30">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden animate-fade-in">
            {sidebar}
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 -right-12 p-2 rounded-sm text-ink-muted hover:bg-ink/10"
              aria-label="Close menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </>
      )}

      <div className="lg:pl-64 min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 h-14 border-b border-line bg-bg/80 backdrop-blur-xl flex items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 -ml-2 rounded-sm text-ink-muted hover:bg-ink/5"
            aria-label="Open menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <h1 className="font-display text-base font-semibold text-ink">{getPageTitle(location.pathname)}</h1>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={toggle}
              className="rounded-full p-2 transition hover:bg-ink/5"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? (
                <svg className="w-5 h-5 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <circle cx="12" cy="12" r="5" />
                  <path strokeLinecap="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                </svg>
              )}
            </button>
            <div className="relative">
              <button
                onClick={() => setShowDropdown((v) => !v)}
                className="relative rounded-full p-2 transition hover:bg-ink/5"
                aria-label="Notifications"
              >
                <svg className="w-5 h-5 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
                  <div className="absolute right-0 mt-2 w-80 z-50 card overflow-hidden animate-scale-in">
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <span className="text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-accent hover:text-accent-hover"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-line">
                      {notifications.length === 0 ? (
                        <p className="py-8 text-center text-sm text-ink-muted">
                          No notifications yet
                        </p>
                      ) : (
                        <>
                          {notifications.map((n) => (
                            <div
                              key={n._id}
                              onClick={() => handleMarkRead(n._id)}
                              className={`cursor-pointer px-4 py-3 transition hover:bg-ink/5 ${
                                !n.isRead ? 'bg-accent-soft' : ''
                              }`}
                            >
                              {n.link ? (
                                <Link
                                  to={n.link}
                                  onClick={() => setShowDropdown(false)}
                                  className="block"
                                >
                                  <NotificationItem n={n} />
                                </Link>
                              ) : (
                                <NotificationItem n={n} />
                              )}
                            </div>
                          ))}
                          {notifHasMore && (
                            <button
                              onClick={() => fetchNotifications(notifPage + 1)}
                              className="w-full py-2.5 text-xs text-accent hover:text-accent-hover hover:bg-ink/5 transition"
                            >
                              Load more
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 pl-1 pr-1 py-1 rounded-full transition hover:bg-ink/5"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user?.name}
                  className="w-8 h-8 rounded-full object-cover border border-line"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">{children}</main>
      </div>
    </div>
  )
}

function NotificationItem({ n }) {
  const iconMap = {
    join_request: '🚪',
    doubt_resolved: '✅',
    room_invite: '📩',
    streak: '🔥',
    info: 'ℹ️',
  }
  return (
    <div className="flex gap-2 items-start">
      <span className="text-base mt-0.5">{iconMap[n.type] || 'ℹ️'}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-ink leading-snug">{n.message}</p>
        <p className="mt-0.5 text-[11px] text-ink-faint">
          {new Date(n.createdAt).toLocaleString()}
        </p>
      </div>
      {!n.isRead && (
        <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-accent shadow-glow" />
      )}
    </div>
  )
}
