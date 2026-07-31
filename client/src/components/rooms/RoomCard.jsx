import toast from 'react-hot-toast'

const TOPIC_COLORS = [
  { bg: 'bg-accent-soft', text: 'text-accent', icon: '📘' },
  { bg: 'bg-success-soft', text: 'text-success', icon: '📗' },
  { bg: 'bg-info-soft', text: 'text-info', icon: '📙' },
  { bg: 'bg-danger-soft', text: 'text-danger', icon: '📕' },
]

export default function RoomCard({ room, onClick, onLeave }) {
  const colorIndex = (room.name?.length || 0) % TOPIC_COLORS.length
  const color = TOPIC_COLORS[colorIndex]

  return (
    <div
      className="card card-hover cursor-pointer p-5 flex flex-col"
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color.bg} text-xl`}>
          {color.icon}
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-ink truncate">{room.name}</h3>
          {room.topic && (
            <span className={`badge ${color.bg} ${color.text} mt-1`}>{room.topic}</span>
          )}
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onLeave() }}
          className="text-xs text-ink-faint transition hover:text-danger shrink-0"
        >
          Leave
        </button>
      </div>

      {room.description && (
        <p className="mt-3 line-clamp-2 text-sm text-ink-muted">{room.description}</p>
      )}

      <div className="mt-auto pt-4 flex items-center justify-between text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          {room.members?.length || 0} members
        </span>
        <span className="relative group">
          <button
            onClick={(e) => {
              e.stopPropagation()
              navigator.clipboard.writeText(`${window.location.origin}/join/${room.inviteCode}`)
              toast.success('Invite link copied!')
            }}
            className="font-mono text-ink-faint transition hover:text-accent"
          >
            #{room.inviteCode}
          </button>
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-line bg-surface px-2 py-1 text-[10px] text-ink opacity-0 transition pointer-events-none group-hover:opacity-100">
            Copy invite link
          </span>
        </span>
      </div>
    </div>
  )
}
