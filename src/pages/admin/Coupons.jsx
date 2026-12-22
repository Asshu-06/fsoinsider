import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Eye, Loader, TrendingUp, Users, Calendar, Tag } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const Coupons = () => {
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showStatsModal, setShowStatsModal] = useState(false)
  const [selectedCoupon, setSelectedCoupon] = useState(null)
  const [stats, setStats] = useState(null)
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '',
    usage_limit_type: 'unlimited',
    max_uses: '',
    valid_from: new Date().toISOString().slice(0, 16),
    valid_until: '',
    applicable_to: 'all',
    min_purchase_amount: 0,
    max_discount_amount: '',
    is_active: true
  })

  useEffect(() => {
    fetchCoupons()
  }, [])

  const fetchCoupons = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setCoupons(data || [])
    } catch (error) {
      console.error('Error fetching coupons:', error)
      showToast.error('Failed to load coupons')
    } finally {
      setLoading(false)
    }
  }

  const fetchCouponStats = async (couponId) => {
    try {
      const { data, error } = await supabase
        .rpc('get_coupon_stats', { p_coupon_id: couponId })

      if (error) throw error
      setStats(data)
      setShowStatsModal(true)
    } catch (error) {
      console.error('Error fetching stats:', error)
      showToast.error('Failed to load coupon statistics')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      // Validate
      if (!formData.code || !formData.discount_value || !formData.valid_until) {
        showToast.error('Please fill all required fields')
        return
      }

      if (formData.usage_limit_type === 'limited' && !formData.max_uses) {
        showToast.error('Please specify maximum number of uses')
        return
      }

      const couponData = {
        ...formData,
        code: formData.code.toUpperCase(),
        discount_value: parseFloat(formData.discount_value),
        max_uses: formData.usage_limit_type === 'limited' ? parseInt(formData.max_uses) : null,
        min_purchase_amount: parseFloat(formData.min_purchase_amount) || 0,
        max_discount_amount: formData.max_discount_amount ? parseFloat(formData.max_discount_amount) : null
      }

      if (selectedCoupon) {
        // Update
        const { error } = await supabase
          .from('coupons')
          .update(couponData)
          .eq('id', selectedCoupon.id)

        if (error) throw error
        showToast.success('Coupon updated successfully')
      } else {
        // Create
        const { error } = await supabase
          .from('coupons')
          .insert([couponData])

        if (error) throw error
        showToast.success('Coupon created successfully')
      }

      setShowModal(false)
      resetForm()
      fetchCoupons()
    } catch (error) {
      console.error('Error saving coupon:', error)
      console.error('Error details:', error.message, error.code, error.details)
      if (error.code === '23505') {
        showToast.error('Coupon code already exists')
      } else {
        showToast.error(`Failed to save coupon: ${error.message || 'Unknown error'}`)
      }
    }
  }

  const handleEdit = (coupon) => {
    setSelectedCoupon(coupon)
    setFormData({
      code: coupon.code,
      description: coupon.description || '',
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value.toString(),
      usage_limit_type: coupon.usage_limit_type,
      max_uses: coupon.max_uses?.toString() || '',
      valid_from: new Date(coupon.valid_from).toISOString().slice(0, 16),
      valid_until: new Date(coupon.valid_until).toISOString().slice(0, 16),
      applicable_to: coupon.applicable_to,
      min_purchase_amount: coupon.min_purchase_amount,
      max_discount_amount: coupon.max_discount_amount?.toString() || '',
      is_active: coupon.is_active
    })
    setShowModal(true)
  }

  const handleDelete = async (couponId) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return

    try {
      const { error } = await supabase
        .from('coupons')
        .delete()
        .eq('id', couponId)

      if (error) throw error
      showToast.success('Coupon deleted successfully')
      fetchCoupons()
    } catch (error) {
      console.error('Error deleting coupon:', error)
      showToast.error('Failed to delete coupon')
    }
  }

  const toggleActive = async (coupon) => {
    try {
      const { error } = await supabase
        .from('coupons')
        .update({ is_active: !coupon.is_active })
        .eq('id', coupon.id)

      if (error) throw error
      showToast.success(`Coupon ${!coupon.is_active ? 'activated' : 'deactivated'}`)
      fetchCoupons()
    } catch (error) {
      console.error('Error toggling coupon:', error)
      showToast.error('Failed to update coupon status')
    }
  }

  const resetForm = () => {
    setSelectedCoupon(null)
    setFormData({
      code: '',
      description: '',
      discount_type: 'percentage',
      discount_value: '',
      usage_limit_type: 'unlimited',
      max_uses: '',
      valid_from: new Date().toISOString().slice(0, 16),
      valid_until: '',
      applicable_to: 'all',
      min_purchase_amount: 0,
      max_discount_amount: '',
      is_active: true
    })
  }

  const isExpired = (validUntil) => new Date(validUntil) < new Date()
  const isActive = (validFrom, validUntil) => {
    const now = new Date()
    return new Date(validFrom) <= now && new Date(validUntil) >= now
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Coupon Management</h1>
          <p className="text-gray-600 mt-1">Create and manage discount codes</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          Create Coupon
        </button>
      </div>

      {/* Coupons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((coupon) => (
          <div
            key={coupon.id}
            className={`bg-white rounded-lg shadow p-6 border-l-4 ${
              !coupon.is_active
                ? 'border-gray-400 opacity-60'
                : isExpired(coupon.valid_until)
                ? 'border-red-500'
                : isActive(coupon.valid_from, coupon.valid_until)
                ? 'border-green-500'
                : 'border-yellow-500'
            }`}
          >
            {/* Code Header */}
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-bold text-gray-900">{coupon.code}</h3>
                </div>
                <p className="text-sm text-gray-600 mt-1">{coupon.description}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => toggleActive(coupon)}
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    coupon.is_active
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {coupon.is_active ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>

            {/* Discount Info */}
            <div className="bg-blue-50 rounded-lg p-3 mb-3">
              <p className="text-2xl font-bold text-blue-600">
                {coupon.discount_type === 'percentage'
                  ? `${coupon.discount_value}% OFF`
                  : `₹${coupon.discount_value} OFF`}
              </p>
              {coupon.max_discount_amount && (
                <p className="text-xs text-gray-600 mt-1">Max discount: ₹{coupon.discount_amount}</p>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="bg-gray-50 rounded p-2">
                <p className="text-xs text-gray-600">Usage</p>
                <p className="font-semibold text-sm">
                  {coupon.current_uses}/{coupon.usage_limit_type === 'unlimited' ? '∞' : coupon.max_uses}
                </p>
              </div>
              <div className="bg-gray-50 rounded p-2">
                <p className="text-xs text-gray-600">Applies To</p>
                <p className="font-semibold text-sm capitalize">{coupon.applicable_to}</p>
              </div>
            </div>

            {/* Validity */}
            <div className="text-xs text-gray-600 mb-3">
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>Valid until: {new Date(coupon.valid_until).toLocaleDateString()}</span>
              </div>
              {coupon.min_purchase_amount > 0 && (
                <p className="mt-1">Min purchase: ₹{coupon.min_purchase_amount}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchCouponStats(coupon.id)}
                className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-purple-50 text-purple-600 rounded hover:bg-purple-100 transition text-sm"
              >
                <TrendingUp className="w-4 h-4" />
                Stats
              </button>
              <button
                onClick={() => handleEdit(coupon)}
                className="flex items-center justify-center p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(coupon.id)}
                className="flex items-center justify-center p-2 bg-red-50 text-red-600 rounded hover:bg-red-100 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {coupons.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg">
          <Tag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No coupons created yet</p>
          <p className="text-sm text-gray-500 mt-1">Create your first coupon to get started</p>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                {selectedCoupon ? 'Edit Coupon' : 'Create New Coupon'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Code */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="e.g., WELCOME10"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Brief description of the coupon"
                    rows="2"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Discount Type & Value */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Discount Type *</label>
                    <select
                      value={formData.discount_type}
                      onChange={(e) => setFormData({ ...formData, discount_type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="amount">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">
                      Discount Value *
                    </label>
                    <input
                      type="number"
                      value={formData.discount_value}
                      onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                      placeholder={formData.discount_type === 'percentage' ? '10' : '100'}
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                {/* Max Discount (for percentage) */}
                {formData.discount_type === 'percentage' && (
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">
                      Max Discount Amount (₹) - Optional
                    </label>
                    <input
                      type="number"
                      value={formData.max_discount_amount}
                      onChange={(e) => setFormData({ ...formData, max_discount_amount: e.target.value })}
                      placeholder="e.g., 500"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">Cap the maximum discount amount</p>
                  </div>
                )}

                {/* Usage Limit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Usage Limit *</label>
                    <select
                      value={formData.usage_limit_type}
                      onChange={(e) => setFormData({ ...formData, usage_limit_type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="unlimited">Unlimited</option>
                      <option value="limited">Limited</option>
                    </select>
                  </div>
                  {formData.usage_limit_type === 'limited' && (
                    <div>
                      <label className="block text-gray-700 font-medium mb-2">Max Uses *</label>
                      <input
                        type="number"
                        value={formData.max_uses}
                        onChange={(e) => setFormData({ ...formData, max_uses: e.target.value })}
                        placeholder="e.g., 100"
                        min="1"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  )}
                </div>

                {/* Validity */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Valid From *</label>
                    <input
                      type="datetime-local"
                      value={formData.valid_from}
                      onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-medium mb-2">Valid Until *</label>
                    <input
                      type="datetime-local"
                      value={formData.valid_until}
                      onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                {/* Applicable To */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2">Applies To *</label>
                  <select
                    value={formData.applicable_to}
                    onChange={(e) => setFormData({ ...formData, applicable_to: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Items</option>
                    <option value="ebooks">Ebooks Only</option>
                    <option value="examinations">Mock Tests Only</option>
                    <option value="bundles">Bundles Only</option>
                    <option value="courses">Courses Only</option>
                    <option value="videos">Videos Only</option>
                  </select>
                </div>

                {/* Min Purchase Amount */}
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Minimum Purchase Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.min_purchase_amount}
                    onChange={(e) => setFormData({ ...formData, min_purchase_amount: e.target.value })}
                    placeholder="0"
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Active Status */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="is_active" className="text-gray-700">
                    Activate coupon immediately
                  </label>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false)
                      resetForm()
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    {selectedCoupon ? 'Update Coupon' : 'Create Coupon'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {showStatsModal && stats && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Coupon Statistics</h2>
              <button
                onClick={() => {
                  setShowStatsModal(false)
                  setStats(null)
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            <div className="space-y-3">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-5 h-5 text-blue-600" />
                  <p className="text-sm text-gray-600">Total Uses</p>
                </div>
                <p className="text-2xl font-bold text-blue-600">{stats.total_uses || 0}</p>
              </div>

              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  <p className="text-sm text-gray-600">Total Discount Given</p>
                </div>
                <p className="text-2xl font-bold text-green-600">
                  ₹{stats.total_discount_given?.toFixed(2) || 0}
                </p>
              </div>

              <div className="bg-purple-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-5 h-5 text-purple-600" />
                  <p className="text-sm text-gray-600">Unique Users</p>
                </div>
                <p className="text-2xl font-bold text-purple-600">{stats.unique_users || 0}</p>
              </div>

              <div className="bg-orange-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-5 h-5 text-orange-600" />
                  <p className="text-sm text-gray-600">Total Revenue</p>
                </div>
                <p className="text-2xl font-bold text-orange-600">
                  ₹{stats.total_revenue?.toFixed(2) || 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Coupons
