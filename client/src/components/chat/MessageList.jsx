import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { fileAPI } from '../../services/api'
import toast from 'react-hot-toast'

const FILE_ICONS = {
  image: '🖼️',
  pdf: '📄',
  document: '📝',
  presentation: '📊',
}

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileMessage({ msg, isMine, onFilePreview }) {
  const [downloading, setDownloading] = useState(false)
  const uploading = msg.uploading

  const handleDownload = async (e) => {
    e.stopPropagation()
    setDownloading(true)
    try {
      await fileAPI.download(msg.fileRef, msg.fileName, msg.fileUrl)
    } catch {
      toast.error('Download failed')
    } finally {
      setDownloading(false)
    }
  }

  const isImage = msg.fileType === 'image'

  const handlePreview = () => {
    if (uploading) return
    onFilePreview?.({
      _id: msg.fileRef,
      fileUrl: msg.fileUrl,
      fileName: msg.fileName,
      fileType: msg.fileType,
      fileSize: msg.fileSize,
      mimeType: msg.mimeType,
    })
  }

  return (
    <div className={uploading ? '' : 'cursor-pointer'} onClick={handlePreview}>
      {isImage ? (
        <div className="relative rounded-xl overflow-hidden mb-1 max-w-[260px]">
          <img
            src={uploading ? msg.localUrl : msg.fileUrl}
            alt={msg.fileName}
            className="w-full h-auto object-cover"
            loading="lazy"
          />
          {uploading && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}
        </div>
      ) : (
        <div className={`flex items-center gap-2.5 p-2 rounded-xl mb-1 ${
          isMine ? 'bg-bg/10' : 'bg-white/5'
        }`}>
          <span className="text-2xl shrink-0">{FILE_ICONS[msg.fileType] || '📁'}</span>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate ${isMine ? 'text-bg' : 'text-ink'}`}>
              {msg.fileName}
            </p>
            <p className={`text-xs ${isMine ? 'text-bg/60' : 'text-ink-faint'}`}>
              {formatSize(msg.fileSize)}
            </p>
          </div>
          {uploading ? (
            <svg className="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <button
              onClick={handleDownload}
              disabled={downloading}
              className={`p-1.5 rounded-full shrink-0 transition ${
                isMine
                  ? 'hover:bg-black/10 text-bg/60 hover:text-bg'
                  : 'hover:bg-white/10 text-ink-faint hover:text-ink'
              } disabled:opacity-40`}
            >
              {downloading ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function MessageList({ messages, onLoadOlder, hasMore, loadingOlder, onFilePreview, onDelete }) {
  const { user } = useAuth()
  const containerRef = useRef(null)
  const prevScrollHeightRef = useRef(0)
  const prevLenRef = useRef(0)
  const isNearBottomRef = useRef(true)
  const onLoadOlderRef = useRef(onLoadOlder)
  const hasMoreRef = useRef(hasMore)
  const loadingOlderRef = useRef(loadingOlder)
  const lastLoadTimeRef = useRef(0)

  onLoadOlderRef.current = onLoadOlder
  hasMoreRef.current = hasMore
  loadingOlderRef.current = loadingOlder

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onScroll = () => {
      isNearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 150
      const now = Date.now()
      if (el.scrollTop < 80 && hasMoreRef.current && !loadingOlderRef.current && now - lastLoadTimeRef.current > 600) {
        lastLoadTimeRef.current = now
        loadingOlderRef.current = true
        prevScrollHeightRef.current = el.scrollHeight
        onLoadOlderRef.current?.()
      }
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const prevLen = prevLenRef.current
    prevLenRef.current = messages.length
    if (messages.length > prevLen && prevScrollHeightRef.current > 0) {
      el.scrollTop = el.scrollHeight - prevScrollHeightRef.current
      prevScrollHeightRef.current = 0
      return
    }
    if (isNearBottomRef.current && messages.length > prevLen) {
      el.scrollTop = el.scrollHeight
      return
    }
    if (prevLen === 0 && messages.length > 0) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-ink-faint text-sm">
        <span className="text-4xl">💬</span>
        No messages yet. Start the conversation!
      </div>
    )
  }

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto p-4 space-y-3">
      {loadingOlder && (
        <div className="text-center py-2 text-xs text-ink-faint">Loading older messages...</div>
      )}
      {messages.map((msg) => {
        const isMine = msg.sender?._id === user?._id
        return (
          <div key={msg._id} className={`group/msg flex ${isMine ? 'justify-end' : 'justify-start'}`}>
            <div className={`relative max-w-[75%] rounded-2xl px-4 py-2 ${
              isMine
                ? 'bg-accent text-bg rounded-br-md'
                : 'bg-surface-soft text-ink rounded-bl-md border border-line'
            }`}>
              {isMine && !msg.uploading && (
                <button
                  onClick={() => {
                    if (window.confirm('Delete this message?')) {
                      onDelete?.(msg._id, msg.fileRef)
                    }
                  }}
                  className={`absolute -top-2 ${msg.type === 'image' ? 'right-2' : '-left-2'} z-10 opacity-0 group-hover/msg:opacity-100 transition-opacity p-1 rounded-full bg-surface border border-line shadow-sm hover:bg-danger-soft hover:border-danger/30`}
                  title="Delete message"
                >
                  <svg className="w-3.5 h-3.5 text-ink-muted hover:text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
              {!isMine && (
                <p className="text-xs font-medium text-accent mb-0.5">{msg.sender?.name}</p>
              )}
              {(msg.type === 'file' || msg.type === 'image') ? (
                <FileMessage msg={msg} isMine={isMine} onFilePreview={onFilePreview} />
              ) : msg.type === 'code' ? (
                <pre className="text-sm bg-black/20 rounded-lg p-2 overflow-x-auto">{msg.content}</pre>
              ) : (
                <p className="text-sm">{msg.content}</p>
              )}
              <p className={`text-xs mt-1 ${isMine ? 'text-bg/60' : 'text-ink-faint'}`}>
                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
