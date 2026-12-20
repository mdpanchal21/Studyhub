import { useState, useEffect } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'

const BookIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
)

export default function Auth() {
  const { login, register, oauthLogin } = useAuth()

  const [isLogin, setIsLogin] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [pendingVerify, setPendingVerify] = useState(null)
  const [needsVerification, setNeedsVerification] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    if (token) {
      window.history.replaceState({}, '', '/auth')
      oauthLogin(token).catch(() => {
        toast.error('OAuth login failed')
        localStorage.removeItem('token')
      })
    }
  }, [oauthLogin])

  const resetAll = () => {
    setForm({ name: '', email: '', password: '' })
    setNeedsVerification(false)
    setPendingVerify(null)
    setIsForgotPassword(false)
    setForgotSent(false)
    setForgotEmail('')
    setShowPassword(false)
  }

  const toggleMode = () => {
    setIsLogin(!isLogin)
    resetAll()
  }

  const handleResend = async () => {
    setResendLoading(true)
    try {
      await authAPI.resendVerification(pendingVerify || form.email)
      toast.success('Verification link sent')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend email')
    } finally {
      setResendLoading(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    setForgotLoading(true)
    try {
      await authAPI.forgotPassword(forgotEmail)
      setForgotSent(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong')
    } finally {
      setForgotLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (isLogin) {
        await login(form.email, form.password)
        toast.success('Logged in!')
      } else {
        const data = await register(form.name, form.email, form.password)
        setPendingVerify(data.email || form.email)
      }
    } catch (err) {
      if (err.response?.status === 403 && err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true)
        toast.error('Please verify your email first')
      } else {
        toast.error(err.response?.data?.message || 'Something went wrong')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">

      {/* LEFT / BRAND PANEL */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 md:flex">

        <div className="relative z-20 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-accent text-bg">
            {BookIcon}
          </div>
          <span className="font-display text-sm font-bold text-ink">StudyHub</span>
        </div>

        <div className="relative z-20 ruled-paper rounded-sm p-6">
          <p className="font-display text-3xl font-bold leading-tight text-ink">
            Every note,
            <br />
            every doubt,
            <br />
            one archive.
          </p>
          <p className="mt-4 max-w-sm text-sm text-ink-muted">
            Rooms, files, flashcards, quizzes and roadmaps for your study group.
          </p>
        </div>

        <p className="relative z-20 tab-label text-ink-muted">Collaborative study workspace</p>

        <img
          src="/study-desk.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-[-28vw] z-0 w-[100%] max-w-[680px] opacity-70 select-none"
        />
      </div>

      {/* RIGHT / FORM PANEL */}
      <div className="flex items-center justify-center bg-bg p-6">

        {/* EMAIL VERIFICATION SCREEN */}
        {pendingVerify ? (
          <div className="w-full max-w-sm text-center">
            <p className="tab-label text-ink-muted">Almost there</p>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">Check your inbox</h1>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              We sent a verification link to{' '}
              <span className="font-medium text-ink">{pendingVerify}</span>.
              Click it to activate your account. The link expires in 24 hours.
            </p>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendLoading}
              className="btn-primary mt-6 w-full"
            >
              {resendLoading ? 'Sending…' : 'Resend verification email'}
            </button>
            <button
              type="button"
              onClick={() => setPendingVerify(null)}
              className="mt-4 w-full text-center text-sm text-ink-muted transition-colors hover:text-ink"
            >
              Back to sign in
            </button>
          </div>

        /* FORGOT PASSWORD FORM */
        ) : isForgotPassword ? (
          <div className="w-full max-w-sm text-center">
            {!forgotSent ? (
              <>
                <p className="tab-label text-ink-muted">Password help</p>
                <h1 className="mt-2 font-display text-2xl font-bold text-ink">Forgot your password?</h1>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                  Enter the email you registered with and we&apos;ll send you a reset link.
                </p>
                <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4 text-left">
                  <div className="space-y-1.5">
                    <label htmlFor="forgot-email" className="block text-sm font-medium text-ink">Email</label>
                    <input
                      id="forgot-email"
                      type="email"
                      className="input transition-all duration-200 focus:ring-2 focus:ring-accent/20"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" disabled={forgotLoading} className="btn-primary w-full">
                    {forgotLoading ? 'Sending…' : 'Send reset link'}
                  </button>
                </form>
              </>
            ) : (
              <>
                <p className="tab-label text-ink-muted">Check your inbox</p>
                <h1 className="mt-2 font-display text-2xl font-bold text-ink">Reset link sent</h1>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                  If an account exists for{' '}
                  <span className="font-medium text-ink">{forgotEmail}</span>, a password reset link
                  is on its way. It expires in 30 minutes.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false)
                setForgotSent(false)
                setForgotEmail('')
              }}
              className="mt-6 w-full text-center text-sm text-ink-muted transition-colors hover:text-ink"
            >
              Back to sign in
            </button>
          </div>

        /* LOGIN / REGISTER FORM */
        ) : (
          <form onSubmit={handleSubmit} className="w-full max-w-sm">

            <p className="tab-label text-ink-muted">
              {isLogin ? 'Welcome back' : 'New here'}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink">
              {isLogin ? 'Sign in to StudyHub' : 'Create your account'}
            </h1>

            {needsVerification && (
              <div className="mt-6 rounded-sm border border-line bg-surface p-3 text-sm leading-relaxed text-ink-muted">
                Your email isn&apos;t verified yet. Check your inbox, or{' '}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendLoading}
                  className="font-medium text-accent transition-colors hover:underline"
                >
                  {resendLoading ? 'sending…' : 'resend the verification link'}
                </button>.
              </div>
            )}

            <div className="mt-6 space-y-4">

              {!isLogin && (
                <div className="space-y-1.5">
                  <label htmlFor="name" className="block text-sm font-medium text-ink">Name</label>
                  <input
                    id="name"
                    type="text"
                    className="input transition-all duration-200 focus:ring-2 focus:ring-accent/20"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium text-ink">Email</label>
                <input
                  id="email"
                  type="email"
                  className="input transition-all duration-200 focus:ring-2 focus:ring-accent/20"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-ink">Password</label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="text-xs font-medium text-accent transition-all duration-200 hover:underline hover:underline-offset-4"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input pr-10 transition-all duration-200 focus:ring-2 focus:ring-accent/20"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

            </div>

            <button type="submit" disabled={loading} className="btn-primary mt-6 w-full">
              {loading ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
            </button>

            <button
              type="button"
              onClick={toggleMode}
              className="mx-auto mt-5 flex items-center justify-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
            >
              <span>{isLogin ? 'New to StudyHub?' : 'Already have an account?'}</span>
              <span className="font-medium text-accent">{isLogin ? 'Create an account' : 'Sign in'}</span>
              {isLogin && <span className="text-accent">→</span>}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-line" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-bg px-3 text-ink-faint">or continue with</span>
              </div>
            </div>

            <a
              href={import.meta.env.DEV ? '/api/auth/google' : `${import.meta.env.VITE_API_URL || ''}/api/auth/google`}
              className="flex w-full items-center justify-center gap-3 rounded-sm border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink transition-all duration-200 hover:-translate-y-0.5 hover:bg-surface-soft hover:shadow-sm"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </a>

          </form>
        )}

      </div>

    </div>
  )
}
