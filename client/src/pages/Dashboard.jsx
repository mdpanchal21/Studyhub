import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { roomAPI } from '../services/api'
import { on as onSocketEvent } from '../services/socket'
import Skeleton from 'react-loading-skeleton'
import { useAuth } from '../context/AuthContext'
import RoomCard from '../components/rooms/RoomCard'
import CreateRoomModal from '../components/rooms/CreateRoomModal'
import toast from 'react-hot-toast'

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

export default function Dashboard() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [historyRooms, setHistoryRooms] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [leaveTarget, setLeaveTarget] = useState(null)
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [search, setSearch] = useState('')
  const [roomPage, setRoomPage] = useState(1)
  const [roomTotalPages, setRoomTotalPages] = useState(1)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyTotalPages, setHistoryTotalPages] = useState(1)
  const searchTimeout = useRef(null)
  const navigate = useNavigate()

  const fetchRooms = async (page = 1, searchTerm = '') => {
    setLoadingRooms(true)
    try {
      const res = await roomAPI.getAll({ page, limit: 20, search: searchTerm })
      setRooms(res.data.rooms)
      setRoomPage(res.data.page)
      setRoomTotalPages(res.data.totalPages)
    } catch {
      toast.error('Failed to load rooms')
    } finally {
      setLoadingRooms(false)
    }
  }

  const fetchHistory = async (page = 1, searchTerm = '') => {
    setLoadingHistory(true)
    try {
      const res = await roomAPI.getHistory({ page, limit: 20, search: searchTerm })
      setHistoryRooms(res.data.rooms)
      setHistoryPage(res.data.page)
      setHistoryTotalPages(res.data.totalPages)
    } catch {
      toast.error('Failed to load room history')
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => { fetchRooms(1, '') }, [])
  useEffect(() => {
    const unsubs = [
      onSocketEvent('request-accepted', () => {
        fetchRooms(roomPage, search)
      }),
      onSocketEvent('request-declined', ({ roomName }) => {
        toast(`${roomName || 'Room'} request was declined`, { icon: '❌' })
      }),
      onSocketEvent('kicked', ({ roomName, roomId }) => {
        toast(`${roomName || 'Room'}: You were removed by the admin`, { icon: '🚫' })
        setRooms((prev) => prev.filter((r) => r._id !== roomId))
        fetchRooms(roomPage, search)
      }),
    ]

    return () => unsubs.forEach((fn) => fn())
  }, [roomPage, search])

  const handleJoin = async () => {
    if (!joinCode.trim()) return
    try {
      const res = await roomAPI.join(joinCode.trim())
      toast.success(res.data.message || 'Join request sent!')
      setJoinCode('')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid code')
    }
  }

  const handleLeave = (id, roomName) => {
    setLeaveTarget({ id, name: roomName })
  }

  const handleConfirmLeave = async () => {
    if (!leaveTarget) return
    try {
      await roomAPI.leave(leaveTarget.id)
      toast.success('Left room')
      fetchRooms(roomPage, search)
    } catch {
      toast.error('Failed to leave')
    } finally {
      setLeaveTarget(null)
    }
  }

  const switchTab = (history) => {
    setShowHistory(history)
    setSearch('')
    if (history) fetchHistory(1, '')
    else fetchRooms(1, '')
  }

  const renderRooms = () => {
    if (showHistory) {
      if (loadingHistory) {
        return (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-5">
                <Skeleton height={24} width="60%" className="mb-2" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                <Skeleton height={14} width="40%" className="mb-3" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                <div className="flex gap-4">
                  <Skeleton height={14} width={120} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                  <Skeleton height={14} width={120} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                  <Skeleton height={14} width={80} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                </div>
              </div>
            ))}
          </div>
        )
      }
      if (historyRooms.length === 0) {
        return (
          <div className="card">
            <div className="empty-state">
              <span className="text-5xl mb-3">🗄️</span>
              <p className="font-medium text-ink">No deactivated rooms</p>
              <p className="text-sm text-ink-muted mt-1">Rooms that are deactivated will appear here</p>
            </div>
          </div>
        )
      }
      return (
        <div className="space-y-3">
          {historyRooms.map((room) => (
            <div key={room._id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-ink">{room.name}</h3>
                  {room.topic && (
                    <span className="badge-neutral mt-1">{room.topic}</span>
                  )}
                  {room.description && (
                    <p className="text-sm text-ink-muted mt-2">{room.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-ink-faint">
                <span className="flex items-center gap-1">
                  <span>📅</span> Created {new Date(room.createdAt).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1">
                  <span>🚫</span> Deactivated {new Date(room.updatedAt).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1">
                  <span>👥</span> {room.members?.length || 0} members
                </span>
              </div>
              {room.members?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-line">
                  {room.members.map((m) => (
                    <span key={m.user?._id} className="badge-neutral">
                      {m.user?.name || 'Unknown'}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )
    }

    if (loadingRooms) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card p-5">
              <Skeleton height={24} width="70%" className="mb-2" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
              <Skeleton height={14} width={60} className="mb-2" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
              <Skeleton height={14} width="90%" className="mb-4" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
              <div className="flex items-center justify-between">
                <Skeleton height={14} width={60} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
                <Skeleton height={14} width={60} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
              </div>
            </div>
          ))}
        </div>
      )
    }
    if (rooms.length === 0) {
      return (
        <div className="card p-10">
          <div className="empty-state">
            <span className="text-5xl mb-4">📚</span>
            <h2 className="text-lg font-bold text-ink">No study rooms yet</h2>
            <p className="text-sm text-ink-muted mt-1 mb-5 max-w-sm">
              Create a room for your study group or join one with an invite code to get started.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(true)} className="btn-primary">
                + Create Room
              </button>
              <button
                onClick={() => document.getElementById('joinCodeInput')?.focus()}
                className="btn-secondary"
              >
                Join with code
              </button>
            </div>
          </div>
        </div>
      )
    }
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rooms.map((room) => (
            <RoomCard
              key={room._id}
              room={room}
              onClick={() => navigate(`/room/${room._id}`)}
              onLeave={() => handleLeave(room._id, room.name)}
            />
          ))}
        </div>
        {roomTotalPages > 1 && (
          <div className="flex justify-center gap-2 pt-6">
            <button
              onClick={() => fetchRooms(roomPage - 1, search)}
              disabled={roomPage <= 1}
              className="btn-secondary btn-sm"
            >
              Previous
            </button>
            <span className="px-3 py-1.5 text-sm text-ink-faint">
              Page {roomPage} of {roomTotalPages}
            </span>
            <button
              onClick={() => fetchRooms(roomPage + 1, search)}
              disabled={roomPage >= roomTotalPages}
              className="btn-secondary btn-sm"
            >
              Next
            </button>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      {/* Hero */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-8">
        <div>
          <p className="section-label">{getTodayLabel()}</p>
          <h1 className="mt-2 text-3xl font-bold text-ink">
            {getGreeting()}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {showHistory
              ? 'Rooms you or your admins have deactivated'
              : `You have ${rooms.length} active study ${rooms.length === 1 ? 'room' : 'rooms'} right now.`}
          </p>
        </div>

        {!showHistory && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Invite code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                className="input sm:w-44"
              />
              <button onClick={handleJoin} className="btn-secondary whitespace-nowrap">
                Join
              </button>
            </div>
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Create Room
            </button>
          </div>
        )}
      </div>

      {/* Toolbar: search + tabs */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
        <div className="relative flex-1">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            id="joinCodeInput"
            placeholder={showHistory ? 'Search history...' : 'Search rooms by name or topic...'}
            value={search}
            onChange={(e) => {
              const val = e.target.value
              setSearch(val)
              if (searchTimeout.current) clearTimeout(searchTimeout.current)
              searchTimeout.current = setTimeout(() => {
                if (showHistory) fetchHistory(1, val)
                else fetchRooms(1, val)
              }, 300)
            }}
            className="input pl-10"
          />
        </div>

        <div className="flex bg-white/5 border border-line rounded-xl p-1 shrink-0">
          <button
            onClick={() => switchTab(false)}
            className={`px-3.5 py-1.5 text-sm rounded-lg transition ${
              !showHistory
                ? 'bg-accent text-bg font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => switchTab(true)}
            className={`px-3.5 py-1.5 text-sm rounded-lg transition ${
              showHistory
                ? 'bg-accent text-bg font-semibold'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            History
          </button>
        </div>
      </div>

      {renderRooms()}

      {showModal && (
        <CreateRoomModal
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); fetchRooms(1, search) }}
        />
      )}

      {leaveTarget && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-sm">
            <h3 className="text-lg font-bold text-ink mb-2">Leave Room?</h3>
            <p className="text-sm text-ink-muted mb-6">
              Are you sure you want to leave <span className="font-medium text-ink">{leaveTarget.name}</span>?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setLeaveTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLeave}
                className="btn-danger"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
