import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Package, FileText, Clock, Award, ShoppingCart, CheckCircle, Calendar, ArrowLeft, Loader, BookOpen, Lock } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'
import { useAuth } from '../../context/AuthContext'

const ExaminationBundleDetail = () => {
  const navigate = useNavigate()
  const { bundleId } = useParams()
  const { openLoginModal } = useAuth()
  
  const [bundle, setBundle] = useState(null)
  const [exams, setExams] = useState([])
  const [ebooks, setEbooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [hasPurchased, setHasPurchased] = useState(false)
  const [purchasing, setPurchasing] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [selectedSubcategory, setSelectedSubcategory] = useState('all')
  const [availableTabs, setAvailableTabs] = useState([])
  const [availableSubcategories, setAvailableSubcategories] = useState([])

  useEffect(() => {
    checkUser()
    fetchBundleDetails()
  }, [bundleId])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    
    if (user) {
      checkPurchaseStatus(user.id)
    }
  }

  const checkPurchaseStatus = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('bundle_purchases')
        .select('*')
        .eq('user_id', userId)
        .eq('bundle_id', bundleId)
        .eq('purchase_status', 'completed')
        .maybeSingle()

      if (error && error.code !== 'PGRST116') throw error

      setHasPurchased(!!data)
    } catch (error) {
      console.error('Error checking purchase status:', error)
    }
  }

  const fetchBundleDetails = async () => {
    try {
      setLoading(true)
      
      // Fetch bundle
      const { data: bundleData, error: bundleError } = await supabase
        .from('exam_bundles')
        .select(`
          *,
          exam_categories(id, name),
          exam_subcategories(id, name)
        `)
        .eq('id', bundleId)
        .eq('status', 'published')
        .single()

      if (bundleError) throw bundleError

      setBundle(bundleData)

      // Fetch exams in bundle
      const { data: examsData, error: examsError } = await supabase
        .from('bundle_exams')
        .select(`
          *,
          examinations (
            id,
            title,
            description,
            duration_minutes,
            total_marks,
            category_id,
            subcategory_id,
            exam_questions (count)
          )
        `)
        .eq('bundle_id', bundleId)
        .order('display_order')

      if (examsError) throw examsError

      setExams(examsData || [])

      // Extract unique categories and subcategories from exams
      const categories = [...new Set(examsData.map(e => e.examinations?.category_id).filter(Boolean))]
      const subcategories = [...new Set(examsData.map(e => e.examinations?.subcategory_id).filter(Boolean))]
      
      // Fetch category names
      if (categories.length > 0) {
        const { data: catData } = await supabase
          .from('exam_categories')
          .select('id, name')
          .in('id', categories)
        setAvailableTabs(catData || [])
      }

      // Fetch subcategory names
      if (subcategories.length > 0) {
        const { data: subData } = await supabase
          .from('exam_subcategories')
          .select('id, name')
          .in('id', subcategories)
        setAvailableSubcategories(subData || [])
      }

      // Fetch ebooks in bundle
      const { data: ebooksData, error: ebooksError } = await supabase
        .from('bundle_ebooks')
        .select(`
          *,
          ebooks (
            id,
            title,
            description,
            cover_image_url,
            price
          )
        `)
        .eq('bundle_id', bundleId)
        .order('display_order')

      if (ebooksError) throw ebooksError

      setEbooks(ebooksData || [])
    } catch (error) {
      console.error('Error fetching bundle details:', error)
      showToast.error('Bundle not found')
      navigate('/examination-bundles')
    } finally {
      setLoading(false)
    }
  }

  const handlePurchase = async () => {
    if (!user) {
      openLoginModal()
      return
    }

    setPurchasing(true)

    try {
      // Check if development mode is enabled
      const isDevelopmentMode = import.meta.env.VITE_DEV_MODE === 'true'

      if (isDevelopmentMode) {
        // Development mode - simulate purchase without Razorpay
        console.log('Development mode: Simulating bundle purchase...')
        
        // Check if already purchased
        const { data: existing } = await supabase
          .from('bundle_purchases')
          .select('id')
          .eq('user_id', user.id)
          .eq('bundle_id', bundle.id)
          .eq('purchase_status', 'completed')
          .single()

        if (existing) {
          showToast.info('You already own this bundle!')
          setHasPurchased(true)
          navigate('/my-examination-papers')
          return
        }

        // Create purchase record
        const { error: purchaseError } = await supabase
          .from('bundle_purchases')
          .insert({
            user_id: user.id,
            bundle_id: bundle.id,
            amount_paid: bundle.price,
            purchase_status: 'completed'
          })

        if (purchaseError) throw purchaseError

        showToast.success('Purchase successful! (Development Mode)')
        setHasPurchased(true)
        navigate('/my-examination-papers')
        return
      }

      // Production mode - use Razorpay Edge Functions
      // Create Razorpay order
      const { data: orderData, error: orderError } = await supabase
        .functions.invoke('create-bundle-order', {
          body: {
            bundleId: bundle.id,
            amount: bundle.price
          }
        })

      if (orderError) throw orderError

      // Open Razorpay payment
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: bundle.price * 100,
        currency: 'INR',
        name: 'FSO Insider',
        description: bundle.title,
        order_id: orderData.orderId,
        handler: async function (response) {
          // Verify payment
          try {
            const { error: verifyError } = await supabase
              .functions.invoke('verify-bundle-payment', {
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  bundleId: bundle.id
                }
              })

            if (verifyError) throw verifyError

            showToast.success('Purchase successful!')
            setHasPurchased(true)
            navigate('/my-examination-papers')
          } catch (error) {
            console.error('Payment verification failed:', error)
            showToast.error('Payment verification failed. Please contact support.')
          }
        },
        prefill: {
          email: user.email
        },
        theme: {
          color: '#7C3AED'
        }
      }

      const razorpay = new window.Razorpay(options)
      razorpay.open()
    } catch (error) {
      console.error('Error initiating purchase:', error)
      showToast.error('Failed to initiate purchase')
    } finally {
      setPurchasing(false)
    }
  }

  const getDiscountPercentage = () => {
    if (!bundle?.original_price || bundle.original_price <= bundle.price) return 0
    return Math.round(((bundle.original_price - bundle.price) / bundle.original_price) * 100)
  }

  const getTotalQuestions = () => {
    return exams.reduce((sum, exam) => {
      return sum + (exam.examinations?.exam_questions?.[0]?.count || 0)
    }, 0)
  }

  const isExamFree = (examId) => {
    return bundle?.free_exam_ids?.includes(examId) || false
  }

  const getFreeExamsCount = () => {
    if (!bundle?.free_exam_ids) return 0
    return bundle.free_exam_ids.length
  }

  const getFilteredExams = () => {
    let filtered = exams

    // Filter by category tab
    if (activeTab !== 'all') {
      filtered = filtered.filter(exam => exam.examinations?.category_id === activeTab)
    }

    // Filter by subcategory
    if (selectedSubcategory !== 'all') {
      filtered = filtered.filter(exam => exam.examinations?.subcategory_id === selectedSubcategory)
    }

    // Sort: free exams first
    return filtered.sort((a, b) => {
      const aIsFree = isExamFree(a.examinations.id)
      const bIsFree = isExamFree(b.examinations.id)
      if (aIsFree && !bIsFree) return -1
      if (!aIsFree && bIsFree) return 1
      return 0
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-12 h-12 animate-spin text-purple-600" />
      </div>
    )
  }

  if (!bundle) {
    return null
  }

  const discount = getDiscountPercentage()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-green-100 via-blue-100 to-purple-100 py-12">
        <div className="container mx-auto px-4">
          <button
            onClick={() => navigate('/examination-bundles')}
            className="flex items-center gap-2 text-gray-700 hover:text-purple-600 mb-4 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Bundles
          </button>
          
          <div className="text-center">
            {/* Category & Subcategory */}
            {(bundle.exam_categories || bundle.exam_subcategories) && (
              <div className="flex items-center justify-center gap-2 mb-4">
                {bundle.exam_categories && (
                  <span className="inline-block px-4 py-1.5 bg-purple-600 text-white text-sm font-semibold rounded-full">
                    {bundle.exam_categories.name}
                  </span>
                )}
                {bundle.exam_subcategories && (
                  <span className="inline-block px-4 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-full">
                    {bundle.exam_subcategories.name}
                  </span>
                )}
              </div>
            )}
            
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              {bundle.title}
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <Link to="/examination-bundles" className="hover:text-purple-600">BUNDLES</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">DETAILS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Bundle</h2>
              <p className="text-gray-600 leading-relaxed">
                {bundle.description || 'Complete examination preparation bundle with multiple mock tests.'}
              </p>
            </div>

            {/* Bundle Stats */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Bundle Includes</h2>
              <div className="grid md:grid-cols-4 gap-4">
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <Package className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-900">{exams.length}</p>
                  <p className="text-sm text-gray-600">Mock Tests</p>
                </div>
                <div className="p-4 bg-pink-50 rounded-lg text-center">
                  <BookOpen className="w-8 h-8 text-pink-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-900">{ebooks.length}</p>
                  <p className="text-sm text-gray-600">Ebooks</p>
                </div>
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <FileText className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-900">{getTotalQuestions()}</p>
                  <p className="text-sm text-gray-600">Total Questions</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <Calendar className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-900">
                    {bundle.validity_days || '∞'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {bundle.validity_days ? 'Days Access' : 'Lifetime Access'}
                  </p>
                </div>
              </div>
            </div>

            {/* Exams List */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Included Examinations ({exams.length})
              </h2>

              {/* Category Tabs - Horizontally Scrollable on Mobile */}
              {availableTabs.length > 0 && (
                <div className="mb-4 border-b border-gray-200 -mx-6 px-6 md:mx-0 md:px-0">
                  <div className="flex gap-2 -mb-px overflow-x-auto scrollbar-hide whitespace-nowrap pb-2">
                    <button
                      onClick={() => {
                        setActiveTab('all')
                        setSelectedSubcategory('all')
                      }}
                      className={`px-4 py-2 font-medium text-sm rounded-t-lg transition flex-shrink-0 ${
                        activeTab === 'all'
                          ? 'border-b-2 border-purple-600 text-purple-600'
                          : 'text-gray-600 hover:text-purple-600 hover:border-b-2 hover:border-gray-300'
                      }`}
                    >
                      All Tests
                    </button>
                    {availableTabs.map((category) => (
                      <button
                        key={category.id}
                        onClick={() => {
                          setActiveTab(category.id)
                          setSelectedSubcategory('all')
                        }}
                        className={`px-4 py-2 font-medium text-sm rounded-t-lg transition flex-shrink-0 ${
                          activeTab === category.id
                            ? 'border-b-2 border-purple-600 text-purple-600'
                            : 'text-gray-600 hover:text-purple-600 hover:border-b-2 hover:border-gray-300'
                        }`}
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Subcategory Pills - Horizontally Scrollable on Mobile */}
              {availableSubcategories.length > 0 && activeTab !== 'all' && (
                <div className="mb-4 -mx-6 px-6 md:mx-0 md:px-0">
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide whitespace-nowrap pb-2">
                    <button
                      onClick={() => setSelectedSubcategory('all')}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition flex-shrink-0 ${
                        selectedSubcategory === 'all'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      All
                    </button>
                    {availableSubcategories
                      .filter(sub => {
                        // Show only subcategories relevant to active tab
                        const relevantExams = exams.filter(e => e.examinations?.category_id === activeTab)
                        return relevantExams.some(e => e.examinations?.subcategory_id === sub.id)
                      })
                      .map((subcategory) => (
                        <button
                          key={subcategory.id}
                          onClick={() => setSelectedSubcategory(subcategory.id)}
                          className={`px-4 py-1.5 rounded-full text-sm font-medium transition flex-shrink-0 ${
                            selectedSubcategory === subcategory.id
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {subcategory.name}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {bundle.free_attempts > 0 && getFreeExamsCount() > 0 && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    🎉 <strong>{getFreeExamsCount()} {getFreeExamsCount() === 1 ? 'exam is' : 'exams are'} available for free!</strong> Try {bundle.free_attempts} {bundle.free_attempts === 1 ? 'attempt' : 'attempts'} before purchasing.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {getFilteredExams().length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No exams found in this category
                  </div>
                ) : (
                  getFilteredExams().map((exam, index) => {
                    const isFree = isExamFree(exam.examinations.id)
                    const isLocked = !hasPurchased && !isFree
                    
                    return (
                      <div
                        key={exam.id}
                        onClick={() => {
                          if (isLocked) {
                            // Auto-add bundle to cart and redirect
                            if (window.confirm(`This test is locked. Add "${bundle.title}" bundle to cart?`)) {
                              handlePurchase()
                            }
                          } else if (isFree || hasPurchased) {
                            navigate(`/examinations/${exam.examinations.id}`)
                          }
                        }}
                        className={`p-4 border-2 rounded-lg transition cursor-pointer ${
                          isFree
                            ? 'border-green-300 bg-green-50/50 hover:border-green-400'
                            : isLocked
                            ? 'border-gray-300 bg-gray-50 hover:border-orange-400 hover:bg-orange-50/30'
                            : 'border-purple-200 bg-purple-50/50 hover:border-purple-400'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className={`px-2 py-1 text-xs font-medium rounded ${
                                isFree ? 'bg-green-200 text-green-800' : 
                                isLocked ? 'bg-gray-200 text-gray-700' :
                                'bg-purple-100 text-purple-700'
                              }`}>
                                #{index + 1}
                              </span>
                              <h3 className="font-medium text-gray-900">
                                {exam.examinations.title}
                              </h3>
                              {isFree && (
                                <span className="px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full">
                                  FREE
                                </span>
                              )}
                              {isLocked && (
                                <span className="px-3 py-1 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  LOCKED
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <FileText className="w-4 h-4" />
                                {exam.examinations.exam_questions?.[0]?.count || 0} Questions
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {exam.examinations.duration_minutes} Min
                              </span>
                              <span className="flex items-center gap-1">
                                <Award className="w-4 h-4" />
                                {exam.examinations.total_marks} Marks
                              </span>
                            </div>
                            {isFree && (
                              <p className="text-xs text-green-700 mt-2 font-medium">
                                ✓ Try this exam {bundle.free_attempts} {bundle.free_attempts === 1 ? 'time' : 'times'} without purchasing
                              </p>
                            )}
                            {isLocked && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (window.confirm(`Add "${bundle.title}" bundle to cart?`)) {
                                    handlePurchase()
                                  }
                                }}
                                className="mt-2 px-4 py-2 bg-orange-500 text-white text-sm font-medium rounded-lg hover:bg-orange-600 transition flex items-center gap-2"
                              >
                                <Lock className="w-4 h-4" />
                                Unlock Now
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Ebooks List */}
            {ebooks.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Included Ebooks ({ebooks.length})
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {ebooks.map((ebook, index) => (
                    <div
                      key={ebook.id}
                      className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg hover:border-pink-300 hover:bg-pink-50/50 transition"
                    >
                      {ebook.ebooks.cover_image_url && (
                        <img
                          src={ebook.ebooks.cover_image_url}
                          alt={ebook.ebooks.title}
                          className="w-20 h-20 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="px-2 py-1 bg-pink-100 text-pink-700 text-xs font-medium rounded">
                            #{index + 1}
                          </span>
                          <h3 className="font-medium text-gray-900 line-clamp-2">
                            {ebook.ebooks.title}
                          </h3>
                        </div>
                        {ebook.ebooks.description && (
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {ebook.ebooks.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar - Purchase Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-6">
              {/* Thumbnail */}
              {bundle.thumbnail_url && (
                <img
                  src={bundle.thumbnail_url}
                  alt={bundle.title}
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
              )}

              {/* Price */}
              <div className="mb-6">
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="text-4xl font-bold text-gray-900">
                    ₹{bundle.price}
                  </span>
                  {bundle.original_price && bundle.original_price > bundle.price && (
                    <span className="text-xl text-gray-400 line-through">
                      ₹{bundle.original_price}
                    </span>
                  )}
                </div>
                {discount > 0 && (
                  <div className="inline-block px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                    Save {discount}% (₹{bundle.original_price - bundle.price})
                  </div>
                )}
              </div>

              {/* Features */}
              <div className="space-y-3 mb-6">
                {getFreeExamsCount() > 0 && (
                  <div className="flex items-center gap-3 text-gray-700 p-2 bg-green-50 rounded-lg border border-green-200">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-sm font-medium text-green-800">
                      {getFreeExamsCount()} Free {getFreeExamsCount() === 1 ? 'Exam' : 'Exams'} ({bundle.free_attempts} {bundle.free_attempts === 1 ? 'Attempt' : 'Attempts'})
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-3 text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">{exams.length} Complete Mock Tests</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">{ebooks.length} Premium Ebooks</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">{getTotalQuestions()} Practice Questions</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">Detailed Solutions & Explanations</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <span className="text-sm">
                    {bundle.validity_days 
                      ? `${bundle.validity_days} Days Access` 
                      : 'Lifetime Access'}
                  </span>
                </div>
              </div>

              {/* Purchase Button */}
              {hasPurchased ? (
                <button
                  onClick={() => navigate('/my-examination-papers')}
                  className="w-full px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium flex items-center justify-center gap-2 text-lg"
                >
                  <CheckCircle className="w-6 h-6" />
                  Access Your Papers
                </button>
              ) : (
                <button
                  onClick={handlePurchase}
                  disabled={purchasing}
                  className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition font-medium flex items-center justify-center gap-2 text-lg disabled:opacity-50"
                >
                  {purchasing ? (
                    <>
                      <Loader className="w-6 h-6 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-6 h-6" />
                      Buy Now
                    </>
                  )}
                </button>
              )}

              <p className="text-xs text-gray-500 text-center mt-3">
                Secure payment powered by Razorpay
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default ExaminationBundleDetail
