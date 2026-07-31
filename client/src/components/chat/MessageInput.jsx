import { useState, useRef } from 'react'
import toast from 'react-hot-toast'

export default function MessageInput({ onSend, onTyping, onSendFile }) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const fileInputRef = useRef(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    setSending(true)
    try {
      await onSend(text.trim())
      setText('')
    } finally {
      setSending(false)
    }
  }

  const handleFileAttach = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      return toast.error('File must be under 10MB')
    }

    onSendFile(file)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const sendDisabled = !text.trim() || sending

  return (
    <form onSubmit={handleSubmit} className="border-t border-line p-3 flex gap-2 items-center">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileAttach}
        className="hidden"
        accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.ppt,.pptx"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="p-2.5 rounded-full text-ink-faint hover:text-accent hover:bg-white/5 transition shrink-0"
        title="Attach file"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
      </button>
      <input
        type="text"
        placeholder="Type a message..."
        className="flex-1 px-4 py-2.5 bg-bg border border-line rounded-full text-sm text-ink placeholder:text-ink-faint outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onTyping?.()
        }}
      />
      <button
        type="submit"
        disabled={sendDisabled}
        className="px-5 py-2.5 btn-primary rounded-full shrink-0 disabled:opacity-40"
      >
        {sending ? (
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M3.4 20.4l17.45-7.48a1 1 0 000-1.84L3.4 3.6a.993.993 0 00-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" />
          </svg>
        )}
      </button>
    </form>
  )
}
