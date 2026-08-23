import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authAPI } from '../services/api'

export default function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('verifying')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const token = searchParams.get('token')
    if (!token) {
      setStatus('error')
      setMessage('No verification token found in the link.')
      return
    }
    authAPI
      .verifyEmail(token)
      .then((res) => {
        setStatus('success')
        setMessage(res.data.message)
      })
      .catch((err) => {
        setStatus('error')
        setMessage(err.response?.data?.message || 'Verification failed. Please try again.')
      })
  }, [searchParams])

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-6">
      <div className="w-full max-w-sm text-center">
        <p className="tab-label text-ink-muted">Email verification</p>

        {status === 'verifying' && (
          <>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">Verifying…</h1>
            <p className="mt-4 text-sm text-ink-muted">Please wait a moment.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">Email verified</h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{message}</p>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">
              Verification failed
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{message}</p>
          </>
        )}

        <Link to="/auth" className="btn-primary mt-8 inline-block w-full text-center">
          Go to sign in
        </Link>
      </div>
    </div>
  )
}
