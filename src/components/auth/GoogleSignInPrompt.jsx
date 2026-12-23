import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const NOTICE_STORAGE_KEY = 'fso-migrated-users-google-notice-started-at'
const NOTICE_DURATION_MS = 30 * 24 * 60 * 60 * 1000

const GoogleMark = () => (
  <svg aria-hidden="true" viewBox="0 0 48 48" className="w-5 h-5">
    <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
    <path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
    <path fill="#4CAF50" d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6l6.8-5.3Z" />
    <path fill="#1976D2" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.8 15.2l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
  </svg>
)

const GoogleSignInPrompt = ({ compact = false, onError }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showNotice, setShowNotice] = useState(false)

  useEffect(() => {
    try {
      const now = Date.now()
      const savedStart = Number(window.localStorage.getItem(NOTICE_STORAGE_KEY))
      const startedAt = Number.isFinite(savedStart) && savedStart > 0 ? savedStart : now
      if (!savedStart) window.localStorage.setItem(NOTICE_STORAGE_KEY, String(startedAt))
      setShowNotice(now - startedAt < NOTICE_DURATION_MS)
    } catch {
      // Continue to show the notice for this visit if browser storage is unavailable.
      setShowNotice(true)
    }
  }, [])

  const handleGoogleSignIn = async () => {
    setLoading(true)
    setError('')
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/` }
      })
      if (authError) throw authError
    } catch (authError) {
      const message = authError?.message || 'Unable to continue with Google. Please try again.'
      setError(message)
      onError?.(message)
      setLoading(false)
    }
  }

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {showNotice && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status">
          <strong>Already a user of this website?</strong>{' '}
          Continue with Google using the same email to access your existing account.
        </div>
      )}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="flex w-full items-center justify-center gap-3 rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <GoogleMark />
        {loading ? 'Connecting to Google...' : 'Continue with Google'}
      </button>
      {error && !onError && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </div>
  )
}

export default GoogleSignInPrompt
