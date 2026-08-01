import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { roomAPI } from '../services/api'
import Skeleton from 'react-loading-skeleton'
import { on as onSocketEvent } from '../services/socket'
import toast from 'react-hot-toast'

export default function RoomPreview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [joining, setJoining] = useState(false)
  const [joined, setJoined] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(null)
    roomAPI.preview(id)
      .then((res) => {
        if (res.data.room.isMember) {
          navigate(`/room/${id}`, { replace: true })
          return
        }
        setRoom(res.data.room)
      })
      .catch((err) => setError(err.response?.data?.message || 'Room not found'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  useEffect(() => {
    const unsub = onSocketEvent('request-accepted', ({ roomId }) => {
      if (roomId !== id) return
      toast.success('Your join request was accepted! Redirecting...')
      navigate(`/room/${roomId}`)
    })
    return unsub
  }, [id, navigate])

  const handleRequestJoin = async () => {
    setJoining(true)
    try {
      await roomAPI.requestJoin(id)
      setJoined(true)
      toast.success('Join request sent!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request')
    } finally {
      setJoining(false)
    }
  }

  const formatDate = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  if (loading) return (
    <div className="mx-auto max-w-lg py-10">
      <div className="card p-8">
        <Skeleton height={24} width="40%" className="mb-3" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        <Skeleton height={16} width="80%" className="mb-6" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        <Skeleton height={40} className="mb-3" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        <Skeleton height={40} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
      </div>
    </div>
  )

  if (error) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <div className="text-center card p-8">
          <div className="text-5xl mb-3">📚</div>
          <h2 className="text-2xl font-bold text-ink mb-2">Room Unavailable</h2>
          <p className="text-ink-muted mb-6">{error}</p>
          <Link to="/rooms" className="btn-primary">
            Back to Study Rooms
          </Link>
        </div>
      </div>
    )
  }

  if (!room) return null

  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="card-edge overflow-hidden rounded-sm border border-line bg-bg">
        <div className="border-b border-line bg-surface-soft px-6 py-4">
          <p className="section-label">{room.subject || room.topic || 'Study room'}</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink">{room.name}</h1>
          {room.topic && <span className="mt-2 inline-block badge-accent">{room.topic}</span>}
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm leading-relaxed text-ink-muted">
            {room.description || 'No description provided.'}
          </p>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-sm border border-line px-3 py-4">
              <p className="font-display text-xl font-bold text-ink">{room.memberCount}</p>
              <p className="tab-label mt-1 text-ink-muted">Members</p>
            </div>
            <div className="rounded-sm border border-line px-3 py-4">
              <p className="font-display text-xl font-bold text-ink">
                {room.createdBy?.name ? room.createdBy.name.split(' ')[0] : '—'}
              </p>
              <p className="tab-label mt-1 text-ink-muted">Created by</p>
            </div>
            <div className="rounded-sm border border-line px-3 py-4">
              <p className="font-display text-xl font-bold text-ink">{formatDate(room.createdAt)}</p>
              <p className="tab-label mt-1 text-ink-muted">Created</p>
            </div>
          </div>

          {room.isPrivate && (
            <p className="rounded-sm bg-surface-soft px-3 py-2 text-xs text-ink-muted">
              🔒 This is a private room. Joining requires admin approval.
            </p>
          )}

          <div className="space-y-2">
            {joined ? (
              <div className="rounded-sm bg-success-soft p-4 text-center text-sm text-success">
                Join request sent! The room admin will review your request.
              </div>
            ) : (
              <button
                onClick={handleRequestJoin}
                disabled={joining}
                className="btn-primary w-full"
              >
                {joining ? 'Sending request...' : 'Send Join Request'}
              </button>
            )}
            <Link to="/rooms" className="btn-secondary w-full">
              Back to Study Rooms
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
