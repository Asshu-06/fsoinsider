import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Edit, Trash2, Eye, Package, Users, DollarSign, Calendar } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const ExaminationBundles = () => {
  const navigate = useNavigate()
  const [bundles, setBundles] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({})

  useEffect(() => {
    fetchBundles()
  }, [])

  const fetchBundles = async () => {
    try {
      setLoading(true)
      
      // Fetch all bundles
      const { data: bundlesData, error } = await supabase
        .from('exam_bundles')
        .select(`
          *,
          bundle_exams (count),
          bundle_purchases (count)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Fetch stats for each bundle
      const bundlesWithStats = await Promise.all(
        (bundlesData || []).map(async (bundle) => {
          const { data: statsData } = await supabase
            .rpc('get_bundle_stats', { p_bundle_id: bundle.id })

          return {
            ...bundle,
            stats: statsData?.[0] || {
              total_exams: 0,
              total_questions: 0,
              total_purchases: 0,
              total_revenue: 0,
              active_users: 0
            }
          }
        })
      )

      setBundles(bundlesWithStats)
    } catch (error) {
      console.error('Error fetching bundles:', error)
      showToast.error('Failed to load bundles')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this bundle? This will not affect already purchased access.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('exam_bundles')
        .delete()
        .eq('id', id)

      if (error) throw error

      showToast.success('Bundle deleted successfully')
      fetchBundles()
    } catch (error) {
      console.error('Error deleting bundle:', error)
      showToast.error('Failed to delete bundle')
    }
  }

  const toggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 'published' ? 'unpublished' : 'published'

    try {
      const { error } = await supabase
        .from('exam_bundles')
        .update({ status: newStatus })
        .eq('id', id)

      if (error) throw error

      showToast.success(`Bundle ${newStatus}`)
      fetchBundles()
    } catch (error) {
      console.error('Error updating bundle status:', error)
      showToast.error('Failed to update status')
    }
  }

  const getStatusBadge = (status) => {
    const styles = {
      draft: 'bg-gray-100 text-gray-800',
      published: 'bg-green-100 text-green-800',
      unpublished: 'bg-yellow-100 text-yellow-800'
    }

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {status.toUpperCase()}
      </span>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Examination Bundles</h1>
          <p className="text-gray-600 mt-1">
            Manage examination bundles and bulk uploads
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/examination-bundles/create')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Create Bundle
        </button>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="text-center py-12">
          <div className="text-xl text-gray-600">Loading bundles...</div>
        </div>
      ) : bundles.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-900 mb-2">No bundles yet</h3>
          <p className="text-gray-600 mb-6">
            Create your first examination bundle to group multiple exam papers together
          </p>
          <button
            onClick={() => navigate('/admin/examination-bundles/create')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Create First Bundle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {bundles.map((bundle) => (
            <div key={bundle.id} className="bg-white rounded-lg shadow hover:shadow-lg transition">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{bundle.title}</h3>
                      {getStatusBadge(bundle.status)}
                    </div>
                    <p className="text-gray-600 text-sm mb-4">
                      {bundle.description || 'No description'}
                    </p>
                  </div>
                  {bundle.thumbnail_url && (
                    <img
                      src={bundle.thumbnail_url}
                      alt={bundle.title}
                      className="w-32 h-32 object-cover rounded-lg ml-4"
                    />
                  )}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-4">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 text-blue-600 mb-1">
                      <Package className="w-4 h-4" />
                      <span className="text-xs font-medium">Exams</span>
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      {bundle.stats.total_exams || 0}
                    </p>
                  </div>

                  <div className="p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center gap-2 text-purple-600 mb-1">
                      <Eye className="w-4 h-4" />
                      <span className="text-xs font-medium">Questions</span>
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      {bundle.stats.total_questions || 0}
                    </p>
                  </div>

                  <div className="p-3 bg-pink-50 rounded-lg">
                    <div className="flex items-center gap-2 text-pink-600 mb-1">
                      <Package className="w-4 h-4" />
                      <span className="text-xs font-medium">Ebooks</span>
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      {bundle.stats.total_ebooks || 0}
                    </p>
                  </div>

                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 text-green-600 mb-1">
                      <Users className="w-4 h-4" />
                      <span className="text-xs font-medium">Purchases</span>
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      {bundle.stats.total_purchases || 0}
                    </p>
                  </div>

                  <div className="p-3 bg-orange-50 rounded-lg">
                    <div className="flex items-center gap-2 text-orange-600 mb-1">
                      <DollarSign className="w-4 h-4" />
                      <span className="text-xs font-medium">Revenue</span>
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      ₹{bundle.stats.total_revenue || 0}
                    </p>
                  </div>

                  <div className="p-3 bg-indigo-50 rounded-lg">
                    <div className="flex items-center gap-2 text-indigo-600 mb-1">
                      <Calendar className="w-4 h-4" />
                      <span className="text-xs font-medium">Active</span>
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      {bundle.stats.active_users || 0}
                    </p>
                  </div>
                </div>

                {/* Pricing Info */}
                <div className="flex items-center gap-4 mb-4 text-sm">
                  <div>
                    <span className="text-gray-600">Price: </span>
                    <span className="font-bold text-gray-900">₹{bundle.price}</span>
                    {bundle.original_price && bundle.original_price > bundle.price && (
                      <span className="ml-2 line-through text-gray-400">
                        ₹{bundle.original_price}
                      </span>
                    )}
                  </div>
                  <div className="border-l pl-4">
                    <span className="text-gray-600">Access: </span>
                    <span className="font-medium text-gray-900">
                      {bundle.validity_days ? `${bundle.validity_days} days` : 'Lifetime'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/admin/examination-bundles/edit/${bundle.id}`)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>

                  <button
                    onClick={() => navigate(`/admin/examination-bundles/${bundle.id}/manage`)}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition text-sm"
                  >
                    <Package className="w-4 h-4" />
                    Manage Exams
                  </button>

                  <button
                    onClick={() => toggleStatus(bundle.id, bundle.status)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition text-sm ${
                      bundle.status === 'published'
                        ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                        : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                  >
                    {bundle.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>

                  <button
                    onClick={() => navigate(`/admin/examination-bundles/${bundle.id}/students`)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition text-sm"
                  >
                    <Users className="w-4 h-4" />
                    Students
                  </button>

                  <button
                    onClick={() => handleDelete(bundle.id)}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm ml-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ExaminationBundles
