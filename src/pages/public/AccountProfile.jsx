import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

const AccountProfile = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadProfile = async () => {
      const { data, error: userError } = await supabase.auth.getUser()
      if (!active) return
      if (userError || !data.user) {
        navigate('/login', { replace: true })
        return
      }
      const currentUser = data.user
      setUser(currentUser)
      setFullName(currentUser.user_metadata?.full_name || '')
      setPhone(currentUser.user_metadata?.phone || '')
      setLoading(false)
    }
    loadProfile()
    return () => { active = false }
  }, [navigate])

  const saveProfile = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    const { data, error: updateError } = await supabase.auth.updateUser({
      data: { full_name: fullName.trim(), phone: phone.trim() }
    })
    if (updateError) {
      setError(updateError.message)
    } else {
      setUser(data.user)
      setMessage('Your profile was updated.')
    }
    setSaving(false)
  }

  if (loading) return <div className="container mx-auto px-4 py-12">Loading profile…</div>

  return (
    <main className="container mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="mb-2 text-2xl font-bold text-navy">My Profile</h1>
        <p className="mb-6 text-sm text-gray-600">View and update the details for your signed-in account.</p>
        {message && <div role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>}
        {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <form onSubmit={saveProfile} className="space-y-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="profile-email">Email address</label>
            <input id="profile-email" type="email" value={user?.email || ''} readOnly className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-gray-600" />
            <p className="mt-1 text-xs text-gray-500">Email changes are not available on this page.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="profile-name">Full name</label>
            <input id="profile-name" type="text" value={fullName} onChange={event => setFullName(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2" autoComplete="name" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="profile-phone">Phone</label>
            <input id="profile-phone" type="tel" value={phone} onChange={event => setPhone(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2" autoComplete="tel" />
          </div>
          <button type="submit" disabled={saving} className="rounded-lg bg-[#6246EA] px-5 py-2.5 font-semibold text-white hover:bg-[#5235D8] disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default AccountProfile
