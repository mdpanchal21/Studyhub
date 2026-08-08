import { Link } from 'react-router-dom'

const BookIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
)

const features = [
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    title: 'Study rooms',
    body: 'Live chat, shared files, video sessions and a doubt board per subject.',
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
    title: 'Flashcards',
    body: 'Generate decks from a topic or write your own, then review them anywhere.',
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z" />
      </svg>
    ),
    title: 'AI study buddy',
    body: 'Ask anything, get doubts explained and turn topics into practice quizzes.',
  },
  {
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 0 1 3 16.382V5.618a1 1 0 0 1 1.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0 0 21 18.382V7.618a1 1 0 0 0-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
    title: 'Roadmaps',
    body: 'A week-by-week plan built around what you are actually studying.',
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-accent text-bg">
              {BookIcon}
            </div>
            <span className="font-display text-sm font-bold text-ink">StudyHub</span>
          </div>
          <Link to="/auth" className="btn-primary btn-sm">
            Sign in
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-16 md:py-24">
        <p className="tab-label text-ink-muted">Collaborative study archive</p>
        <h1 className="mt-4 max-w-2xl font-display text-4xl leading-[1.05] font-bold text-ink md:text-6xl">
          Study together.
          <br />
          Keep every note.
        </h1>
        <p className="mt-5 max-w-xl text-base text-ink-muted">
          StudyHub gives your group one calm workspace: rooms for each subject, files
          and doubts in one place, and AI that turns it into flashcards, quizzes and a
          plan.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/auth" className="btn-primary">
            Get started free
          </Link>
          <Link to="/auth" className="btn-secondary">
            Open workspace
          </Link>
        </div>
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-5xl gap-px bg-line sm:grid-cols-2">
          {features.map((f) => (
            <article key={f.title} className="bg-surface p-6 md:p-8">
              <span className="text-accent">{f.icon}</span>
              <h2 className="mt-4 font-display text-lg font-bold text-ink">{f.title}</h2>
              <p className="mt-2 text-sm text-ink-muted">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl px-5 py-8">
          <p className="tab-label text-ink-muted">StudyHub — built for study groups</p>
        </div>
      </footer>
    </div>
  )
}
