import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Package, FileText, Clock, Award, ShoppingCart, CheckCircle, Calendar, ArrowRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const ExaminationBundles = () => {
  const navigate = useNavigate()
  const [bundles, setBundles] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [userPurchases, setUserPurchases] = useState(new Set())

  useEffect(() => {
    checkUser()
    fetchBundles()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    
    if (user) {
      fetchUserPurchases(user.id)
    }
  }

  const fetchUserPurchases = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('purchases')
        .select('bundle_id')
        .eq('user_id', userId)
        .eq('payment_status', 'completed')
        .not('bundle_id', 'is', null)

      if (error) throw error

      const purchasedIds = new Set(data.map(p => p.bundle_id))
      setUserPurchases(purchasedIds)
    } catch (error) {
      console.error('Error fetching user purchases:', error)
    }
  }

  const fetchBundles = async () => {
    try {
      setLoading(true)
      
      const { data, error } = await supabase
        .from('exam_bundles')
        .select(`
          *,
          bundle_exams (
            id,
            examinations (
              id,
              title,
              duration_minutes,
              total_marks,
              exam_questions (count)
            )
          )
        `)
        .eq('status', 'published')
        .order('created_at', { ascending: false })

      if (error) throw error

      // Calculate stats for each bundle
      const bundlesWithStats = data.map(bundle => {
        const exams = bundle.bundle_exams || []
        const totalExams = exams.length
        const totalQuestions = exams.reduce((sum, be) => {
          return sum + (be.examinations?.exam_questions?.[0]?.count || 0)
        }, 0)
        const freeExamsCount = bundle.free_exam_ids ? bundle.free_exam_ids.length : 0

        return {
          ...bundle,
          totalExams,
          totalQuestions,
          freeExamsCount
        }
      })

      setBundles(bundlesWithStats)
    } catch (error) {
      console.error('Error fetching bundles:', error)
      showToast.error('Failed to load bundles')
    } finally {
      setLoading(false)
    }
  }

  const getDiscountPercentage = (original, selling) => {
    if (!original || original <= selling) return 0
    return Math.round(((original - selling) / original) * 100)
  }

  const hasPurchased = (bundleId) => {
    return userPurchases.has(bundleId)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-green-100 via-blue-100 to-purple-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Examination Bundles
            </h1>
            <p className="text-xl text-gray-600 mb-2">
              Complete Mock Test Series for Your Exam Preparation
            </p>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">EXAMINATION BUNDLES</span>
            </p>
          </div>
        </div>
      </section>

      {/* Bundles Grid */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading bundles...</div>
          </div>
        ) : bundles.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600 mb-2">No bundles available yet</div>
            <p className="text-gray-500 mb-6">
              Check back later for amazing mock test bundles
            </p>
            <Link
              to="/examinations"
              className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
            >
              View Individual Exams
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {bundles.map((bundle) => {
              const discount = getDiscountPercentage(bundle.original_price, bundle.price)
              const purchased = hasPurchased(bundle.id)

              return (
                <div
                  key={bundle.id}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition overflow-hidden group"
                >
                  {/* Thumbnail */}
                  <div className="relative h-48 overflow-hidden">
                    {bundle.thumbnail_url ? (
                      <img
                        src={bundle.thumbnail_url}
                        alt={bundle.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
                        <Package className="w-24 h-24 text-white/50" />
                      </div>
                    )}

                    {purchased && (
                      <div className="absolute bottom-4 left-4 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Purchased
                      </div>
                    )}
                  </div>

                  {/* Promotional Badges Below Banner */}
                  <div className="px-6 pt-4 pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {discount > 0 && (
                        <div className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-md">
                          {discount}% OFF
                        </div>
                      )}

                      {bundle.freeExamsCount > 0 && (
                        <div className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-md">
                          {bundle.freeExamsCount} FREE {bundle.freeExamsCount === 1 ? 'EXAM' : 'EXAMS'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="px-6 pb-6">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2 line-clamp-2">
                      {bundle.title}
                    </h3>
                    
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                      {bundle.description || 'Complete exam preparation bundle'}
                    </p>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="flex items-center gap-2 text-gray-700">
                        <Package className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-medium">{bundle.totalExams} Exams</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-700">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium">{bundle.totalQuestions} Questions</span>
                      </div>
                    </div>

                    {/* Access Duration */}
                    <div className="flex items-center gap-2 text-gray-600 mb-4 text-sm">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {bundle.validity_days 
                          ? `${bundle.validity_days} Days Access` 
                          : 'Lifetime Access'}
                      </span>
                    </div>

                    {/* Pricing */}
                    <div className="mb-4">
                      <div className="flex items-baseline gap-3">
                        <span className="text-3xl font-bold text-gray-900">
                          ₹{bundle.price}
                        </span>
                        {bundle.original_price && bundle.original_price > bundle.price && (
                          <span className="text-lg text-gray-400 line-through">
                            ₹{bundle.original_price}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={() => navigate(`/examination-bundles/${bundle.id}`)}
                        className="w-full flex-1 px-4 py-3 border-2 border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 transition font-medium flex items-center justify-center gap-2"
                      >
                        View Details
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      
                      {purchased ? (
                        <button
                          onClick={() => navigate('/my-examination-papers')}
                          className="w-full flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-5 h-5" />
                          Access Now
                        </button>
                      ) : (
                        <button
                          onClick={() => navigate(`/examination-bundles/${bundle.id}`)}
                          className="w-full flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition font-medium flex items-center justify-center gap-2"
                        >
                          <ShoppingCart className="w-5 h-5" />
                          Buy Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default ExaminationBundles
