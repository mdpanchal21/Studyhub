import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { roomAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Skeleton from 'react-loading-skeleton'
import { on as onSocketEvent } from '../services/socket'
import toast from 'react-hot-toast'

export default function JoinByLink() {
  const { inviteCode } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [joining, setJoining] = useState(false)
  const [joined, setJoined] = useState(false)

  useEffect(() => {
    setLoading(true)
    setError(null)
    roomAPI.getByCode(inviteCode)
      .then((res) => setRoom(res.data.room))
      .catch((err) => setError(err.response?.data?.message || 'Room not found'))
      .finally(() => setLoading(false))
  }, [inviteCode])

  useEffect(() => {
    const unsub = onSocketEvent('request-accepted', ({ roomId }) => {
      toast.success('Your join request was accepted! Redirecting...')
      navigate(`/room/${roomId}`)
    })
    return unsub
  }, [navigate])

  const handleJoin = async () => {
    setJoining(true)
    try {
      const res = await roomAPI.join(inviteCode)
      toast.success(res.data.message || 'Join request sent!')
      setJoined(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join')
    } finally {
      setJoining(false)
    }
  }

  if (loading) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="card p-8 w-full max-w-md">
        <div className="text-center mb-6">
          <Skeleton height={48} width={48} circle className="mx-auto mb-3" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={28} width="60%" className="mx-auto mb-2" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={14} width="40%" className="mx-auto" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        </div>
        <Skeleton height={40} className="mb-4" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        <Skeleton height={40} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
      </div>
    </div>
  )

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-6xl mb-4">🔗</div>
          <h2 className="text-2xl font-bold text-ink mb-2">Invalid or Expired Link</h2>
          <p className="text-ink-muted mb-6">{error}</p>
          <Link
            to="/"
            className="btn-primary"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="card p-8 w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">📚</div>
          <h1 className="text-2xl font-bold text-ink">{room.name}</h1>
          {room.description && (
            <p className="text-ink-muted mt-1">{room.description}</p>
          )}
          {room.topic && (
            <span className="inline-block mt-2 badge-accent">
              {room.topic}
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-6 text-sm text-ink-muted mb-6">
          <div className="text-center">
            <p className="text-lg font-semibold text-ink">{room.memberCount}</p>
            <p>Members</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-ink font-mono">#{room.inviteCode}</p>
            <p>Invite Code</p>
          </div>
        </div>

        {joined ? (
          <div className="text-center space-y-4">
            <div className="bg-success-soft text-success rounded-lg p-4 text-sm">
              Join request sent! The room admin will review your request.
            </div>
            <Link
              to="/"
              className="btn-secondary w-full"
            >
              Back to Dashboard
            </Link>
          </div>
        ) : user ? (
          <button
            onClick={handleJoin}
            disabled={joining}
            className="btn-primary w-full"
          >
            {joining ? 'Sending request...' : 'Request to Join'}
          </button>
        ) : (
          <div className="text-center space-y-4">
            <p className="text-ink-muted">You need to log in to join this room.</p>
            <Link
              to="/auth"
              className="btn-primary w-full"
            >
              Log in to Join
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
