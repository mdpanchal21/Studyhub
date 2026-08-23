import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPassword) {
      toast.error("Passwords don't match")
      return
    }
    setLoading(true)
    try {
      await authAPI.resetPassword(token, password)
      setDone(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <div className="w-full max-w-sm text-center">
          <p className="tab-label text-ink-muted">Password reset</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink">Invalid link</h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            This password reset link is missing or incomplete. Request a new one from the sign-in
            page.
          </p>
          <Link to="/auth" className="btn-primary mt-8 inline-block w-full text-center">
            Go to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-6">
      <div className="w-full max-w-sm text-center">
        {!done ? (
          <>
            <p className="tab-label text-ink-muted">Password reset</p>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">Choose a new password</h1>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-ink">
                  New password
                </label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="confirm" className="block text-sm font-medium text-ink">
                  Confirm new password
                </label>
                <input
                  id="confirm"
                  type="password"
                  className="input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="tab-label text-ink-muted">All done</p>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">Password updated</h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              Your password has been changed. Sign in with your new password.
            </p>
            <Link to="/auth" className="btn-primary mt-6 inline-block w-full text-center">
              Go to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
