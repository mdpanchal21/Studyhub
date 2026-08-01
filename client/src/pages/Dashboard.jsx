import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { roomAPI, sessionAPI, quizAPI, notificationAPI } from '../services/api'
import Skeleton from 'react-loading-skeleton'
import { useAuth } from '../context/AuthContext'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function getTodayLabel() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

function Stat({ label, value, icon }) {
  return (
    <div className="card-edge rounded-sm border border-line bg-bg p-4">
      <div className="flex items-center justify-between">
        <span className="tab-label text-ink-muted">{label}</span>
        {icon}
      </div>
      <p className="mt-3 font-display text-3xl font-bold text-ink">{value}</p>
    </div>
  )
}

function Panel({ title, className = '', children }) {
  return (
    <section className={`card-edge rounded-sm border border-line bg-bg ${className}`}>
      {title && (
        <div className="border-b border-line px-4 py-3">
          <h2 className="tab-label text-ink-muted">{title}</h2>
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState([])
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [sessionsCount, setSessionsCount] = useState(0)
  const [quizCount, setQuizCount] = useState(0)
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    roomAPI.getAll({ page: 1, limit: 6, mine: true })
      .then((res) => setRooms(res.data.rooms || []))
      .catch(() => {})
      .finally(() => setLoadingRooms(false))
    sessionAPI.getAll({ page: 1, limit: 1 })
      .then((res) => setSessionsCount(res.data.pagination?.total ?? res.data.sessions?.length ?? 0))
      .catch(() => {})
    quizAPI.list({ page: 1, limit: 1 })
      .then((res) => setQuizCount(res.data.pagination?.total ?? 0))
      .catch(() => {})
    notificationAPI.get({ page: 1, limit: 10 })
      .then((res) => setNotifications(res.data.notifications || []))
      .catch(() => {})
  }, [])

  const unread = notifications.filter((n) => !n.isRead).length

  const icons = {
    rooms: (
      <svg className="h-4 w-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    sessions: (
      <svg className="h-4 w-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    quizzes: (
      <svg className="h-4 w-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
    alerts: (
      <svg className="h-4 w-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <p className="section-label">
          {getGreeting()}, {user?.name?.split(' ')[0]} — {getTodayLabel()}
        </p>
        <Link to="/rooms" className="btn-primary">
          Go to rooms
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Study rooms" value={rooms.length} icon={icons.rooms} />
        <Stat label="Sessions" value={sessionsCount} icon={icons.sessions} />
        <Stat label="Quizzes taken" value={quizCount} icon={icons.quizzes} />
        <Stat label="Unread alerts" value={unread} icon={icons.alerts} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Your rooms" className="lg:col-span-2">
          {loadingRooms ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border-b border-line pb-3 last:border-0 last:pb-0">
                  <Skeleton height={18} width="60%" className="mb-1" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                  <Skeleton height={12} width="40%" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                </div>
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="ruled-paper rounded-sm border border-dashed border-line px-4 py-10 text-center">
              <p className="text-sm text-ink-muted">
                No rooms yet — create one or join with an invite code.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {rooms.map((room) => (
                <li key={room._id}>
                  <Link
                    to={`/room/${room._id}`}
                    className="group flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{room.name}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {room.subject ?? room.description ?? 'Study room'} · {room.memberCount ?? 0} members
                      </p>
                    </div>
                    <svg
                      className="h-4 w-4 shrink-0 text-ink-faint transition-colors group-hover:text-accent"
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Notifications">
          {notifications.length === 0 ? (
            <div className="ruled-paper rounded-sm border border-dashed border-line px-4 py-10 text-center">
              <p className="text-sm text-ink-muted">Nothing new.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {notifications.slice(0, 8).map((n) => (
                <li key={n._id} className="border-l-2 border-accent pl-3">
                  <p className="text-sm leading-snug text-ink">{n.message ?? n.title}</p>
                  <p className="tab-label mt-0.5 text-ink-muted">{n.type ?? 'update'}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
