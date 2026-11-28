import { useState, type FormEvent } from 'react'

interface AuthScreenProps {
  onAuth: (mode: 'login' | 'signup', email: string, password: string, name: string) => Promise<void>
}

export default function AuthScreen({ onAuth }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onAuth(mode, email, password, name)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-backdrop" />
      <header className="auth-header">
        <div className="brand brand--large">NETFLIX<span className="brand-dot">.</span></div>
      </header>

      <main className="auth-card">
        <h1>{mode === 'login' ? 'Sign in' : 'Create your account'}</h1>
        <p className="auth-subtitle">
          {mode === 'login'
            ? 'Welcome back. Pick up right where you left off.'
            : 'Start watching in under a minute. No credit card needed.'}
        </p>

        <form onSubmit={submit} className="auth-form">
          {mode === 'signup' && (
            <label className="field">
              <span>Profile name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                maxLength={24}
                required
              />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" className="btn btn--primary btn--wide" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Sign up'}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <button
          type="button"
          className="btn btn--ghost btn--wide"
          onClick={() => {
            setMode('login')
            setEmail('demo@netflix.local')
            setPassword('demo123')
            setError('')
          }}
        >
          Use demo account
        </button>

        <p className="auth-switch">
          {mode === 'login' ? 'New to Netflix Clone?' : 'Already have an account?'}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login')
              setError('')
            }}
          >
            {mode === 'login' ? 'Sign up now' : 'Sign in'}
          </button>
        </p>
        <p className="auth-hint">Demo: demo@netflix.local / demo123</p>
      </main>

      <footer className="auth-footer">
        <span>This is a demo project, not affiliated with Netflix.</span>
      </footer>
    </div>
  )
}
