export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null

  const pages = []
  const maxVisible = 5
  let start = Math.max(1, page - Math.floor(maxVisible / 2))
  let end = Math.min(totalPages, start + maxVisible - 1)
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1)

  for (let i = start; i <= end; i++) pages.push(i)

  const navBtn =
    'px-3 py-1.5 text-sm rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-hover hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition'

  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className={navBtn}
      >
        Prev
      </button>

      {start > 1 && (
        <>
          <button
            onClick={() => onPageChange(1)}
            className={navBtn}
          >
            1
          </button>
          {start > 2 && <span className="px-1 text-ink-faint">...</span>}
        </>
      )}

      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`px-3 py-1.5 text-sm rounded-lg border transition ${
            p === page
              ? 'border-accent bg-accent text-bg font-semibold'
              : 'border-line bg-surface text-ink-muted hover:bg-surface-hover hover:text-ink'
          }`}
        >
          {p}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-ink-faint">...</span>}
          <button
            onClick={() => onPageChange(totalPages)}
            className={navBtn}
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={navBtn}
      >
        Next
      </button>
    </div>
  )
}
