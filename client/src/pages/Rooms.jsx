import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { roomAPI } from '../services/api'
import { on as onSocketEvent } from '../services/socket'
import Skeleton from 'react-loading-skeleton'
import RoomCard from '../components/rooms/RoomCard'
import CreateRoomModal from '../components/rooms/CreateRoomModal'
import toast from 'react-hot-toast'

export default function Rooms() {
  const [activeTab, setActiveTab] = useState('mine')
  const [rooms, setRooms] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [leaveTarget, setLeaveTarget] = useState(null)
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [search, setSearch] = useState('')
  const [roomPage, setRoomPage] = useState(1)
  const [roomTotalPages, setRoomTotalPages] = useState(1)
  const searchTimeout = useRef(null)
  const navigate = useNavigate()

  const fetchRooms = async (page = 1, searchTerm = '', mine = false) => {
    setLoadingRooms(true)
    try {
      const res = await roomAPI.getAll({
        page,
        limit: 20,
        search: searchTerm || undefined,
        mine: mine ? true : undefined,
      })
      setRooms(res.data.rooms)
      setRoomPage(res.data.page)
      setRoomTotalPages(res.data.totalPages)
    } catch {
      toast.error('Failed to load rooms')
    } finally {
      setLoadingRooms(false)
    }
  }

  useEffect(() => { fetchRooms(1, '', true) }, [])

  const switchTab = (tab) => {
    setActiveTab(tab)
    if (tab === 'mine') {
      setSearch('')
      fetchRooms(1, '', true)
    }
  }

  useEffect(() => {
    const unsubs = [
      onSocketEvent('request-accepted', () => {
        fetchRooms(roomPage, activeTab === 'find' ? search : '', activeTab === 'mine')
      }),
      onSocketEvent('request-declined', ({ roomName }) => {
        toast(`${roomName || 'Room'} request was declined`, { icon: '❌' })
      }),
      onSocketEvent('kicked', ({ roomName, roomId }) => {
        toast(`${roomName || 'Room'}: You were removed by the admin`, { icon: '🚫' })
        setRooms((prev) => prev.filter((r) => r._id !== roomId))
        fetchRooms(roomPage, activeTab === 'find' ? search : '', activeTab === 'mine')
      }),
    ]

    return () => unsubs.forEach((fn) => fn())
  }, [roomPage, search, activeTab])

  const handleJoin = async () => {
    if (!joinCode.trim()) return
    try {
      const res = await roomAPI.join(joinCode.trim())
      toast.success(res.data.message || 'Join request sent!')
      setJoinCode('')
      fetchRooms(1, activeTab === 'find' ? search : '', activeTab === 'mine')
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
      fetchRooms(roomPage, activeTab === 'find' ? search : '', activeTab === 'mine')
    } catch {
      toast.error('Failed to leave')
    } finally {
      setLeaveTarget(null)
    }
  }

  const renderLoading = () => (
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

  const renderEmptyMine = () => (
    <div className="card p-10">
      <div className="empty-state">
        <span className="text-5xl mb-4">📚</span>
        <h2 className="text-lg font-bold text-ink">No study rooms yet</h2>
        <p className="text-sm text-ink-muted mt-1 mb-5 max-w-sm">
          You haven't joined any study rooms. Create your first room or search for a study group to join.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setShowModal(true)} className="btn-primary">
            + Create Room
          </button>
          <button
            onClick={() => switchTab('find')}
            className="btn-secondary"
          >
            Find study rooms
          </button>
        </div>
      </div>
    </div>
  )

  const renderEmptySearch = () => (
    <div className="card p-10">
      <div className="empty-state">
        <span className="text-5xl mb-4">🔍</span>
        <h2 className="text-lg font-bold text-ink">No rooms match your search</h2>
        <p className="text-sm text-ink-muted mt-1 mb-5 max-w-sm">
          Try a different keyword or clear the search to explore more study rooms.
        </p>
        <button
          onClick={() => { setSearch(''); fetchRooms(1, '', false) }}
          className="btn-secondary"
        >
          Clear search
        </button>
      </div>
    </div>
  )

  const renderGrid = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {rooms.map((room) => (
          <RoomCard
            key={room._id}
            room={room}
            isMember={activeTab === 'mine' ? true : room.isMember}
            onClick={() =>
              navigate(room.isMember ? `/room/${room._id}` : `/room/${room._id}/preview`)
            }
            onLeave={() => handleLeave(room._id, room.name)}
          />
        ))}
      </div>
      {roomTotalPages > 1 && (
        <div className="flex justify-center gap-2 pt-6">
          <button
            onClick={() => fetchRooms(roomPage - 1, activeTab === 'find' ? search : '', activeTab === 'mine')}
            disabled={roomPage <= 1}
            className="btn-secondary btn-sm"
          >
            Previous
          </button>
          <span className="px-3 py-1.5 text-sm text-ink-faint">
            Page {roomPage} of {roomTotalPages}
          </span>
          <button
            onClick={() => fetchRooms(roomPage + 1, activeTab === 'find' ? search : '', activeTab === 'mine')}
            disabled={roomPage >= roomTotalPages}
            className="btn-secondary btn-sm"
          >
            Next
          </button>
        </div>
      )}
    </>
  )

  const renderTabContent = () => {
    if (loadingRooms) return renderLoading()

    if (activeTab === 'mine') {
      if (rooms.length === 0) return renderEmptyMine()
      return renderGrid()
    }

    // Find rooms tab
    if (!search.trim()) {
      return (
        <div className="card p-10">
          <div className="empty-state">
            <span className="text-5xl mb-4">🔎</span>
            <h2 className="text-lg font-bold text-ink">Find study rooms</h2>
            <p className="text-sm text-ink-muted mt-1 max-w-sm">
              Search all study rooms by name or topic. Start typing above to explore.
            </p>
          </div>
        </div>
      )
    }
    if (rooms.length === 0) return renderEmptySearch()
    return renderGrid()
  }

  return (
    <div className="max-w-[1600px] mx-auto">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-label">
            One room per subject — chat, files, doubts and sessions inside.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Invite code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            className="input max-w-[11rem] px-3 py-2 text-sm"
          />
          <button onClick={handleJoin} className="btn-secondary whitespace-nowrap">
            Join
          </button>
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Create Room
          </button>
        </div>
      </div>

      <div className="mb-6 border-b border-line">
        <div className="flex gap-1">
          <button
            onClick={() => switchTab('mine')}
            className={`tab ${activeTab === 'mine' ? 'tab-active' : 'tab-inactive'}`}
          >
            My rooms
          </button>
          <button
            onClick={() => switchTab('find')}
            className={`tab ${activeTab === 'find' ? 'tab-active' : 'tab-inactive'}`}
          >
            Find rooms
          </button>
        </div>
      </div>

      {activeTab === 'find' && (
        <div className="relative mb-6">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search rooms by name or topic..."
            value={search}
            onChange={(e) => {
              const val = e.target.value
              setSearch(val)
              if (searchTimeout.current) clearTimeout(searchTimeout.current)
              if (val.trim().length >= 2) {
                searchTimeout.current = setTimeout(() => {
                  fetchRooms(1, val, false)
                }, 300)
              } else {
                setRooms([])
                setRoomTotalPages(1)
                setRoomPage(1)
              }
            }}
            className="input pl-10"
          />
        </div>
      )}

      {renderTabContent()}

      {showModal && (
        <CreateRoomModal
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); fetchRooms(1, activeTab === 'find' ? search : '', activeTab === 'mine') }}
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
