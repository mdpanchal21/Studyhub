import { useEffect, useState, useCallback } from 'react'
import { roadmapAPI } from '../services/api'
import Skeleton from 'react-loading-skeleton'
import toast from 'react-hot-toast'
import Pagination from '../components/common/Pagination'

function RoadmapSkeleton() {
  return (
    <div className="card p-6 space-y-3">
      <Skeleton height={24} width="35%" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
      <Skeleton height={14} width="60%" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
      <Skeleton height={18} width="100%" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
    </div>
  )
}

function RoadmapView({ roadmap }) {
  const tasks = roadmap?.plan?.flatMap((w) => w.tasks || []) || []
  const total = roadmap?.progress?.totalTasks || tasks.length
  const completed = roadmap?.progress?.completedTasks || 0
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <div>
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <div>
          <h3 className="text-lg font-bold text-ink">{roadmap?.title || 'Study Roadmap'}</h3>
          {roadmap?.summary && <p className="text-sm text-ink-muted mt-0.5">{roadmap.summary}</p>}
        </div>
        {pct > 0 && (
          <span className="badge-success whitespace-nowrap">{pct}% done</span>
        )}
      </div>
      {pct > 0 && (
        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-5">
          <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}

      <div className="space-y-0">
        {(roadmap?.plan || []).map((week, idx) => (
          <div key={week.weekNumber} className="relative flex gap-4 pb-6 last:pb-0">
            <div className="flex flex-col items-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft border-2 border-accent/40 text-xs font-bold text-accent z-10">
                {week.weekNumber}
              </div>
              {idx < (roadmap?.plan?.length || 0) - 1 && (
                <div className="w-px flex-1 bg-line mt-1" />
              )}
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">Week {week.weekNumber}</p>
              <h4 className="font-bold text-ink mt-0.5">{week.theme}</h4>
              {week.focus && <p className="text-sm text-ink-muted mt-0.5">{week.focus}</p>}
              <ul className="mt-2 space-y-1">
                {(week.tasks || []).map((task, i) => (
                  <li key={i} className="text-sm text-ink-muted flex items-start gap-2">
                    <span className="text-accent mt-1 flex-shrink-0">&#8226;</span>
                    <span>
                      <span className="font-medium text-ink">{task.day}:</span>{' '}
                      {task.title}
                      {task.details && <span className="text-ink-faint"> &mdash; {task.details}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Roadmap() {
  const [roadmap, setRoadmap] = useState(null)
  const [roadmaps, setRoadmaps] = useState([])
  const [roadmapPagination, setRoadmapPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loadingRoadmap, setLoadingRoadmap] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [partialRoadmap, setPartialRoadmap] = useState(null)
  const [showHistory, setShowHistory] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)

  const [roadmapForm, setRoadmapForm] = useState({
    targetRole: '',
    currentLevel: 'beginner',
    hoursPerDay: '2',
    durationWeeks: '4',
    targetDate: '',
    knownTopics: '',
    weakTopics: '',
  })

  const fetchRoadmap = async () => {
    setLoadingRoadmap(true)
    try {
      const res = await roadmapAPI.getLatest()
      setRoadmap(res.data.roadmap)
    } catch {
      toast.error('Failed to load roadmap')
    } finally {
      setLoadingRoadmap(false)
    }
  }

  const fetchRoadmaps = useCallback(async (page = 1) => {
    setLoadingHistory(true)
    try {
      const res = await roadmapAPI.list({ page, limit: 5 })
      setRoadmaps(res.data.roadmaps || [])
      setRoadmapPagination(res.data.pagination)
    } catch {
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  const loadRoadmap = async (id) => {
    try {
      const res = await roadmapAPI.getOne(id)
      setRoadmap(res.data.roadmap)
      setPartialRoadmap(null)
      setShowHistory(false)
    } catch {
      toast.error('Failed to load roadmap')
    }
  }

  useEffect(() => {
    fetchRoadmap()
    fetchRoadmaps(1)
  }, [fetchRoadmaps])

  const handleCreateRoadmap = async (e) => {
    e.preventDefault()
    setGenerating(true)
    setPartialRoadmap(null)
    setRoadmap(null)

    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/roadmaps/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...roadmapForm,
          hoursPerDay: Number(roadmapForm.hoursPerDay),
          durationWeeks: Number(roadmapForm.durationWeeks),
        }),
      })

      // Validation (400), quota (429) and auth errors come back as plain JSON, not a stream.
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        toast.error(body.message || 'Failed to generate roadmap')
        setGenerating(false)
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let chunkBuf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        chunkBuf += decoder.decode(value, { stream: true })
        const lines = chunkBuf.split('\n')
        chunkBuf = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'progress') {
              setPartialRoadmap({
                title: data.title || 'Study Roadmap',
                summary: data.summary || '',
                plan: (data.plan || []).map((w) => ({
                  weekNumber: w.weekNumber,
                  theme: w.theme,
                  focus: w.focus,
                  tasks: (w.tasks || []).map((t) => ({
                    day: t.day,
                    title: t.title,
                    details: t.details,
                  })),
                })),
              })
            } else if (data.type === 'done') {
              setRoadmap(data.roadmap)
              setPartialRoadmap(null)
              setGenerating(false)
              toast.success('Roadmap generated')
              fetchRoadmaps(1)
            } else if (data.type === 'error') {
              toast.error(data.message)
              setGenerating(false)
            }
          } catch {
          }
        }
      }
    } catch (err) {
      toast.error('Failed to generate roadmap')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      <div className="mb-8">
        <p className="section-label">Personal AI Study Roadmap</p>
        <h1 className="mt-1.5 text-3xl font-bold text-ink">Build a study plan</h1>
        <p className="text-sm text-ink-muted mt-1.5 max-w-lg">
          Tell us your goal, schedule, and background. The AI creates a week-by-week roadmap.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Form */}
        <form onSubmit={handleCreateRoadmap} className="lg:sticky lg:top-20 self-start space-y-4">
          <div className="card card-body">
            <p className="section-label mb-4">Goal</p>
            <div className="space-y-3">
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Target role</span>
                <input
                  type="text"
                  placeholder="e.g. Frontend Developer"
                  value={roadmapForm.targetRole}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, targetRole: e.target.value }))}
                  className="input"
                  required
                  disabled={generating}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Current level</span>
                <select
                  value={roadmapForm.currentLevel}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, currentLevel: e.target.value }))}
                  className="input"
                  disabled={generating}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="revision">Revision</option>
                </select>
              </label>
            </div>
          </div>

          <div className="card card-body">
            <p className="section-label mb-4">Schedule</p>
            <div className="space-y-3">
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Hours / day</span>
                <input
                  type="number"
                  min="1"
                  max="16"
                  placeholder="2"
                  value={roadmapForm.hoursPerDay}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, hoursPerDay: e.target.value }))}
                  className="input"
                  required
                  disabled={generating}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Duration (weeks)</span>
                <input
                  type="number"
                  min="1"
                  max="52"
                  placeholder="4"
                  value={roadmapForm.durationWeeks}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, durationWeeks: e.target.value }))}
                  className="input"
                  required
                  disabled={generating}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Target date</span>
                <input
                  type="date"
                  value={roadmapForm.targetDate}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, targetDate: e.target.value }))}
                  className="input"
                  disabled={generating}
                />
              </label>
            </div>
          </div>

          <div className="card card-body">
            <p className="section-label mb-4">Topics</p>
            <div className="space-y-3">
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Already known</span>
                <textarea
                  rows="3"
                  placeholder="HTML, CSS, JavaScript basics"
                  value={roadmapForm.knownTopics}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, knownTopics: e.target.value }))}
                  className="input resize-none"
                  disabled={generating}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-ink-muted mb-1">Need to improve</span>
                <textarea
                  rows="3"
                  placeholder="React hooks, async/await, Node.js APIs"
                  value={roadmapForm.weakTopics}
                  onChange={(e) => setRoadmapForm((prev) => ({ ...prev, weakTopics: e.target.value }))}
                  className="input resize-none"
                  disabled={generating}
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="btn-primary w-full"
          >
            {generating ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating...
              </>
            ) : (
              'Generate roadmap'
            )}
          </button>
        </form>

        {/* Output */}
        <div className="min-w-0">
          <div className="card card-body">
            {loadingRoadmap ? (
              <RoadmapSkeleton />
            ) : generating ? (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <p className="text-sm font-medium text-ink">AI is building your roadmap...</p>
                </div>
                {partialRoadmap ? (
                  <RoadmapView roadmap={partialRoadmap} />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="surface rounded-xl p-5">
                        <Skeleton height={14} width="40%" className="mb-2" containerClassName="block" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                        <Skeleton height={20} width="70%" className="mb-3" containerClassName="block" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                        <div className="space-y-2">
                          <Skeleton height={48} containerClassName="block" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                          <Skeleton height={48} containerClassName="block" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                          <Skeleton height={48} containerClassName="block" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : roadmap ? (
              <RoadmapView roadmap={roadmap} />
            ) : (
              <div className="empty-state">
                <span className="text-5xl mb-4">🗺️</span>
                <p className="font-medium text-ink">No roadmap yet</p>
                <p className="text-sm text-ink-muted mt-1">
                  Fill the form and generate your personal learning roadmap — it will appear here.
                </p>
              </div>
            )}
          </div>

          {/* Past roadmaps */}
          {roadmapPagination.total > 0 && (
            <div className="mt-4">
              <button
                onClick={() => setShowHistory((v) => !v)}
                className="flex items-center gap-2 text-sm text-ink-muted hover:text-ink transition"
              >
                <svg
                  className={`w-4 h-4 transition-transform ${showHistory ? 'rotate-90' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
                Past roadmaps ({roadmapPagination.total - 1})
              </button>

              {showHistory && (
                <div className="mt-3 space-y-2">
                  {loadingHistory ? (
                    <p className="text-sm text-ink-faint">Loading...</p>
                  ) : (
                    <>
                      {roadmaps
                        .filter((r) => r._id !== roadmap?._id)
                        .map((r) => (
                          <button
                            key={r._id}
                            onClick={() => loadRoadmap(r._id)}
                            className="w-full text-left card card-hover p-4"
                          >
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-ink truncate">
                                  {r.title || `${r.targetRole} study roadmap`}
                                </p>
                                <p className="text-xs text-ink-faint mt-0.5">
                                  {r.targetRole} &middot; {r.durationWeeks} weeks &middot;{' '}
                                  {new Date(r.createdAt).toLocaleDateString()}
                                </p>
                              </div>
                              <span className="text-xs text-accent whitespace-nowrap">Load &rarr;</span>
                            </div>
                          </button>
                        ))}
                      <Pagination
                        page={roadmapPagination.page}
                        totalPages={roadmapPagination.pages}
                        onPageChange={(p) => fetchRoadmaps(p)}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
