import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const productTypes = [
  { value: 'ebook', label: 'eBook', icon: BookOpen },
  { value: 'exam', label: 'Mock Test', icon: FileText },
  { value: 'course', label: 'Course', icon: ClipboardList },
]

const formatType = (type) => ({ ebook: 'eBook', exam: 'Mock Test', course: 'Course' }[type] || type)

const ManualProductAssignment = () => {
  const [userQuery, setUserQuery] = useState('')
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [userLoading, setUserLoading] = useState(false)
  const [productType, setProductType] = useState('ebook')
  const [products, setProducts] = useState([])
  const [productId, setProductId] = useState('')
  const [productsLoading, setProductsLoading] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => searchUsers(userQuery), 300)
    return () => clearTimeout(timer)
  }, [userQuery])

  useEffect(() => {
    loadProducts(productType)
  }, [productType])

  useEffect(() => {
    loadHistory()
  }, [])

  const searchUsers = async (query) => {
    const term = query.trim()
    if (!term) {
      setUsers([])
      return
    }

    setUserLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, phone, role')
      .or(`email.ilike.%${term}%,phone.ilike.%${term}%,full_name.ilike.%${term}%`)
      .order('full_name', { ascending: true })
      .limit(20)

    if (error) {
      console.error('User search failed:', error)
      showToast.error('Unable to search users')
      setUsers([])
    } else {
      setUsers(data || [])
    }
    setUserLoading(false)
  }

  const loadProducts = async (type) => {
    setProductsLoading(true)
    setProductId('')
    const table = type === 'ebook' ? 'ebooks' : type === 'exam' ? 'examinations' : 'courses'
    const { data, error } = await supabase
      .from(table)
      .select('id, title')
      .order('title', { ascending: true })

    if (error) {
      console.error('Product loading failed:', error)
      showToast.error(`Unable to load ${formatType(type)} products`)
      setProducts([])
    } else {
      setProducts(data || [])
    }
    setProductsLoading(false)
  }

  const loadHistory = async () => {
    setHistoryLoading(true)
    const { data, error } = await supabase
      .from('manual_product_assignments')
      .select('id, user_id, product_type, product_title, assigned_by, created_at')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      console.error('Assignment history failed:', error)
      showToast.error('Unable to load assignment history. Apply the SQL migration if needed.')
      setHistory([])
      setHistoryLoading(false)
      return
    }

    const ids = [...new Set((data || []).flatMap((item) => [item.user_id, item.assigned_by]).filter(Boolean))]
    let profiles = []
    if (ids.length) {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, email, full_name, phone')
        .in('id', ids)
      profiles = profileData || []
    }
    const profileMap = Object.fromEntries(profiles.map((profile) => [profile.id, profile]))
    setHistory((data || []).map((item) => ({
      ...item,
      user: profileMap[item.user_id],
      admin: profileMap[item.assigned_by],
    })))
    setHistoryLoading(false)
  }

  const handleAssign = async (event) => {
    event.preventDefault()
    if (!selectedUser || !productId) {
      showToast.error('Select a user and a product first')
      return
    }

    setAssigning(true)
    const { error } = await supabase.rpc('assign_manual_product', {
      p_user_id: selectedUser.id,
      p_product_type: productType,
      p_product_id: productId,
    })

    if (error) {
      console.error('Manual assignment failed:', error)
      const message = error.message?.includes('already')
        ? error.message
        : 'Assignment failed. Confirm the SQL migration has been applied.'
      showToast.error(message)
    } else {
      showToast.success(`${formatType(productType)} assigned successfully`)
      setProductId('')
      await loadHistory()
    }
    setAssigning(false)
  }

  const handleRemoveAssignment = async (assignment) => {
    const userLabel = assignment.user?.full_name || assignment.user?.email || 'this user'
    if (!window.confirm(`Remove ${formatType(assignment.product_type)} “${assignment.product_title}” from ${userLabel}?`)) return

    const { error } = await supabase
      .from('manual_product_assignments')
      .delete()
      .eq('id', assignment.id)

    if (error) {
      console.error('Manual assignment removal failed:', error)
      showToast.error('Unable to remove the assignment. Confirm the admin delete policy is enabled.')
      return
    }

    showToast.success('Assignment removed successfully')
    await loadHistory()
  }

  const chooseUser = (user) => {
    setSelectedUser(user)
    setUserQuery(user.email || user.phone || user.full_name || '')
    setUsers([])
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-purple-100 text-purple-700"><ShieldCheck className="w-6 h-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manual Product Assignment</h1>
            <p className="text-gray-600">Grant an eBook, Mock Test, or Course when an automatic purchase assignment needs correction.</p>
          </div>
        </div>
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(360px,1fr)] gap-6">
        <form onSubmit={handleAssign} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Assign a product</h2>
            <p className="text-sm text-gray-500 mt-1">Access is granted immediately after a successful assignment.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Find user by email or phone</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={userQuery}
                onChange={(event) => { setUserQuery(event.target.value); setSelectedUser(null) }}
                placeholder="Search email, phone, or name..."
                className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
              {userLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 animate-spin text-purple-600" />}
            </div>
            {users.length > 0 && (
              <div className="border border-gray-200 rounded-lg divide-y max-h-56 overflow-y-auto shadow-sm">
                {users.map((user) => (
                  <button type="button" key={user.id} onClick={() => chooseUser(user)} className="w-full text-left p-3 hover:bg-purple-50 transition">
                    <div className="font-medium text-gray-900">{user.full_name || 'No name'}</div>
                    <div className="text-sm text-gray-600">{user.email || 'No email'}{user.phone ? ` • ${user.phone}` : ''}</div>
                  </button>
                ))}
              </div>
            )}
            {selectedUser && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                <div className="min-w-0"><div className="font-medium text-green-900">{selectedUser.full_name || 'Selected user'}</div><div className="text-sm text-green-800 break-words">{selectedUser.email}{selectedUser.phone ? ` • ${selectedUser.phone}` : ''}</div></div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Product type</label>
            <div className="grid grid-cols-3 gap-2">
              {productTypes.map(({ value, label, icon: Icon }) => (
                <button type="button" key={value} onClick={() => setProductType(value)} className={`flex flex-col items-center gap-2 p-3 rounded-lg border text-sm font-medium transition ${productType === value ? 'border-purple-600 bg-purple-50 text-purple-700 ring-1 ring-purple-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                  <Icon className="w-5 h-5" />{label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="product" className="text-sm font-medium text-gray-700">Select product</label>
            <select id="product" value={productId} onChange={(event) => setProductId(event.target.value)} disabled={productsLoading} className="w-full px-3 py-3 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100">
              <option value="">{productsLoading ? 'Loading products...' : `Select a ${formatType(productType)}`}</option>
              {products.map((product) => <option key={product.id} value={product.id}>{product.title}</option>)}
            </select>
          </div>

          <div className="flex gap-3 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-800"><AlertCircle className="w-5 h-5 flex-shrink-0" /><p>Duplicate assignments are blocked. Existing paid access is also detected before anything is changed.</p></div>
          <button type="submit" disabled={assigning || !selectedUser || !productId} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-purple-600 text-white font-semibold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition">
            {assigning ? <><Loader2 className="w-5 h-5 animate-spin" />Assigning...</> : <><ShieldCheck className="w-5 h-5" />Assign Product</>}
          </button>
        </form>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <div className="flex items-center gap-3 mb-5"><Users className="w-6 h-6 text-purple-600" /><div><h2 className="text-lg font-semibold text-gray-900">Assignment history</h2><p className="text-sm text-gray-500">Latest manual grants</p></div></div>
          {historyLoading ? <div className="py-10 text-center text-gray-500"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />Loading history...</div> : history.length === 0 ? <div className="py-10 text-center text-gray-500"><UserRound className="w-10 h-10 mx-auto mb-2 text-gray-300" /><p>No manual assignments yet.</p></div> : <div className="space-y-3 max-h-[570px] overflow-y-auto pr-1">{history.map((item) => <div key={item.id} className="p-3 rounded-lg border border-gray-200"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-medium text-gray-900 truncate">{item.product_title}</p><p className="text-sm text-gray-600">{item.user?.full_name || item.user?.email || 'Unknown user'}</p><p className="text-xs text-gray-500 break-words">{item.user?.email || item.user?.phone || ''}</p></div><div className="flex items-center gap-2 flex-shrink-0"><span className="px-2 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium whitespace-nowrap">{formatType(item.product_type)}</span><button type="button" onClick={() => handleRemoveAssignment(item)} className="p-1.5 rounded-md text-red-600 hover:bg-red-50" title="Remove assignment" aria-label={`Remove ${item.product_title} assignment`}><Trash2 className="w-4 h-4" /></button></div></div><div className="mt-2 text-xs text-gray-500">Assigned by {item.admin?.full_name || item.admin?.email || 'Admin'} · {new Date(item.created_at).toLocaleString('en-IN')}</div></div>)}</div>}
        </div>
      </div>
    </div>
  )
}

export default ManualProductAssignment
