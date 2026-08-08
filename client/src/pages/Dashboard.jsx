import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { dashboardAPI, activityAPI } from '../services/api'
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

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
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

function Panel({ title, className = '', bodyClassName = 'p-4', children }) {
  return (
    <section className={`card-edge rounded-sm border border-line bg-bg flex flex-col ${className}`}>
      {title && (
        <div className="border-b border-line px-4 py-3">
          <h2 className="tab-label text-ink-muted">{title}</h2>
        </div>
      )}
      <div className={`${bodyClassName} flex-1`}>{children}</div>
    </section>
  )
}

const ACTIVITY_ICONS = {
  session_completed: 'M13 10V3L4 14h7v7l9-11h-7z',
  quiz_completed: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  doubt_asked: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  doubt_resolved: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  flashcards_created: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
  roadmap_generated: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
}

const ACTIVITY_TEXT = {
  session_completed: (a) => `Finished a ${a.meta?.durationMinutes || 0}-min study session in ${a.roomName || 'a room'}`,
  quiz_completed: (a) => `Scored ${a.meta?.score ?? 0}/${a.meta?.total ?? 0} on ${a.meta?.topic || 'a quiz'}`,
  doubt_asked: (a) => `Asked a doubt in ${a.roomName || 'a room'}`,
  doubt_resolved: (a) => `Your doubt in ${a.roomName || 'a room'} was resolved`,
  flashcards_created: (a) => `Created ${a.meta?.count ?? 0} flashcards${a.meta?.topic ? ` on ${a.meta.topic}` : ''}`,
  roadmap_generated: (a) => `Generated ${a.meta?.title || 'a study roadmap'}`,
}

const ACTIVITY_FILTERS = [
  { label: 'All', type: '' },
  { label: 'Study', type: 'session_completed' },
  { label: 'Quizzes', type: 'quiz_completed' },
  { label: 'Doubts', type: 'doubt_asked,doubt_resolved' },
  { label: 'Flashcards', type: 'flashcards_created' },
  { label: 'Roadmaps', type: 'roadmap_generated' },
]

const ROOM_EVENT_TYPES = ['session_completed', 'quiz_completed', 'doubt_asked', 'doubt_resolved', 'flashcards_created']

const EMPTY_FILTER_MESSAGES = {
  '': 'No study activity yet — start a session, take a quiz, or ask a doubt.',
  session_completed: 'No study sessions yet. Join a room and start your first session.',
  quiz_completed: 'No quizzes taken yet. Take your first quiz in one of your rooms.',
  'doubt_asked,doubt_resolved': 'No doubts yet. Ask a doubt in one of your study rooms.',
  flashcards_created: 'No flashcards yet. Generate your first set in the Study Lab.',
  roadmap_generated: 'No roadmaps yet. Generate your first study roadmap.',
}

const EMPTY_NEEDS_ROOM_MESSAGES = {
  '': "No study activity yet — you're not in a study room. Join or create one to get started.",
  session_completed: "You're not in a study room yet. Join or create a room, then start your first session.",
  quiz_completed: "You're not in a study room yet. Join or create a room, then take your first quiz.",
  'doubt_asked,doubt_resolved': "You're not in a study room yet. Join or create a room, then ask a doubt.",
}

const EMPTY_FILTER_ACTIONS = {
  '': { label: 'Browse rooms', to: '/rooms' },
  session_completed: { label: 'Start a session', to: '/rooms' },
  quiz_completed: { label: 'Take a quiz', to: '/rooms' },
  'doubt_asked,doubt_resolved': { label: 'Ask a doubt', to: '/rooms' },
  flashcards_created: { label: 'Go to Study Lab', to: '/flashcards' },
  roadmap_generated: { label: 'Create a roadmap', to: '/roadmap' },
}

const EMPTY_FILTER_ICONS = {
  '': 'M13 10V3L4 14h7v7l9-11h-7z',
  session_completed: 'M13 10V3L4 14h7v7l9-11h-7z',
  quiz_completed: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
  'doubt_asked,doubt_resolved': 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  flashcards_created: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
  roadmap_generated: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
}

