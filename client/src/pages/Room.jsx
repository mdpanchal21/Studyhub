import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { roomAPI, messageAPI, doubtAPI, flashcardAPI, roomSessionAPI, fileAPI } from '../services/api'
import { getSocket, onReconnect, on as onSocketEvent } from '../services/socket'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import MessageList from '../components/chat/MessageList'
import MessageInput from '../components/chat/MessageInput'
import TypingIndicator from '../components/chat/TypingIndicator'
import MemberList from '../components/rooms/MemberList'
import DoubtList from '../components/doubts/DoubtList'
import DoubtForm from '../components/doubts/DoubtForm'
import FlashcardList from '../components/flashcards/FlashcardList'
import Skeleton from 'react-loading-skeleton'
import VideoCall from '../components/video/VideoCall'
import FileUpload from '../components/files/FileUpload'
import FileList from '../components/files/FileList'
import FilePreview from '../components/files/FilePreview'
import toast from 'react-hot-toast'

export default function Room() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { socketReady } = useSocket()  // true once socket is fully connected
  const typingTimeoutRef = useRef(null)
  const prevRoomIdRef = useRef(null)
  const userRef = useRef(user)
  userRef.current = user

  const [room, setRoom] = useState(null)
  const roomRef = useRef(room)
  useEffect(() => { roomRef.current = room }, [room])
  const [activeTab, setActiveTab] = useState('chat')
  const [messages, setMessages] = useState([])
  const [doubts, setDoubts] = useState([])
  const DOUBTS_PER_PAGE = 10
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')
  const [totalPages, setTotalPages] = useState(1)
  const [totalDoubts, setTotalDoubts] = useState(0)
  const [loadingDoubts, setLoadingDoubts] = useState(false)
  const [doubtsRefreshKey, setDoubtsRefreshKey] = useState(0)
  const [flashcards, setFlashcards] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [roomSession, setRoomSession] = useState(null)
  const [sessionTimer, setSessionTimer] = useState(0)
  const [pendingRequests, setPendingRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [videoActive, setVideoActive] = useState(false)
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false)
  const [hasMoreMessages, setHasMoreMessages] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [generatingFlashcards, setGeneratingFlashcards] = useState(false)
  const [flashcardStream, setFlashcardStream] = useState('')
  const [files, setFiles] = useState([])
  const [filePreview, setFilePreview] = useState(null)

  useEffect(() => {
    roomAPI.getOne(id)
      .then((res) => {
        setRoom(res.data.room)
        setPendingRequests(res.data.room.joinRequests?.filter((r) => r.status === 'pending') || [])
      })
      .catch((error) => {
        if (error?.response?.status === 403) {
          toast.error('You are not a member of this room')
        }
        navigate('/')
      })
      .finally(() => setLoading(false))
  }, [id])

  const fetchFiles = useCallback(() => {
    fileAPI.list(id).then((res) => setFiles(res.data.files)).catch(() => {})
  }, [id])

  const fetchData = useCallback(() => {
    messageAPI.get(id).then((res) => {
      setMessages(res.data.messages)
      setHasMoreMessages(res.data.hasMore)
    }).catch(() => {})
    flashcardAPI.get(id).then((res) => setFlashcards(res.data.flashcards)).catch(() => {})
    roomSessionAPI.getActive(id).then((res) => setRoomSession(res.data.session)).catch(() => {})
    fetchFiles()
  }, [id, fetchFiles])

  useEffect(() => { fetchData() }, [fetchData])

  // Debounce search input → update searchQuery + reset to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput)
      setCurrentPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Fetch doubts with pagination/search/filter
  useEffect(() => {
    setLoadingDoubts(true)
    doubtAPI.get(id, {
      page: currentPage,
      limit: DOUBTS_PER_PAGE,
      search: searchQuery || undefined,
      status: statusFilter || undefined,
      userId: userFilter || undefined,
    }).then((res) => {
      setDoubts(res.data.doubts)
      setTotalPages(res.data.pagination.pages)
      setTotalDoubts(res.data.pagination.total)
    }).catch(() => setDoubts([]))
      .finally(() => setLoadingDoubts(false))
  }, [id, currentPage, searchQuery, statusFilter, userFilter, doubtsRefreshKey])

  useEffect(() => {
    const onFocus = () => { if (document.visibilityState === 'visible') { fetchData(); setDoubtsRefreshKey(k => k + 1) } }
    document.addEventListener('visibilitychange', onFocus)
    return () => document.removeEventListener('visibilitychange', onFocus)
  }, [fetchData])

  useEffect(() => {
    const refreshRoom = () => {
      if (document.visibilityState === 'visible') {
        roomAPI.getOne(id).then((res) => {
          setRoom(res.data.room)
          setPendingRequests(res.data.room.joinRequests?.filter((r) => r.status === 'pending') || [])
        }).catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', refreshRoom)
    return () => document.removeEventListener('visibilitychange', refreshRoom)
  }, [id])

  useEffect(() => {
    const refreshRoom = () => {
      roomAPI.getOne(id).then((res) => {
        setRoom(res.data.room)
        setPendingRequests(res.data.room.joinRequests?.filter((r) => r.status === 'pending') || [])
      }).catch(() => {})
    }
    const unsub = onReconnect(refreshRoom)
    return unsub
  }, [id])

  useEffect(() => {
    if (!roomSession?.active) return
    const start = new Date(roomSession.createdAt || roomSession.startedAt).getTime()
    const interval = setInterval(() => {
      setSessionTimer(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [roomSession?._id, roomSession?.active])

  // ─── Socket: join room ────────────────────────────────────────────────────
  // Depends on `socketReady` so this effect re-runs the moment the socket
  // becomes connected (avoiding the race condition where getSocket() was null).
  useEffect(() => {
    if (!socketReady) return  // wait for socket to be connected

    const socket = getSocket()
    if (!socket) return

    // Leave previous room if navigating between rooms
    if (prevRoomIdRef.current && prevRoomIdRef.current !== id) {
      socket.emit('leave-room', prevRoomIdRef.current)
    }
    prevRoomIdRef.current = id

    // Join current room and fetch latest data
    socket.emit('join-room', id)
    fetchData()

    // Re-join room on reconnect and refresh data to catch missed events
    const unsubReconnect = onReconnect(() => {
      socket.emit('join-room', id)
      fetchData()
      setDoubtsRefreshKey(k => k + 1)
    })

    return () => {
      unsubReconnect()
      socket.emit('leave-room', id)
    }
  }, [id, socketReady, fetchData])

  useEffect(() => {
    const unsubs = [
      onSocketEvent('new-message', (msg) => {
        setMessages((prev) => [...prev, msg])
      }),
      onSocketEvent('user-typing', ({ userId, name }) => {
        if (userId !== userRef.current?._id) {
          setTypingUsers((prev) => {
            const exists = prev.find((u) => u.userId === userId)
            return exists ? prev : [...prev, { userId, name }]
          })
        }
      }),
      onSocketEvent('user-stop-typing', ({ userId }) => {
        setTypingUsers((prev) => prev.filter((u) => u.userId !== userId))
      }),
      onSocketEvent('member-joined', ({ member }) => {
        setRoom((prev) => prev ? {
          ...prev,
          members: prev.members.some((m) => m.user?._id === member.user?._id)
            ? prev.members
            : [...prev.members, member],
        } : prev)
        toast(`${member.user?.name} joined the room`, { icon: '👋' })
      }),
      onSocketEvent('member-left', ({ userId }) => {
        const leftMember = roomRef.current?.members?.find((m) => m.user?._id === userId)
        if (leftMember) toast(`${leftMember.user?.name || 'A user'} left the room`, { icon: '🚪' })

        setRoom((prev) => {
          if (!prev) return prev
          return { ...prev, members: prev.members.filter((m) => m.user?._id !== userId) }
        })
      }),
      onSocketEvent('join-request', ({ request }) => {
        setPendingRequests((prev) => {
          const exists = prev.some((r) => r.user?._id === request.user?._id)
          return exists ? prev : [...prev, request]
        })
        toast(`${request.user?.name} wants to join`, { icon: '🚪' })
      }),
      onSocketEvent('request-accepted', ({ userId: acceptedUserId }) => {
        setPendingRequests((prev) => prev.filter((r) => r.user?._id !== acceptedUserId))
      }),
      onSocketEvent('request-declined', ({ userId: declinedUserId }) => {
        setPendingRequests((prev) => prev.filter((r) => r.user?._id !== declinedUserId))
      }),
      onSocketEvent('kicked', ({ userId: kickedUserId, roomName }) => {
        if (kickedUserId !== userRef.current?._id) return
        toast(`${roomName || 'Room'}: You were removed by the admin`, { icon: '🚫' })
        navigate('/')
      }),
      onSocketEvent('session-update', (data) => {
        if (data.action === 'ended') {
          setRoomSession(null)
          setSessionTimer(0)
        } else if (data.session) {
          setRoomSession(data.session)
        }
      }),
      onSocketEvent('session-toast', (data) => {
        if (data?.userName && data.userName !== userRef.current?.name) {
          const msgs = {
            started: `${data.userName} started a study session`,
            ended: `${data.userName} ended the session`,
            joined: `${data.userName} joined the session`,
            left: `${data.userName} left the session`,
          }
          const msg = msgs[data.type]
          if (msg) toast.success(msg)
        }
      }),
      onSocketEvent('doubt-update', ({ doubtId, status, aiAnswer }) => {
        console.log('[Socket] doubt-update received:', doubtId, status)
        setDoubts((prev) => prev.map((d) =>
          d._id === doubtId ? { ...d, status, ...(aiAnswer ? { aiAnswer } : {}) } : d
        ))
      }),
      onSocketEvent('doubt-ai-chunk', ({ doubtId, chunk }) => {
        setDoubts((prev) => prev.map((d) =>
          d._id === doubtId ? { ...d, aiAnswer: (d.aiAnswer || '') + chunk } : d
        ))
      }),
      onSocketEvent('doubt-ai-complete', ({ doubtId, status, aiAnswer }) => {
        console.log('[Socket] doubt-ai-complete received:', doubtId)
        setDoubts((prev) => prev.map((d) =>
          d._id === doubtId ? { ...d, status, aiAnswer } : d
        ))
      }),
      onSocketEvent('doubt-ai-error', ({ doubtId, message }) => {
        console.log('[Socket] doubt-ai-error received:', doubtId)
        setDoubts((prev) => prev.map((d) =>
          d._id === doubtId ? { ...d, status: 'failed', aiAnswer: message || 'Sorry, AI service is unavailable right now. Please try again.' } : d
        ))
        toast.error('AI service is unavailable. Please try again.')
      }),
      onSocketEvent('flashcard-ai-chunk', ({ chunk, topic }) => {
        setFlashcardStream((prev) => prev + chunk)
      }),
      onSocketEvent('flashcard-ai-complete', ({ flashcards: newCards, topic }) => {
        setFlashcards((prev) => {
          const existingIds = new Set(prev.map((c) => c._id))
          const unique = newCards.filter((c) => !existingIds.has(c._id))
          return [...unique, ...prev]
        })
        setGeneratingFlashcards(false)
        setFlashcardStream('')
        toast.success(`Generated ${newCards.length} flashcards about ${topic}`)
      }),
      onSocketEvent('flashcard-ai-error', ({ error }) => {
        setGeneratingFlashcards(false)
        setFlashcardStream('')
        toast.error(error)
      }),
      onSocketEvent('room-deactivated', ({ roomName }) => {
        toast(`${roomName || 'Room'} was deactivated by the admin`, { icon: '🚫' })
        navigate('/')
      }),
      onSocketEvent('new-file', ({ file }) => {
        setFiles((prev) => {
          const exists = prev.some((f) => f._id === file._id)
          return exists ? prev : [file, ...prev]
        })
      }),
      onSocketEvent('file-deleted', ({ fileId }) => {
        setFiles((prev) => prev.filter((f) => f._id !== fileId))
      }),
      onSocketEvent('message-deleted', ({ messageId }) => {
        setMessages((prev) => prev.filter((m) => m._id !== messageId))
      }),
    ]

    return () => {
      unsubs.forEach((fn) => fn())
    }
  }, [id, navigate])

  const handleSendMessage = useCallback(async (content) => {
    const socket = getSocket()
    try {
      const res = await messageAPI.send(id, { content, type: 'text' })
      setMessages((prev) => [...prev, res.data.message])
      socket?.emit('broadcast-message', { roomId: id, message: res.data.message })
    } catch {
      toast.error('Failed to send')
    }
  }, [id])

  const handleSendFile = useCallback(async (file) => {
    const socket = getSocket()
    const currentUser = userRef.current
    const tempId = `temp-${Date.now()}`
    const isImage = file.type.startsWith('image/')

    const optimisticMsg = {
      _id: tempId,
      type: 'file',
      content: file.name,
      sender: { _id: currentUser._id, name: currentUser.name },
      createdAt: new Date().toISOString(),
      uploading: true,
      fileName: file.name,
      fileSize: file.size,
      fileType: isImage ? 'image' : 'document',
      mimeType: file.type,
      localUrl: isImage ? URL.createObjectURL(file) : null,
    }

    setMessages((prev) => [...prev, optimisticMsg])

    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await fileAPI.upload(id, formData)
      const uploaded = uploadRes.data.file

      const msgRes = await messageAPI.send(id, {
        content: uploaded.fileName,
        type: 'file',
        fileRef: uploaded._id,
        fileUrl: uploaded.fileUrl,
        fileName: uploaded.fileName,
        fileSize: uploaded.fileSize,
        fileType: uploaded.fileType,
        mimeType: uploaded.mimeType,
      })

      setMessages((prev) => {
        const hasReal = prev.some((m) => m._id === msgRes.data.message._id)
        if (hasReal) return prev.filter((m) => m._id !== tempId)
        return prev.map((m) => (m._id === tempId ? msgRes.data.message : m))
      })

      socket?.emit('broadcast-message', { roomId: id, message: msgRes.data.message })

      if (optimisticMsg.localUrl) URL.revokeObjectURL(optimisticMsg.localUrl)
    } catch {
      setMessages((prev) => prev.filter((m) => m._id !== tempId))
      toast.error('Failed to send file')
    }
  }, [id])

  const handleDeleteMessage = useCallback(async (messageId, fileRef) => {
    const socket = getSocket()
    try {
      await messageAPI.delete(id, messageId)
      setMessages((prev) => prev.filter((m) => m._id !== messageId))
      socket?.emit('delete-message', { roomId: id, messageId })
      if (fileRef) {
        setFiles((prev) => prev.filter((f) => f._id !== fileRef))
      }
    } catch {
      toast.error('Failed to delete message')
    }
  }, [id])

  const loadOlderMessages = async () => {
    if (loadingOlder || !messages.length) return
    setLoadingOlder(true)
    try {
      const res = await messageAPI.get(id, { before: messages[0]._id })
      setMessages((prev) => [...res.data.messages, ...prev])
      setHasMoreMessages(res.data.hasMore)
    } catch {
      toast.error('Failed to load older messages')
    } finally {
      setLoadingOlder(false)
    }
  }

  const handleTyping = useCallback(() => {
    const socket = getSocket()
    if (socket) {
      socket.emit('typing', { roomId: id })
      clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop-typing', { roomId: id })
      }, 1500)
    }
  }, [id])

  const handleDoubtSubmit = async (data) => {
    try {
      const res = await doubtAPI.create(id, data)
      if (currentPage === 1 && !searchQuery && !statusFilter && !userFilter) {
        setDoubts((prev) => [res.data.doubt, ...prev])
      } else {
        setCurrentPage(1)
        setSearchInput('')
        setSearchQuery('')
        setStatusFilter('')
        setUserFilter('')
      }
      toast.success('Doubt asked! AI is thinking...')
    } catch {
      toast.error('Failed to submit doubt')
    }
  }

  const handleResolveDoubt = async (doubtId) => {
    try {
      await doubtAPI.resolve(doubtId)
      setDoubts((prev) => prev.map((d) =>
        d._id === doubtId ? { ...d, status: 'resolved' } : d
      ))
      const socket = getSocket()
      socket?.emit('doubt-resolved', { roomId: id, doubtId })
      toast.success('Doubt resolved')
    } catch {
      toast.error('Failed to resolve')
    }
  }

  const handleRetryDoubt = async (doubtId) => {
    try {
      const res = await doubtAPI.retry(doubtId)
      setDoubts((prev) => prev.map((d) =>
        d._id === doubtId ? { ...d, status: 'open', aiAnswer: null, retryCount: res.data.doubt.retryCount } : d
      ))
      toast.success('Retrying...')
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to retry'
      toast.error(msg)
    }
  }

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return
    setCurrentPage(page)
  }

  const handleSearchChange = (value) => {
    setSearchInput(value)
  }

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  const handleUserFilterChange = (value) => {
    setUserFilter(value)
    setCurrentPage(1)
  }

  const handleAcceptRequest = async (userId) => {
    try {
      const res = await roomAPI.acceptRequest(id, userId)
      setRoom(res.data.room)
      setPendingRequests(res.data.room.joinRequests?.filter((r) => r.status === 'pending') || [])
      toast.success('Request accepted')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept')
    }
  }

  const handleKickMember = async (userId, userName) => {
    if (!window.confirm(`Remove ${userName || 'this member'}?`)) return
    try {
      await roomAPI.kickMember(id, userId)
      setRoom((prev) => prev ? { ...prev, members: prev.members.filter((m) => m.user?._id !== userId) } : prev)
      toast.success(`${userName || 'Member'} removed`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to kick')
    }
  }

  const handleLeaveRoom = async () => {
    try {
      await roomAPI.leave(id)
      toast.success('Left room')
      window.dispatchEvent(new Event('pinned-rooms-updated'))
      navigate('/')
    } catch {
      toast.error('Failed to leave room')
    }
  }

  const handleDeactivateRoom = async () => {
    try {
      await roomAPI.deactivate(id)
      toast.success('Room deactivated')
      window.dispatchEvent(new Event('pinned-rooms-updated'))
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deactivate')
    }
  }

  const handleTogglePin = async () => {
    const pinned = room?.pinned
    try {
      if (pinned) {
        await roomAPI.unpin(id)
      } else {
        await roomAPI.pin(id)
      }
      window.dispatchEvent(new Event('pinned-rooms-updated'))
      setRoom((prev) => (prev ? { ...prev, pinned: !pinned } : prev))
      toast.success(pinned ? 'Room unpinned' : 'Room pinned')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update pin')
    }
  }

  const handleDeclineRequest = async (userId) => {
    try {
      await roomAPI.declineRequest(id, userId)
      setPendingRequests((prev) => prev.filter((r) => r.user?._id !== userId))
      toast.success('Request declined')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to decline')
    }
  }

  const formatTime = (sec) => {
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = sec % 60
    if (h > 0) return `${h}h ${m}m ${s}s`
    return `${m}m ${s}s`
  }

  const handleStartRoomSession = async () => {
    const socket = getSocket()
    try {
      const res = await roomSessionAPI.start(id, room?.topic || '')
      setRoomSession(res.data.session)
      socket?.emit('session-started', { roomId: id, session: res.data.session })
      toast.success('Study session started!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start')
    }
  }

  const handleJoinSession = async () => {
    const socket = getSocket()
    try {
      const res = await roomSessionAPI.join(id)
      setRoomSession(res.data.session)
      socket?.emit('session-joined', { roomId: id, session: res.data.session })
      toast.success('Joined session!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join')
    }
  }

  const handleLeaveSession = async () => {
    const socket = getSocket()
    try {
      const res = await roomSessionAPI.leave(id)
      if (res.data.lastMember) {
        setRoomSession(null)
        socket?.emit('session-ended', { roomId: id })
      } else {
        setRoomSession(res.data.session)
        socket?.emit('session-left', { roomId: id, session: res.data.session })
      }
      toast.success('Left session')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave')
    }
  }

  const handleEndRoomSession = async () => {
    const socket = getSocket()
    try {
      await roomSessionAPI.end(id)
      setRoomSession(null)
      socket?.emit('session-ended', { roomId: id })
      toast.success('Session ended!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to end')
    }
  }

  const handleDeleteFlashcard = async (cardId) => {
    try {
      await flashcardAPI.delete(cardId)
      setFlashcards((prev) => prev.filter((c) => c._id !== cardId))
    } catch {
      toast.error('Failed to delete')
    }
  }

  if (loading) return (
    <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-6.5rem)]">
      <div className="flex-1 min-w-0 flex flex-col card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <div className="flex gap-6">
            <Skeleton height={32} width={80} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
            <Skeleton height={32} width={80} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
            <Skeleton height={32} width={80} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
            <Skeleton height={32} width={120} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          </div>
        </div>
        <div className="flex-1 p-4 space-y-4">
          <Skeleton height={60} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={60} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={60} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={60} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        </div>
      </div>
      <div className="w-full lg:w-80 space-y-4">
        <div className="card card-body">
          <Skeleton height={24} width="60%" className="mb-2" baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={14} width={80} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        </div>
        <div className="card card-body space-y-3">
          <Skeleton height={16} width={100} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
          <Skeleton height={32} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        </div>
        <div className="card card-body">
          <Skeleton height={32} baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)" />
        </div>
      </div>
    </div>
  )
  if (!room) return null

  const isAdmin = room.members?.find((m) => m.user?._id === user?._id)?.role === 'admin'
  const isInSession = roomSession?.members?.some((m) => m.user?._id === user?._id)
  const sessionHost = roomSession?.startedBy?._id === user?._id

  const tabs = [
    { key: 'chat', label: 'Chat' },
    { key: 'doubts', label: 'Doubts' },
    { key: 'flashcards', label: 'Flashcards' },
    { key: 'files', label: `Files (${files.length})` },
    { key: 'members', label: `Members (${room.members?.length || 0})` },
  ]

  const pendingCount = pendingRequests.length

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-6.5rem)]">
      <div className="flex-1 min-w-0 flex flex-col card overflow-hidden">
        {/* Room header */}
        <div className="border-b border-line px-5 pt-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold text-ink truncate">{room.name}</h2>
                {room.topic && <span className="badge-accent">{room.topic}</span>}
              </div>
              {room.description && (
                <p className="text-xs text-ink-muted mt-0.5 line-clamp-1">{room.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {roomSession?.active && (
                <span className="badge-success">
                  <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
                  {formatTime(sessionTimer)}
                </span>
              )}
              {isAdmin && (
                <button
                  onClick={() => setShowDeactivateConfirm(true)}
                  className="btn-danger btn-sm"
                >
                  Deactivate
                </button>
              )}
              <button
                onClick={handleTogglePin}
                className={`btn-secondary btn-sm ${room.pinned ? 'text-accent' : ''}`}
                title={room.pinned ? 'Unpin room' : 'Pin room'}
              >
                <svg className="w-4 h-4" fill={room.pinned ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
                </svg>
                {room.pinned ? 'Pinned' : 'Pin'}
              </button>
              <span className="relative group">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/join/${room.inviteCode}`)
                    toast.success('Invite link copied!')
                  }}
                  className="btn-secondary btn-sm font-mono"
                >
                  {room.inviteCode}
                </button>
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface text-ink text-[10px] px-2 py-1 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition pointer-events-none border border-line">
                  Copy invite link
                </span>
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex mt-3 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`tab ${activeTab === tab.key ? 'tab-active' : 'tab-inactive'}`}
              >
                {tab.label}
                {tab.key === 'members' && pendingCount > 0 && (
                  <span className="bg-danger text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          {activeTab === 'chat' && (
            <>
              <MessageList
                messages={messages}
                onLoadOlder={loadOlderMessages}
                hasMore={hasMoreMessages}
                loadingOlder={loadingOlder}
                onFilePreview={setFilePreview}
                onDelete={handleDeleteMessage}
              />
              <TypingIndicator users={typingUsers} />
              <MessageInput onSend={handleSendMessage} onTyping={handleTyping} roomId={id} onSendFile={handleSendFile} />
            </>
          )}
          {activeTab === 'doubts' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <DoubtForm onSubmit={handleDoubtSubmit} />
              <DoubtList
                doubts={doubts}
                onResolve={handleResolveDoubt}
                onRetry={handleRetryDoubt}
                currentPage={currentPage}
                totalPages={totalPages}
                total={totalDoubts}
                onPageChange={handlePageChange}
                search={searchInput}
                onSearchChange={handleSearchChange}
                statusFilter={statusFilter}
                onStatusFilterChange={handleStatusFilterChange}
                userFilter={userFilter}
                onUserFilterChange={handleUserFilterChange}
                members={room?.members || []}
                currentUserId={user?._id}
                loading={loadingDoubts}
              />
            </div>
          )}
          {activeTab === 'flashcards' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Generate flashcards for a topic..."
                  className="input flex-1"
                  id="flashcardTopic"
                  disabled={generatingFlashcards}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !generatingFlashcards) {
                      document.getElementById('flashcardGenerateBtn')?.click()
                    }
                  }}
                />
                <button
                  id="flashcardGenerateBtn"
                  disabled={generatingFlashcards}
                  onClick={async () => {
                    const input = document.getElementById('flashcardTopic')
                    if (!input.value.trim()) return toast.error('Enter a topic')
                    setGeneratingFlashcards(true)
                    setFlashcardStream('')
                    try {
                      await flashcardAPI.generate(id, input.value.trim())
                      input.value = ''
                    } catch {
                      setGeneratingFlashcards(false)
                      setFlashcardStream('')
                      toast.error('Generation failed')
                    }
                  }}
                  className={`btn-primary ${generatingFlashcards ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {generatingFlashcards && (
                    <span className="w-3 h-3 border-2 border-bg border-t-transparent rounded-full animate-spin" />
                  )}
                  {generatingFlashcards ? 'Generating...' : 'AI Generate'}
                </button>
              </div>
              {generatingFlashcards && flashcardStream && (
                <div className="card p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 bg-accent rounded-full animate-pulse" />
                    <p className="text-xs text-accent font-medium">AI is generating flashcards...</p>
                  </div>
                  <pre className="text-xs text-ink-muted whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {flashcardStream}
                  </pre>
                </div>
              )}
              <FlashcardList flashcards={flashcards} onDelete={handleDeleteFlashcard} />
            </div>
          )}
          {activeTab === 'files' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <FileUpload roomId={id} onUploadComplete={fetchFiles} />
              <FileList
                files={files}
                currentUserId={user?._id}
                onDelete={(fileId) => setFiles((prev) => prev.filter((f) => f._id !== fileId))}
                onPreview={setFilePreview}
              />
            </div>
          )}
          {activeTab === 'members' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {pendingRequests.length > 0 && (
                <div className="card card-body bg-danger-soft border-danger/20">
                  <h5 className="text-xs font-semibold text-danger mb-2">
                    Pending Requests ({pendingRequests.length})
                  </h5>
                  <div className="space-y-2">
                    {pendingRequests.map((req) => (
                      <div key={req.user?._id} className="flex items-center justify-between bg-surface rounded-lg p-2">
                        <span className="text-sm font-medium">{req.user?.name}</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleAcceptRequest(req.user?._id)}
                            className="text-xs px-2 py-1 bg-success-soft text-success rounded-lg hover:bg-success/20"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleDeclineRequest(req.user?._id)}
                            className="text-xs px-2 py-1 bg-danger-soft text-danger rounded-lg hover:bg-danger/20"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <MemberList
                members={room.members}
                currentUserId={user?._id}
                onKick={isAdmin ? handleKickMember : null}
              />
            </div>
          )}
        </div>
      </div>

      {/* Right sidebar */}
      <div className="w-full lg:w-80 xl:w-96 space-y-4 shrink-0">
        <div className="card card-body">
          <h2 className="font-bold text-lg mb-1 text-ink">{room.name}</h2>
          {room.topic && <span className="badge-accent">{room.topic}</span>}
          {room.description && (
            <p className="text-sm text-ink-muted mt-2">{room.description}</p>
          )}
        </div>

        {roomSession?.active ? (
          <div className="card card-body space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-success">Studying Now</h3>
              <span className="text-xs text-success font-mono">{formatTime(sessionTimer)}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {roomSession.members?.map((m) => (
                <span key={m.user?._id} className="badge-success">
                  {m.user?.name}
                </span>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              {!isInSession ? (
                <button
                  onClick={handleJoinSession}
                  className="flex-1 btn-success"
                >
                  Join Session
                </button>
              ) : (
                <button
                  onClick={handleLeaveSession}
                  className="flex-1 btn-secondary"
                >
                  Leave Session
                </button>
              )}
              {sessionHost && (
                <button
                  onClick={handleEndRoomSession}
                  className="btn-danger"
                >
                  End
                </button>
              )}
            </div>
          </div>
        ) : (
          isAdmin && (
            <div className="card card-body">
              <button
                onClick={handleStartRoomSession}
                className="w-full btn-success"
              >
                Start Study Session
              </button>
            </div>
          )
        )}

        <div className="card card-body">
          <VideoCall roomId={id} roomName={room.name} isAdmin={isAdmin} onActiveChange={setVideoActive} />
        </div>

        {!isAdmin && (
          <button
            onClick={() => setShowLeaveConfirm(true)}
            className="w-full btn-danger"
          >
            Leave Room
          </button>
        )}
      </div>

      {showLeaveConfirm && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-sm">
            <h3 className="text-lg font-bold text-ink mb-2">Leave Room?</h3>
            <p className="text-sm text-ink-muted mb-6">
              Are you sure you want to leave <span className="font-medium text-ink">{room.name}</span>?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowLeaveConfirm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleLeaveRoom}
                className="btn-danger"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeactivateConfirm && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-sm">
            <h3 className="text-lg font-bold text-ink mb-2">Deactivate Room?</h3>
            <p className="text-sm text-ink-muted mb-6">
              This will delete all messages, doubts, flashcards, and session data for <span className="font-medium text-ink">{room.name}</span>. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeactivateConfirm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDeactivateRoom}
                className="btn-danger"
              >
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}

      <FilePreview file={filePreview} onClose={() => setFilePreview(null)} />
    </div>
  )
}
