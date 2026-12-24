import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, GraduationCap, ClipboardList, ShoppingBag, ArrowRight, UserRound, RefreshCw, Pencil } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const formatAmount = (value) => {
  const amount = Number(value)
  return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '—'
}

const isCompletedPurchase = (purchase) => ['completed', 'success', 'successful', 'paid']
  .includes(String(purchase?.payment_status || '').trim().toLowerCase())

const AccountProfile = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)
  const [purchases, setPurchases] = useState([])
  const [ebooks, setEbooks] = useState([])
  const [courses, setCourses] = useState([])
  const [testSeries, setTestSeries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [dataError, setDataError] = useState('')

  useEffect(() => {
    let active = true
    const loadDashboard = async () => {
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
      setEditingProfile(!currentUser.user_metadata?.full_name && !currentUser.user_metadata?.phone)

      try {
        const [{ data: purchaseRows, error: purchaseError }, { data: freeBooks, error: freeBooksError }, { data: examAccess, error: examAccessError }] = await Promise.all([
          supabase.from('purchases').select('*').eq('user_id', currentUser.id).order('purchased_at', { ascending: false }),
          supabase.from('ebooks').select('*').eq('is_free', true).eq('published', true),
          supabase.from('user_exam_access').select('*, examinations(id, title)').eq('user_id', currentUser.id).order('access_granted_at', { ascending: false })
        ])
        if (purchaseError) throw purchaseError
        if (freeBooksError) console.error('Error loading free ebooks for account library:', freeBooksError)
        if (examAccessError) console.error('Error loading examination access for account library:', examAccessError)
        const rows = purchaseRows || []
        const ebookIds = [...new Set(rows.map(row => row.ebook_id).filter(Boolean))]
        const courseIds = [...new Set(rows.map(row => row.course_id).filter(Boolean))]
        const bundleIds = [...new Set(rows.map(row => row.bundle_id).filter(Boolean))]
        const [ebookResult, courseResult, bundleResult] = await Promise.all([
          ebookIds.length ? supabase.from('ebooks').select('id, title, published, is_free').in('id', ebookIds) : Promise.resolve({ data: [], error: null }),
          courseIds.length ? supabase.from('courses').select('id, title, published').in('id', courseIds) : Promise.resolve({ data: [], error: null }),
          bundleIds.length ? supabase.from('exam_bundles').select('id, title').in('id', bundleIds) : Promise.resolve({ data: [], error: null })
        ])
        if (ebookResult.error) console.error('Error loading ebook details for account library:', ebookResult.error)
        if (courseResult.error) console.error('Error loading course details for account library:', courseResult.error)
        if (bundleResult.error) console.error('Error loading bundle details for account library:', bundleResult.error)
        if (!active) return

        const ebookById = new Map((ebookResult.data || []).map(item => [item.id, item]))
        const courseById = new Map((courseResult.data || []).map(item => [item.id, item]))
        const bundleById = new Map((bundleResult.data || []).map(item => [item.id, item]))
        const purchaseItems = rows.map(row => ({
          ...row,
          itemTitle: (row.ebook_id && ebookById.get(row.ebook_id)?.title) ||
            (row.course_id && courseById.get(row.course_id)?.title) ||
            (row.bundle_id && bundleById.get(row.bundle_id)?.title) ||
            (row.ebook_id ? 'E-book' : row.course_id ? 'Course' : row.bundle_id ? 'Examination bundle' : 'Purchase')
        }))
        setPurchases(purchaseItems)
        const ownedBooks = purchaseItems.filter(row => row.ebook_id && isCompletedPurchase(row) && ebookById.has(row.ebook_id))
          .map(row => ebookById.get(row.ebook_id))
        const allBooks = [...ownedBooks, ...(freeBooks || [])]
        setEbooks([...new Map(allBooks.map(item => [item.id, item])).values()])
        setCourses([...new Map(purchaseItems.filter(row => row.course_id && isCompletedPurchase(row) && courseById.has(row.course_id))
          .map(row => courseById.get(row.course_id)).filter(item => item.published !== false).map(item => [item.id, item])).values()])
        const bundleSeries = purchaseItems.filter(row => row.bundle_id && isCompletedPurchase(row) && bundleById.has(row.bundle_id))
          .map(row => ({ ...bundleById.get(row.bundle_id), itemHref: '/my-examination-papers', itemType: 'bundle' }))
        const individualExams = (examAccess || []).filter(row => row.examinations?.id).map(row => ({
          id: row.examinations.id,
          title: row.examinations.title,
          itemHref: `/examinations/${row.examinations.id}`,
          itemType: 'exam'
        }))
        setTestSeries([...new Map([...bundleSeries, ...individualExams].map(item => [`${item.itemType}-${item.id}`, item])).values()])
      } catch (loadError) {
        console.error('Error loading account dashboard:', loadError)
        if (active) setDataError('Some account information could not be loaded. Please try refreshing the page.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadDashboard()
    return () => { active = false }
  }, [navigate])

  const completedPurchases = useMemo(() => purchases.filter(isCompletedPurchase), [purchases])
  const purchasedEbookCount = useMemo(() => new Set(completedPurchases.map(purchase => purchase.ebook_id).filter(Boolean)).size, [completedPurchases])
  const purchasedCourseCount = useMemo(() => new Set(completedPurchases.map(purchase => purchase.course_id).filter(Boolean)).size, [completedPurchases])

  const saveProfile = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    const { data, error: updateError } = await supabase.auth.updateUser({
      data: { full_name: fullName.trim(), phone: phone.trim() }
    })
    if (updateError) setError(updateError.message)
    else {
      setUser(data.user)
      setFullName(data.user.user_metadata?.full_name || fullName.trim())
      setPhone(data.user.user_metadata?.phone || phone.trim())
      setMessage('Your profile was updated.')
      setEditingProfile(false)
    }
    setSaving(false)
  }

  if (loading) return <div className="container mx-auto px-4 py-12 text-gray-600">Loading your account…</div>

  const libraryCards = [
    { title: 'My e-books', count: ebooks.length, icon: BookOpen, href: '/my-books', items: ebooks, empty: 'Your e-books will appear here.' },
    { title: 'My courses', count: courses.length, icon: GraduationCap, href: '/my-courses', items: courses, empty: 'Your courses will appear here.' },
    { title: 'My test series', count: testSeries.length, icon: ClipboardList, href: '/purchased-exams', items: testSeries, empty: 'Your test series will appear here.' }
  ]

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-[#6246EA]">Account dashboard</p>
            <h1 className="text-3xl font-bold text-slate-900">Welcome{fullName.trim() ? `, ${fullName.trim().split(' ')[0]}` : ''}</h1>
            <p className="mt-2 text-slate-600">Manage your profile, learning library and purchases in one place.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            <ShoppingBag className="h-4 w-4 text-[#6246EA]" />
            <span><strong className="text-slate-900">{completedPurchases.length}</strong> completed purchases</span>
          </div>
        </header>

        {dataError && <div role="alert" className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"><span>{dataError}</span><button type="button" onClick={() => window.location.reload()} className="inline-flex shrink-0 items-center gap-1 font-semibold"><RefreshCw className="h-4 w-4" /> Refresh</button></div>}

        <section className="mb-8 grid gap-6 lg:grid-cols-[0.85fr_1.5fr]">
          <div className="rounded-2xl bg-gradient-to-br from-[#6246EA] to-[#3825A8] p-6 text-white shadow-sm">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15"><UserRound className="h-6 w-6" /></div>
            <h2 className="text-xl font-bold">Your profile</h2>
            <p className="mt-1 break-all text-sm text-white/80">{user?.email || ''}</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 p-3"><p className="text-xs text-white/75">E-books purchased</p><p className="mt-1 text-2xl font-bold">{purchasedEbookCount}</p></div>
              <div className="rounded-xl bg-white/10 p-3"><p className="text-xs text-white/75">Courses purchased</p><p className="mt-1 text-2xl font-bold">{purchasedCourseCount}</p></div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Profile details</h2>{!editingProfile && <button type="button" onClick={() => { setMessage(''); setError(''); setEditingProfile(true) }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-[#6246EA] hover:text-[#6246EA]"><Pencil className="h-4 w-4" /> Edit details</button>}</div>
            {message && <div role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>}
            {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            {editingProfile ? (
              <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="profile-email">Email address</label>
                  <input id="profile-email" type="email" value={user?.email || ''} readOnly className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-600" />
                  <p className="mt-1 text-xs text-gray-500">Email changes are not available here.</p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="profile-name">Full name</label>
                  <input id="profile-name" type="text" value={fullName} onChange={event => setFullName(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2.5" autoComplete="name" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="profile-phone">Phone</label>
                  <input id="profile-phone" type="tel" value={phone} onChange={event => setPhone(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2.5" autoComplete="tel" />
                </div>
                <div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={saving} className="rounded-lg bg-[#6246EA] px-5 py-2.5 font-semibold text-white transition hover:bg-[#5235D8] disabled:cursor-not-allowed disabled:opacity-60">{saving ? 'Saving…' : 'Save profile'}</button>{user?.user_metadata?.full_name || user?.user_metadata?.phone ? <button type="button" onClick={() => { setFullName(user.user_metadata?.full_name || ''); setPhone(user.user_metadata?.phone || ''); setEditingProfile(false); setError('') }} className="rounded-lg border border-slate-200 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50">Cancel</button> : null}</div>
              </form>
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full name</dt><dd className="mt-1 break-words font-medium text-slate-900">{fullName || 'Not provided'}</dd></div>
                <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</dt><dd className="mt-1 break-words font-medium text-slate-900">{phone || 'Not provided'}</dd></div>
                <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email address</dt><dd className="mt-1 break-all font-medium text-slate-900">{user?.email || '—'}</dd></div>
              </dl>
            )}
          </div>
        </section>

        <section className="mb-8">
          <div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-900">Your learning library</h2><p className="mt-1 text-sm text-slate-600">Access your e-books, courses and test series.</p></div></div>
          <div className="grid gap-4 md:grid-cols-3">
            {libraryCards.map(({ title, count, icon: Icon, href, items, empty }) => (
              <article key={title} className="flex min-h-52 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[#6246EA]"><Icon className="h-5 w-5" /></span><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">{count}</span></div>
                <h3 className="font-bold text-slate-900">{title}</h3>
                {items.length ? <ul className="mt-3 space-y-2">{items.slice(0, 3).map(item => <li key={item.id} className="truncate text-sm" title={item.title}><Link to={item.itemHref || href} className="text-slate-600 hover:text-[#6246EA] hover:underline">{item.title}</Link></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">{empty}</p>}
                <Link to={href} className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-[#6246EA] hover:underline">Open {title.toLowerCase()} <ArrowRight className="h-4 w-4" /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div><h2 className="text-xl font-bold text-slate-900">Purchase history</h2><p className="mt-1 text-sm text-slate-600">Your payments and order details.</p></div>
            <span className="text-sm text-slate-500">{purchases.length} {purchases.length === 1 ? 'purchase' : 'purchases'}</span>
          </div>
          {purchases.length === 0 ? <div className="px-6 py-10 text-center text-sm text-slate-500">No purchases found for this account yet.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-6 py-3 font-semibold">Item</th><th className="px-6 py-3 font-semibold">Date</th><th className="px-6 py-3 font-semibold">Amount</th><th className="px-6 py-3 font-semibold">Status</th><th className="px-6 py-3 font-semibold">Payment ID</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {purchases.slice(0, 10).map(purchase => <tr key={purchase.id} className="align-top"><td className="px-6 py-4 font-medium text-slate-900">{purchase.itemTitle}</td><td className="whitespace-nowrap px-6 py-4 text-slate-600">{formatDate(purchase.purchased_at || purchase.created_at)}</td><td className="whitespace-nowrap px-6 py-4 text-slate-700">{formatAmount(purchase.amount)}</td><td className="px-6 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${purchase.payment_status === 'completed' ? 'bg-green-50 text-green-700' : purchase.payment_status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{purchase.payment_status || 'unknown'}</span></td><td className="max-w-[180px] truncate px-6 py-4 font-mono text-xs text-slate-500" title={purchase.razorpay_payment_id || ''}>{purchase.razorpay_payment_id || '—'}</td></tr>)}
                </tbody>
              </table>
              {purchases.length > 10 && <p className="border-t border-slate-100 px-6 py-3 text-xs text-slate-500">Showing the 10 most recent purchases.</p>}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default AccountProfile
