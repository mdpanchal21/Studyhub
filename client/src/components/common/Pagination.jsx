import { useState, useRef, useEffect } from 'react'

export default function Pagination({
  page,
  totalPages,
  onPageChange,
  alwaysShow = false,
  pageSize,
  onPageSizeChange,
}) {
  const [sizeOpen, setSizeOpen] = useState(false)
  const sizeRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (sizeRef.current && !sizeRef.current.contains(e.target)) setSizeOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  if (!alwaysShow && totalPages <= 1) return null

  const pages = []
  const maxVisible = 5
  let start = Math.max(1, page - Math.floor(maxVisible / 2))
  let end = Math.min(totalPages, start + maxVisible - 1)
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1)

  for (let i = start; i <= end; i++) pages.push(i)

  const navBtn =
    'px-3 py-1.5 text-sm rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-hover hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition'

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-1">
      {pageSize && onPageSizeChange && (
        <div className="mr-3 flex items-center gap-2">
          <span className="text-sm text-ink-faint">Show</span>
          <div ref={sizeRef} className="relative">
            <button
              type="button"
              onClick={() => setSizeOpen((v) => !v)}
              className="flex items-center gap-1.5 px-2 py-1.5 text-sm rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-hover focus:outline-none focus:border-accent transition"
            >
              {pageSize}
              <svg className={`h-3.5 w-3.5 transition ${sizeOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {sizeOpen && (
              <div className="absolute bottom-full mb-1 left-0 z-50 overflow-hidden rounded-lg border border-line bg-surface shadow-lg">
                {[12, 24, 48, 96].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      onPageSizeChange(n)
                      setSizeOpen(false)
                    }}
                    className={`block w-full px-3 py-1.5 text-left text-sm transition hover:bg-surface-hover hover:text-ink ${
                      n === pageSize ? 'font-semibold text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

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
