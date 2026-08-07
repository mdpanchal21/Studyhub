import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { roomAPI } from '../services/api'
import { on as onSocketEvent } from '../services/socket'
import { useAuth } from '../context/AuthContext'
import Skeleton from 'react-loading-skeleton'
import { KeyRound, Plus } from 'lucide-react'
import RoomCard from '../components/rooms/RoomCard'
import Pagination from '../components/common/Pagination'
import CreateRoomModal from '../components/rooms/CreateRoomModal'
import toast from 'react-hot-toast'

export default function Rooms() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const VALID_TABS = ['owned', 'joined', 'find']
  const tabParam = searchParams.get('tab')
  const initialTab = VALID_TABS.includes(tabParam) ? tabParam : 'owned'
  const [activeTab, setActiveTab] = useState(initialTab) // 'owned' | 'joined' | 'find'
  const [rooms, setRooms] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [showJoinModal, setShowJoinModal] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [leaveTarget, setLeaveTarget] = useState(null)
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [search, setSearch] = useState('')
  const [roomPage, setRoomPage] = useState(1)
  const [roomTotalPages, setRoomTotalPages] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [ownedTotal, setOwnedTotal] = useState(0)
  const [joinedTotal, setJoinedTotal] = useState(0)
  const searchTimeout = useRef(null)
  const navigate = useNavigate()

  const getMine = () =>
    activeTab === 'owned' ? 'owned' : activeTab === 'joined' ? 'joined' : 'other'

  const fetchRooms = async (page = 1, searchTerm = '', mine, limit = pageSize) => {
    setLoadingRooms(true)
    try {
      const res = await roomAPI.getAll({
        page,
        limit,
        search: searchTerm || undefined,
        mine: mine || undefined,
      })
      setRooms(res.data.rooms)
      setRoomPage(res.data.page)
      setRoomTotalPages(res.data.totalPages)
      if (mine === 'owned') setOwnedTotal(res.data.total)
      if (mine === 'joined') setJoinedTotal(res.data.total)
    } catch {
      toast.error('Failed to load rooms')
    } finally {
      setLoadingRooms(false)
    }
  }

  const handlePageSizeChange = (size) => {
    setPageSize(size)
    fetchRooms(1, search, getMine(), size)
  }

  useEffect(() => {
    fetchRooms(1, '', initialTab === 'find' ? 'other' : initialTab)
    roomAPI
      .getAll({ page: 1, limit: 1, mine: 'joined' })
      .then((res) => setJoinedTotal(res.data.total))
      .catch(() => {})
  }, [])

  const switchTab = (tab) => {
    setActiveTab(tab)
    setSearchParams({ tab }, { replace: true })
    setSearch('')
    if (tab === 'owned' || tab === 'joined') {
      fetchRooms(1, '', tab)
    } else {
      fetchRooms(1, '', 'other')
    }
  }

  const handleSearchChange = (val) => {
    setSearch(val)
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    const mine = getMine()
    if (val.trim().length >= 2) {
      searchTimeout.current = setTimeout(() => {
        fetchRooms(1, val, mine)
      }, 300)
    } else {
      fetchRooms(1, '', mine)
    }
  }

  useEffect(() => {
    const unsubs = [
      onSocketEvent('request-accepted', () => {
        fetchRooms(roomPage, search, getMine())
      }),
      onSocketEvent('request-declined', ({ roomName }) => {
        toast(`${roomName || 'Room'} request was declined`, { icon: '❌' })
      }),
      onSocketEvent('kicked', ({ roomName, roomId }) => {
        toast(`${roomName || 'Room'}: You were removed by the admin`, { icon: '🚫' })
        setRooms((prev) => prev.filter((r) => r._id !== roomId))
        fetchRooms(roomPage, search, getMine())
      }),
    ]

    return () => unsubs.forEach((fn) => fn())
  }, [roomPage, search, activeTab])

  const handleJoin = async () => {
    const code = joinCode.trim().replace(/^#/, '')
    if (!code) return
    try {
      const res = await roomAPI.join(code)
      toast.success(res.data.message || 'Join request sent!')
      setJoinCode('')
      setShowJoinModal(false)
      fetchRooms(1, search, getMine())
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
      window.dispatchEvent(new Event('pinned-rooms-updated'))
      fetchRooms(roomPage, search, getMine())
    } catch {
      toast.error('Failed to leave')
    } finally {
      setLeaveTarget(null)
    }
  }

  const handlePin = async (id, pinned) => {
    try {
      if (pinned) {
        await roomAPI.unpin(id)
        toast.success('Room unpinned')
      } else {
        await roomAPI.pin(id)
        toast.success('Room pinned')
      }
      window.dispatchEvent(new Event('pinned-rooms-updated'))
      setRooms((prev) =>
        prev.map((r) => (r._id === id ? { ...r, pinned: !pinned } : r))
      )
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update pin')
    }
  }

  const renderLoading = () => (
    <div className="flex flex-wrap gap-4">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="card grow basis-full p-5 md:basis-[calc(50%-0.5rem)] xl:basis-[calc(33.333%-0.667rem)]">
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

  const renderEmptyState = (type) => {
    if (type === 'owned') {
      return (
        <div className="card p-10">
          <div className="empty-state">
            <span className="text-5xl mb-4">🏫</span>
            <h2 className="text-lg font-bold text-ink">No classes created yet</h2>
            <p className="text-sm text-ink-muted mt-1 mb-5 max-w-sm">
              Create your first study room to host chats, files, doubts, and live study sessions for your students.
            </p>
            <button onClick={() => setShowModal(true)} className="btn-primary">
              + Create Room
            </button>
          </div>
        </div>
      )
    }
    if (type === 'joined') {
      return (
        <div className="card p-10">
          <div className="empty-state">
            <span className="text-5xl mb-4">👥</span>
            <h2 className="text-lg font-bold text-ink">No joined study rooms yet</h2>
            <p className="text-sm text-ink-muted mt-1 mb-5 max-w-sm">
              You haven't joined any study groups created by others. Find a room to send a join request or enter an invite code above.
            </p>
            <button onClick={() => switchTab('find')} className="btn-secondary">
              Find rooms to join
            </button>
          </div>
        </div>
      )
    }
    if (type === 'find-prompt') {
      return (
        <div className="card p-10">
          <div className="empty-state">
            <span className="text-5xl mb-4">🔎</span>
            <h2 className="text-lg font-bold text-ink">Find study rooms</h2>
            <p className="text-sm text-ink-muted mt-1 max-w-sm">
              Search all study rooms by name or topic. Create a room to get started.
            </p>
          </div>
        </div>
      )
    }
    return (
      <div className="card p-10">
        <div className="empty-state">
          <span className="text-5xl mb-4">🔍</span>
          <h2 className="text-lg font-bold text-ink">No rooms match your search</h2>
          <p className="text-sm text-ink-muted mt-1 mb-5 max-w-sm">
            Try a different keyword or clear the search to see all available rooms.
          </p>
          <button
            onClick={() => handleSearchChange('')}
            className="btn-secondary"
          >
            Clear search
          </button>
        </div>
      </div>
    )
  }

  const renderPagination = (mine) => (
    <Pagination
      page={roomPage}
      totalPages={roomTotalPages}
      onPageChange={(p) => fetchRooms(p, search, mine)}
      alwaysShow
      pageSize={pageSize}
      onPageSizeChange={handlePageSizeChange}
    />
  )

  // Tab badge totals come from the backend per-tab counts
  const ownedCount = ownedTotal
  const joinedCount = joinedTotal

  const renderTabContent = () => {
    if (loadingRooms) return renderLoading()

    if (activeTab === 'owned') {
      if (rooms.length === 0) {
        if (search.trim()) return renderEmptyState('search')
        return renderEmptyState('owned')
      }
      return (
        <>
          <div className="flex flex-wrap gap-4">
            {rooms.map((room) => (
              <RoomCard
                key={room._id}
                room={room}
                isMember
                isOwner
                pinned={room.pinned}
                onClick={() => navigate(`/room/${room._id}`)}
                onPin={() => handlePin(room._id, room.pinned)}
              />
            ))}
          </div>
          {renderPagination('owned')}
        </>
      )
    }

    if (activeTab === 'joined') {
      if (rooms.length === 0) {
        if (search.trim()) return renderEmptyState('search')
        return renderEmptyState('joined')
      }
      return (
        <>
          <div className="flex flex-wrap gap-4">
            {rooms.map((room) => (
              <RoomCard
                key={room._id}
                room={room}
                isMember
                isOwner={false}
                pinned={room.pinned}
                onClick={() => navigate(`/room/${room._id}`)}
                onLeave={() => handleLeave(room._id, room.name)}
                onPin={() => handlePin(room._id, room.pinned)}
              />
            ))}
          </div>
          {renderPagination('joined')}
        </>
      )
    }

    // Find tab
    if (rooms.length === 0) {
      if (search.trim()) return renderEmptyState('search')
      return renderEmptyState('find-prompt')
    }

    return (
      <>
        <div className="flex flex-wrap gap-4">
          {rooms.map((room) => (
            <RoomCard
              key={room._id}
              room={room}
              isMember={room.isMember}
              isOwner={String(room.createdBy) === String(user?._id)}
              pinned={room.pinned}
              onClick={() =>
                navigate(room.isMember ? `/room/${room._id}` : `/room/${room._id}/preview`)
              }
              onLeave={() => handleLeave(room._id, room.name)}
              onPin={room.isMember ? () => handlePin(room._id, room.pinned) : undefined}
            />
          ))}
        </div>
        {renderPagination()}
      </>
    )
  }

  const getSearchPlaceholder = () => {
    if (activeTab === 'owned') return 'Search my classes...'
    if (activeTab === 'joined') return 'Search joined rooms...'
    return 'Search all rooms by name or topic...'
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-6.5rem)] max-w-[1600px] flex-col">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-label">
            One room per subject — chat, files, doubts and sessions inside.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowJoinModal(true)}
            className="btn-secondary flex items-center gap-1.5"
          >
            <KeyRound className="w-4 h-4 text-ink-muted" />
            Join with Code
          </button>
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create Room
          </button>
        </div>
      </div>

      {/* 3 Tabs with count badges */}
      <div className="mb-6 border-b border-line">
        <div className="flex gap-1">
          <button
            onClick={() => switchTab('owned')}
            className={`tab ${activeTab === 'owned' ? 'tab-active' : 'tab-inactive'}`}
          >
            My classes <span className="ml-1.5 opacity-70">({ownedCount})</span>
          </button>
          <button
            onClick={() => switchTab('joined')}
            className={`tab ${activeTab === 'joined' ? 'tab-active' : 'tab-inactive'}`}
          >
            Joined rooms <span className="ml-1.5 opacity-70">({joinedCount})</span>
          </button>
          <button
            onClick={() => switchTab('find')}
            className={`tab ${activeTab === 'find' ? 'tab-active' : 'tab-inactive'}`}
          >
            Find rooms
          </button>
        </div>
      </div>

      {/* Single Contextual Search Bar */}
      <div className="relative mb-6">
        <svg
          className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint"
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder={getSearchPlaceholder()}
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="input pl-10"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {renderTabContent()}
      </div>

      {showModal && (
        <CreateRoomModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false)
            fetchRooms(1, search, getMine())
          }}
        />
      )}

      {showJoinModal && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-sm">
            <h3 className="text-lg font-bold text-ink mb-2">Join Class with Code</h3>
            <p className="text-sm text-ink-muted mb-4">
              Enter the 8-character invite code provided by your instructor.
            </p>
            <input
              type="text"
              placeholder="e.g. 8f4c2a1b"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              className="input mb-5"
              autoFocus
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => { setShowJoinModal(false); setJoinCode('') }}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleJoin}
                className="btn-primary"
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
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
