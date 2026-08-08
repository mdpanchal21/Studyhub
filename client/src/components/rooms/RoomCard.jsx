import toast from 'react-hot-toast'

export default function RoomCard({ room, isMember = false, isOwner = false, pinned = false, onClick, onLeave, onPin }) {
  const copyInvite = (e) => {
    e.stopPropagation()
    navigator.clipboard.writeText(`${window.location.origin}/join/${room.inviteCode}`)
    toast.success('Invite link copied!')
  }

  return (
    <div
      onClick={onClick}
      className="card-edge group grow basis-full cursor-pointer rounded-sm border border-line bg-bg p-4 transition-colors hover:border-accent md:basis-[calc(50%-0.5rem)] xl:basis-[calc(33.333%-0.667rem)]"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="tab-label text-ink-muted">
          {room.subject || room.topic || 'General'}
        </span>
        {isMember ? (
          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <span className="rounded-sm bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
                Admin
              </span>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation()
                onPin?.()
              }}
              className={`p-1 rounded-sm transition hover:text-accent ${
                pinned ? 'text-accent' : 'text-ink-faint'
              }`}
              title={pinned ? 'Unpin' : 'Pin'}
            >
              <svg className="h-4 w-4" fill={pinned ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
              </svg>
            </button>
            {!isOwner && onLeave && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onLeave()
                }}
                className="text-xs text-ink-faint transition hover:text-danger"
              >
                Leave
              </button>
            )}
          </div>
        ) : (
          <span className="rounded-sm bg-surface-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
            Preview
          </span>
        )}
      </div>
      <h3 className="mt-3 font-display text-lg font-bold text-ink group-hover:text-accent">
        {room.name}
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
        {room.description || 'No description'}
      </p>
      <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        {room.memberCount ?? room.members?.length ?? 0} members
        {isMember && room.inviteCode && (
          <button
            onClick={copyInvite}
            className="ml-auto font-mono text-ink-faint transition hover:text-accent"
          >
            {room.inviteCode}
          </button>
        )}
      </div>
    </div>
  )
}
