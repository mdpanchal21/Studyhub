export default function TypingIndicator({ users }) {
  if (!users?.length) return null
  const names = users.map((u) => u.name)
  const text = names.length === 1
    ? `${names[0]} is typing...`
    : `${names.length} people are typing...`
  return (
    <div className="px-4 py-1 text-xs text-ink-faint italic flex items-center gap-1.5">
      <span className="flex gap-0.5">
        {[0, 150, 300].map((d) => (
          <span
            key={d}
            className="w-1 h-1 rounded-full bg-accent animate-bounce"
            style={{ animationDelay: `${d}ms` }}
          />
        ))}
      </span>
      {text}
    </div>
  )
}