function ActivityRow({ activity, isMember }) {
  const iconPath = ACTIVITY_ICONS[activity.type]
  const text = ACTIVITY_TEXT[activity.type]?.(activity) || 'Something happened'
  const roomId = activity.room
  const canLinkRoom = isMember && roomId

  const rowContent = (
    <div className="min-w-0 flex items-center gap-3">
      <svg className="h-4 w-4 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={iconPath} />
      </svg>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{text}</p>
        <p className="truncate text-xs text-ink-muted">{timeAgo(activity.createdAt)}</p>
      </div>
    </div>
  )

  let href = null
  if (activity.type === 'roadmap_generated') href = '/roadmap'
  else if (canLinkRoom) href = `/room/${roomId}`

  if (!href) return <div className="flex items-center justify-between gap-3 py-3">{rowContent}</div>

  return (
    <Link to={href} className="group flex items-center justify-between gap-3 py-3">
      {rowContent}
      <svg
        className="h-4 w-4 shrink-0 text-ink-faint transition-colors group-hover:text-accent"
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M7 7h10v10" />
      </svg>
    </Link>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [roomsCount, setRoomsCount] = useState(0)
  const [sessionsCount, setSessionsCount] = useState(0)
  const [quizCount, setQuizCount] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [memberRoomIds, setMemberRoomIds] = useState([])
  const [activities, setActivities] = useState([])
  const [loadingActivity, setLoadingActivity] = useState(true)
  const [activityFilter, setActivityFilter] = useState('')

  useEffect(() => {
    dashboardAPI.get()
      .then((res) => {
        const d = res.data
        setRoomsCount(d.roomsCount ?? 0)
        setSessionsCount(d.sessionsCount ?? 0)
        setQuizCount(d.quizCount ?? 0)
        setNotifications(d.notifications || [])
        setMemberRoomIds(d.memberRoomIds || [])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    setLoadingActivity(true)
    activityAPI.get({ page: 1, limit: 6, type: activityFilter || undefined })
      .then((res) => setActivities(res.data.activities || []))
      .catch(() => setActivities([]))
      .finally(() => setLoadingActivity(false))
  }, [activityFilter])

  const unread = notifications.filter((n) => !n.isRead).length

  const emptyMessage =
    roomsCount === 0 && EMPTY_NEEDS_ROOM_MESSAGES[activityFilter]
      ? EMPTY_NEEDS_ROOM_MESSAGES[activityFilter]
      : EMPTY_FILTER_MESSAGES[activityFilter]

  const grouped = (() => {
    const buckets = { Today: [], Yesterday: [], Earlier: [] }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today.getTime() - 86400000)
    activities.forEach((a) => {
      const dayStart = new Date(a.createdAt)
      dayStart.setHours(0, 0, 0, 0)
      const t = dayStart.getTime()
      if (t === today.getTime()) buckets.Today.push(a)
      else if (t === yesterday.getTime()) buckets.Yesterday.push(a)
      else buckets.Earlier.push(a)
    })
    return [
      ['Today', buckets.Today],
      ['Yesterday', buckets.Yesterday],
      ['Earlier', buckets.Earlier],
    ].filter(([, items]) => items.length > 0)
  })()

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
        <Stat label="Study rooms" value={roomsCount} icon={icons.rooms} />
        <Stat label="Sessions" value={sessionsCount} icon={icons.sessions} />
        <Stat label="Quizzes taken" value={quizCount} icon={icons.quizzes} />
        <Stat label="Unread alerts" value={unread} icon={icons.alerts} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Recent activity" className="lg:col-span-2" bodyClassName="p-4 flex flex-col">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {ACTIVITY_FILTERS.map((f) => (
              <button
                key={f.label}
                onClick={() => setActivityFilter(f.type)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  activityFilter === f.type
                    ? 'bg-accent text-bg'
                    : 'border border-line text-ink-muted hover:bg-surface-soft'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-col min-h-[460px]">
            {loadingActivity ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="border-b border-line pb-3 last:border-0 last:pb-0">
                    <Skeleton height={18} width="60%" className="mb-1" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                    <Skeleton height={12} width="40%" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                  </div>
                ))}
              </div>
            ) : activities.length === 0 ? (
              <div className="rounded-sm border border-dashed border-line px-4 py-10 text-center flex flex-1 flex-col items-center justify-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/10">
                <svg className="h-7 w-7 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={EMPTY_FILTER_ICONS[activityFilter]} />
                </svg>
              </div>
              <p className="text-sm text-ink-muted">{emptyMessage}</p>
              <Link to={EMPTY_FILTER_ACTIONS[activityFilter].to} className="btn-primary btn-sm mt-5">
                {EMPTY_FILTER_ACTIONS[activityFilter].label}
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {grouped.map(([label, items]) => (
                <div key={label}>
                  <p className="tab-label mb-1 text-ink-muted">{label}</p>
                  <ul className="divide-y divide-line">
                    {items.map((activity) => (
                      <li key={activity._id}>
                        <ActivityRow
                          activity={activity}
                          isMember={ROOM_EVENT_TYPES.includes(activity.type) && !!activity.room && memberRoomIds.includes(activity.room.toString())}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          </div>
        </Panel>

        <Panel title="Notifications" bodyClassName="p-4 flex flex-col">
          {notifications.length === 0 ? (
            <div className="ruled-paper rounded-sm border border-dashed border-line px-4 py-10 text-center flex flex-1 flex-col items-center justify-center min-h-[460px]">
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
