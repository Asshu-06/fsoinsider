import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Clock, FileText, Award, Play, Lock, TrendingUp, CheckCircle, XCircle, Eye, ShoppingCart } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../context/CartContext'
import { toast } from 'react-hot-toast'

const Examinations = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  // Always show free tests only - this is now the default examinations page
  const freeOnly = true
  const { addToCart } = useCart()
  const [examinations, setExaminations] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [user, setUser] = useState(null)
  const [myAttempts, setMyAttempts] = useState([])
  const [loadingAttempts, setLoadingAttempts] = useState(true)
  const [showMyAttempts, setShowMyAttempts] = useState(false)
  const [userExamAccess, setUserExamAccess] = useState([]) // Track user's exam access

  useEffect(() => {
    checkUser()
    fetchCategories()
    fetchExaminations()
    
    // Check if URL has tab parameter to show My Attempts
    const tab = searchParams.get('tab')
    if (tab === 'my-attempts') {
      setShowMyAttempts(true)
    }
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    if (user) {
      fetchMyAttempts(user.id)
      fetchUserExamAccess(user.id)
    }
  }

  const fetchUserExamAccess = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('user_exam_access')
        .select('examination_id, access_expires_at, is_active')
        .eq('user_id', userId)
        .eq('is_active', true)

      if (error && error.code === '42501') {
        console.warn('Permission denied for user_exam_access table. Run fix-user-exam-access-permissions.sql')
      } else if (error) {
        throw error
      }

      const examAccess = data || []

      // A completed course purchase includes every mock test linked to that course.
      let includedExamIds = []
      try {
        const { data: coursePurchases, error: coursePurchaseError } = await supabase
          .from('purchases')
          .select('course_id')
          .eq('user_id', userId)
          .eq('payment_status', 'completed')

        if (coursePurchaseError) throw coursePurchaseError

        const courseIds = [...new Set((coursePurchases || [])
          .map(purchase => purchase.course_id)
          .filter(Boolean))]

        if (courseIds.length > 0) {
          const { data: courseExams, error: courseExamsError } = await supabase
            .from('course_examinations')
            .select('examination_id')
            .in('course_id', courseIds)

          if (courseExamsError) throw courseExamsError
          includedExamIds = [...new Set((courseExams || []).map(item => item.examination_id))]
        }
      } catch (courseAccessError) {
        console.error('Error fetching course-included exam access:', courseAccessError)
      }

      const includedExamAccess = includedExamIds.map(examination_id => ({
        examination_id,
        access_expires_at: null,
        is_active: true
      }))
      const allAccess = new Map()
      examAccess.forEach(access => allAccess.set(access.examination_id, access))
      includedExamAccess.forEach(access => allAccess.set(access.examination_id, access))
      setUserExamAccess([...allAccess.values()])
    } catch (error) {
      console.error('Error fetching exam access:', error)
      setUserExamAccess([]) // Set empty array on error to continue
    }
  }

  const fetchMyAttempts = async (userId) => {
    try {
      setLoadingAttempts(true)
      const { data, error } = await supabase
        .from('exam_attempts')
        .select(`
          *,
          examinations(
            id,
            title,
            duration_minutes,
            total_marks,
            exam_categories(name)
          ),
          exam_results(
            total_marks_obtained,
            percentage,
            pass_status,
            correct_answers,
            incorrect_answers,
            rank,
            percentile
          )
        `)
        .eq('user_id', userId)
        .eq('status', 'completed')
        .order('submitted_at', { ascending: false })
        .limit(10)

      if (error) throw error
      setMyAttempts(data || [])
    } catch (error) {
      console.error('Error fetching my attempts:', error)
    } finally {
      setLoadingAttempts(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId)
  }

  const fetchExaminations = async (query = '', category = '') => {
    setLoading(true)
    try {
      let dbQuery = supabase
        .from('examinations')
        .select(`
          *,
          exam_categories(name),
          exam_subcategories(name),
          exam_questions(count)
        `)
        .eq('published', true)
        .eq('archived', false)
        .order('created_at', { ascending: false })

      // Apply free filter
      if (freeOnly) {
        console.log('Filtering for free exams only')
        dbQuery = dbQuery.eq('is_free', true)
      }

      // Apply category filter
      if (category) {
        dbQuery = dbQuery.eq('category_id', category)
      }

      // Apply search filter
      if (query.trim()) {
        dbQuery = dbQuery.ilike('title', `%${query}%`)
      }

      const { data, error } = await dbQuery

      if (error) throw error
      
      let allExams = data || []
      
      // Get all exam IDs that belong to bundles (to filter them out from standalone listing)
      let bundleExamIds = []
      if (!freeOnly) {
        // Only filter out bundle exams when NOT showing free tests
        const { data: bundleExamsData, error: bundleExamsError } = await supabase
          .from('bundle_exams')
          .select('examination_id')
        
        if (!bundleExamsError && bundleExamsData) {
          bundleExamIds = bundleExamsData.map(be => be.examination_id)
        }
      }
      
      // If filtering for free exams, also fetch exams that are free in bundles
      if (freeOnly) {
        try {
          // Fetch all bundles with free exam IDs
          const { data: bundlesData, error: bundlesError } = await supabase
            .from('exam_bundles')
            .select('free_exam_ids, id, title')
            .not('free_exam_ids', 'is', null)
            .eq('status', 'published')
          
          if (bundlesError) throw bundlesError
          
          // Extract all free exam IDs from bundles
          const freeExamIds = []
          const bundleMap = {} // Map exam ID to bundle info
          
          if (bundlesData) {
            bundlesData.forEach(bundle => {
              if (bundle.free_exam_ids && Array.isArray(bundle.free_exam_ids)) {
                bundle.free_exam_ids.forEach(examId => {
                  freeExamIds.push(examId)
                  bundleMap[examId] = {
                    bundleId: bundle.id,
                    bundleTitle: bundle.title
                  }
                })
              }
            })
          }
          
          // Fetch these exams if they're not already in the list
          if (freeExamIds.length > 0) {
            const existingIds = allExams.map(e => e.id)
            const newFreeIds = freeExamIds.filter(id => !existingIds.includes(id))
            
            if (newFreeIds.length > 0) {
              const { data: bundleFreeExams, error: bundleFreeError } = await supabase
                .from('examinations')
                .select(`
                  *,
                  exam_categories(name),
                  exam_subcategories(name),
                  exam_questions(count)
                `)
                .in('id', newFreeIds)
                .eq('published', true)
                .eq('archived', false)
              
              if (bundleFreeError) throw bundleFreeError
              
              // Add bundle info to these exams
              const examsWithBundleInfo = (bundleFreeExams || []).map(exam => ({
                ...exam,
                is_bundle_free_trial: true,
                bundle_info: bundleMap[exam.id]
              }))
              
              allExams = [...allExams, ...examsWithBundleInfo]
            }
          }
          
          // Also add bundle info to existing free exams if they're in bundles
          allExams = allExams.map(exam => {
            if (bundleMap[exam.id]) {
              return {
                ...exam,
                is_bundle_free_trial: true,
                bundle_info: bundleMap[exam.id]
              }
            }
            return exam
          })
        } catch (bundleError) {
          console.error('Error fetching bundle free exams:', bundleError)
          // Continue with regular exams even if bundle fetch fails
        }
      }
      
      // Filter out exams that belong to bundles (unless we're showing free tests)
      if (!freeOnly && bundleExamIds.length > 0) {
        allExams = allExams.filter(exam => !bundleExamIds.includes(exam.id))
        console.log(`Filtered out ${bundleExamIds.length} bundle exams from standalone listing`)
      }
      
      console.log(`Fetched ${allExams.length} examinations (freeOnly: ${freeOnly})`)
      setExaminations(allExams)
    } catch (error) {
      console.error('Error fetching examinations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExaminations()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchExaminations(searchQuery, selectedCategory)
    }, 500)

    return () => clearTimeout(timer)
  }, [selectedCategory, searchQuery])

  const getQuestionCount = (exam) => {
    return exam.exam_questions?.[0]?.count || 0
  }

  const handleStartExam = async (exam) => {
    if (!user) {
      toast.error('Please login to take the examination')
      navigate('/login')
      return
    }

    // Check if exam requires payment
    if (exam.requires_payment && !exam.is_free) {
      // Check if user has access
      const hasAccess = userExamAccess.find(
        access => access.examination_id === exam.id && 
        access.is_active && 
        (!access.access_expires_at || new Date(access.access_expires_at) > new Date())
      )

      if (!hasAccess) {
        // User doesn't have access - redirect to purchase
        handlePurchaseExam(exam)
        return
      }
    }

    navigate(`/examinations/${exam.id}`)
  }

  const handlePurchaseExam = (exam) => {
    // Add examination to cart
    const cartItem = {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      price: exam.price,
      sale_price: exam.price,
      featured_image_url: null, // Exams don't have images
      type: 'examination',
      access_duration_days: exam.access_duration_days
    }

    const success = addToCart(cartItem)
    
    if (success) {
      toast.success('Examination added to cart!')
      // Ask user if they want to checkout now
      if (window.confirm('Examination added to cart! Would you like to proceed to checkout?')) {
        navigate('/checkout')
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Page Banner */}
      <section className="bg-[#0F172A] py-8 md:py-12">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="text-center">
            <h1 className="text-[24px] md:text-[28px] lg:text-[32px] font-heading font-bold text-white mb-2">
              Free Mock Tests
            </h1>
            <p className="text-[13px] md:text-[14px] text-gray-300 font-body">
              <Link to="/" className="hover:text-[#FDE047] transition">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-[#FDE047] font-medium">FREE MOCK TESTS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search and Filter - Stack on Mobile */}
      <section className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px] -mt-6 relative z-20">
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-5 border border-[#E2E8F0]">
          <div className="flex flex-col md:grid md:grid-cols-3 gap-3 md:gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search examinations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 pr-10 rounded-lg border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6336E5] font-body text-[14px]"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-[#6336E5] font-body text-[14px] bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {user && myAttempts.length > 0 && (
              <button
                onClick={() => setShowMyAttempts(!showMyAttempts)}
                className={`px-4 py-2.5 rounded-lg font-semibold transition text-[14px] font-body ${
                  showMyAttempts
                    ? 'bg-[#6336E5] text-white hover:bg-[#5025D1]'
                    : 'border border-[#E2E8F0] text-[#0F172A] hover:bg-gray-50'
                }`}
              >
                {showMyAttempts ? 'Show All Tests' : `My Attempts (${myAttempts.length})`}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* My Attempted Tests Section */}
      {user && showMyAttempts && (
        <section className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px] py-6 md:py-10">
          <h2 className="text-[20px] md:text-[22px] lg:text-[24px] font-heading font-bold text-[#0F172A] mb-4 md:mb-5">My Attempted Tests</h2>
          
          {loadingAttempts ? (
            <div className="text-center py-12">
              <div className="text-[16px] md:text-[18px] text-gray-600 font-body">Loading your attempts...</div>
            </div>
          ) : myAttempts.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-md border border-[#E2E8F0]">
              <FileText className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" />
              <div className="text-[16px] md:text-[18px] text-gray-600 font-body mb-2">No attempted tests yet</div>
              <p className="text-[13px] md:text-[14px] text-gray-500 font-body">Start taking tests to see your attempts here</p>
            </div>
          ) : (
            <div className="space-y-3 md:space-y-4">
              {myAttempts.map((attempt) => {
                const result = attempt.exam_results?.[0]
                const exam = attempt.examinations
                const isPassed = result?.pass_status === true
                
                return (
                  <div
                    key={attempt.id}
                    className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-4 md:p-5 border border-[#E2E8F0]"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-[#0F172A]">{exam?.title}</h3>
                          {result && (
                            <span className={`px-2 py-0.5 rounded text-[11px] md:text-[12px] font-semibold font-body ${
                              isPassed
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : 'bg-red-100 text-red-700'
                            }`}>
                              {isPassed ? 'Passed' : 'Failed'}
                            </span>
                          )}
                        </div>
                        
                        {exam?.exam_categories && (
                          <span className="text-[12px] md:text-[13px] text-gray-600 font-body mb-2 inline-block">
                            {exam.exam_categories.name}
                          </span>
                        )}
                        
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-3 text-[12px] md:text-[13px] mt-3 font-body">
                          <div>
                            <span className="text-gray-600">Score:</span>
                            <span className="ml-1 font-bold text-[#6336E5]">
                              {result?.total_marks_obtained || 0} / {exam?.total_marks}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Percentage:</span>
                            <span className="ml-1 font-bold text-blue-600">
                              {result?.percentage?.toFixed(2) || 0}%
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Rank:</span>
                            <span className="ml-1 font-bold text-orange-600">
                              {result?.rank || 'N/A'}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Correct:</span>
                            <span className="ml-1 font-bold text-green-600">
                              {result?.correct_answers || 0}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Incorrect:</span>
                            <span className="ml-1 font-bold text-red-600">
                              {result?.incorrect_answers || 0}
                            </span>
                          </div>
                        </div>
                        
                        <div className="text-[11px] md:text-[12px] text-gray-500 mt-2 font-body">
                          Attempted on: {new Date(attempt.submitted_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => navigate(`/examinations/${exam.id}/results/${attempt.id}`)}
                          className="px-4 py-2 bg-[#6336E5] text-white rounded-lg hover:bg-[#5025D1] transition flex items-center justify-center gap-2 whitespace-nowrap text-[13px] md:text-[14px] font-semibold font-body"
                        >
                          <Eye className="w-4 h-4" />
                          View Report
                        </button>
                        <button
                          onClick={() => navigate(`/examinations/${exam.id}/attempt/${attempt.id}/solutions`)}
                          className="px-4 py-2 bg-[#0F172A] text-white rounded-lg hover:bg-[#1e293b] transition flex items-center justify-center gap-2 whitespace-nowrap text-[13px] md:text-[14px] font-semibold font-body"
                        >
                          <FileText className="w-4 h-4" />
                          View Solutions
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Examinations Grid - Only show when not viewing my attempts */}
      {!showMyAttempts && (
        <section className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px] py-6 md:py-10">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">Loading examinations...</div>
          </div>
        ) : examinations.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">No examinations found</div>
          </div>
        ) : (
          <>
            {/* 2-Column Layout for Free Mock Tests */}
            {freeOnly ? (
              <div className="space-y-6">
                {/* 2-Column Grid with Divider */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 relative">
                  {/* Vertical Divider Line (Desktop Only) */}
                  <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-px bg-gray-200 -translate-x-1/2"></div>
                  
                  {/* Left Column */}
                  <div className="flex flex-col gap-3">
                    {examinations.slice(0, Math.ceil(examinations.length / 2)).map((exam) => {
                      const hasAccess = exam.is_free || exam.is_bundle_free_trial || !exam.requires_payment || 
                        userExamAccess.find(
                          access => access.examination_id === exam.id && 
                          access.is_active && 
                          (!access.access_expires_at || new Date(access.access_expires_at) > new Date())
                        )
                      const isLocked = exam.requires_payment && !exam.is_free && !exam.is_bundle_free_trial && !hasAccess

                      return (
                        <div
                          key={exam.id}
                          className="bg-white rounded-lg shadow-sm hover:shadow-md transition border border-gray-200 p-4 flex items-center justify-between gap-4"
                        >
                          {/* Left Side: Title + Metadata */}
                          <div className="flex-1 min-w-0">
                            {/* Title Row with Free Badge */}
                            <div className="flex items-center gap-2 mb-2">
                              <Link to={`/mock-tests/${exam.id}`} className="text-[15px] md:text-[16px] font-bold text-gray-900 font-heading truncate hover:text-[#6336E5]">
                                {exam.title}
                              </Link>
                              {exam.is_free && (
                                <span className="px-2.5 py-0.5 bg-sky-100 text-sky-700 text-[11px] font-semibold rounded-full whitespace-nowrap flex-shrink-0">
                                  Free
                                </span>
                              )}
                            </div>
                            
                            {/* Metadata Row */}
                            <div className="flex items-center gap-2 text-[12px] md:text-[13px] text-gray-600 font-body flex-wrap">
                              {exam.exam_categories && (
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded">
                                  {exam.exam_categories.name}
                                </span>
                              )}
                              <span>•</span>
                              <span>{getQuestionCount(exam)} Questions</span>
                              <span>•</span>
                              <span>{exam.duration_minutes} Mins</span>
                              <span>•</span>
                              <span>{exam.total_marks} Marks</span>
                            </div>
                          </div>
                          
                          {/* Right Side: CTA Button */}
                          <button
                            onClick={() => handleStartExam(exam)}
                            className="px-5 py-2 border-2 border-[#6336E5] text-[#6336E5] bg-white hover:bg-[#EFEAFE] rounded-md font-semibold text-[13px] whitespace-nowrap transition flex-shrink-0"
                          >
                            Take Test
                          </button>
                        </div>
                      )
                    })}
                  </div>
                  
                  {/* Right Column */}
                  <div className="flex flex-col gap-3">
                    {examinations.slice(Math.ceil(examinations.length / 2)).map((exam) => {
                      const hasAccess = exam.is_free || exam.is_bundle_free_trial || !exam.requires_payment || 
                        userExamAccess.find(
                          access => access.examination_id === exam.id && 
                          access.is_active && 
                          (!access.access_expires_at || new Date(access.access_expires_at) > new Date())
                        )
                      const isLocked = exam.requires_payment && !exam.is_free && !exam.is_bundle_free_trial && !hasAccess

                      return (
                        <div
                          key={exam.id}
                          className="bg-white rounded-lg shadow-sm hover:shadow-md transition border border-gray-200 p-4 flex items-center justify-between gap-4"
                        >
                          {/* Left Side: Title + Metadata */}
                          <div className="flex-1 min-w-0">
                            {/* Title Row with Free Badge */}
                            <div className="flex items-center gap-2 mb-2">
                              <Link to={`/mock-tests/${exam.id}`} className="text-[15px] md:text-[16px] font-bold text-gray-900 font-heading truncate hover:text-[#6336E5]">
                                {exam.title}
                              </Link>
                              {exam.is_free && (
                                <span className="px-2.5 py-0.5 bg-sky-100 text-sky-700 text-[11px] font-semibold rounded-full whitespace-nowrap flex-shrink-0">
                                  Free
                                </span>
                              )}
                            </div>
                            
                            {/* Metadata Row */}
                            <div className="flex items-center gap-2 text-[12px] md:text-[13px] text-gray-600 font-body flex-wrap">
                              {exam.exam_categories && (
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded">
                                  {exam.exam_categories.name}
                                </span>
                              )}
                              <span>•</span>
                              <span>{getQuestionCount(exam)} Questions</span>
                              <span>•</span>
                              <span>{exam.duration_minutes} Mins</span>
                              <span>•</span>
                              <span>{exam.total_marks} Marks</span>
                            </div>
                          </div>
                          
                          {/* Right Side: CTA Button */}
                          <button
                            onClick={() => handleStartExam(exam)}
                            className="px-5 py-2 border-2 border-[#6336E5] text-[#6336E5] bg-white hover:bg-[#EFEAFE] rounded-md font-semibold text-[13px] whitespace-nowrap transition flex-shrink-0"
                          >
                            Take Test
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
                
                {/* Bottom Promo Banner */}
                <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 rounded-lg p-4 text-center border border-amber-200">
                  <p className="text-[14px] md:text-[15px] text-gray-800 font-body">
                    Liked the Free Mocks?{' '}
                    <Link 
                      to="/examination-bundles" 
                      className="font-bold text-amber-700 hover:text-amber-800 hover:underline inline-flex items-center gap-1"
                    >
                      Unlock 25+ Premium All-India Mocks →
                    </Link>
                  </p>
                </div>
              </div>
            ) : (
              /* Original 3-Column Grid for Paid Tests */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {examinations.map((exam) => {
              const hasAccess = exam.is_free || exam.is_bundle_free_trial || !exam.requires_payment || 
                userExamAccess.find(
                  access => access.examination_id === exam.id && 
                  access.is_active && 
                  (!access.access_expires_at || new Date(access.access_expires_at) > new Date())
                )
              const isLocked = exam.requires_payment && !exam.is_free && !exam.is_bundle_free_trial && !hasAccess

              return (
                <div
                  key={exam.id}
                  className="bg-white rounded-xl shadow-md hover:shadow-lg transition overflow-hidden border border-[#E2E8F0]"
                >
                  <div className="bg-gradient-to-r from-teal to-navy p-4 md:p-5 text-white">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex flex-col gap-1">
                        {exam.exam_categories && (
                          <span className="px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white text-[11px] md:text-[12px] font-semibold rounded font-body w-fit">
                            {exam.exam_categories.name}
                          </span>
                        )}
                        {exam.exam_subcategories && (
                          <span className="px-2 py-0.5 bg-white/10 backdrop-blur-sm text-white text-[11px] md:text-[12px] font-semibold rounded font-body w-fit">
                            {exam.exam_subcategories.name}
                          </span>
                        )}
                      </div>
                      {exam.is_free ? (
                        <span className="px-2 py-0.5 bg-green-500 text-white text-[11px] md:text-[12px] font-semibold rounded font-body">
                          FREE
                        </span>
                      ) : exam.is_bundle_free_trial ? (
                        <span className="px-2 py-0.5 bg-purple-500 text-white text-[11px] md:text-[12px] font-semibold rounded font-body">
                          FREE TRIAL
                        </span>
                      ) : isLocked ? (
                        <span className="px-2 py-0.5 bg-red-500 text-white text-[11px] md:text-[12px] font-semibold rounded font-body flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          LOCKED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-green-500 text-white text-[11px] md:text-[12px] font-semibold rounded font-body flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          UNLOCKED
                        </span>
                      )}
                    </div>
                    <Link to={`/mock-tests/${exam.id}`} className="block text-[16px] md:text-[17px] font-heading font-bold mt-2 leading-tight hover:underline">
                      {exam.title}
                    </Link>
                  </div>

                  <div className="p-4 md:p-5">
                    <p className="text-[13px] md:text-[14px] text-gray-600 font-body mb-3 line-clamp-2 leading-snug">
                      {exam.description || 'No description available'}
                    </p>
                    
                    {/* Bundle Free Trial Notice */}
                    {exam.is_bundle_free_trial && exam.bundle_info && (
                      <div className="mb-3 p-2 bg-purple-50 border border-purple-200 rounded-lg">
                        <p className="text-[11px] md:text-[12px] text-purple-800 font-medium">
                          🎁 Free trial from: <span className="font-bold">{exam.bundle_info.bundleTitle}</span>
                        </p>
                      </div>
                    )}

                    <div className="space-y-2 mb-3">
                      <div className="flex items-center gap-2 text-gray-700">
                        <FileText className="w-4 h-4 text-teal" />
                        <span className="text-[13px] md:text-[14px] font-body">{getQuestionCount(exam)} Questions</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-700">
                        <Clock className="w-4 h-4 text-orange-600" />
                        <span className="text-[13px] md:text-[14px] font-body">{exam.duration_minutes} Minutes</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-700">
                        <Award className="w-4 h-4 text-golden" />
                        <span className="text-[13px] md:text-[14px] font-body">{exam.total_marks} Marks</span>
                      </div>
                      {!exam.is_free && (
                        <>
                          <div className="flex items-center gap-2 text-gray-700">
                            <span className="text-[13px] md:text-[14px] font-semibold font-body">💰 Price: ₹{exam.price}</span>
                          </div>
                          {exam.access_duration_days && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <span className="text-[12px] md:text-[13px] font-body">⏰ {exam.access_duration_days} days access</span>
                            </div>
                          )}
                          {!exam.access_duration_days && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <span className="text-[12px] md:text-[13px] font-body">♾️ Lifetime access</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => handleStartExam(exam)}
                      className={`w-full px-4 py-2.5 font-semibold rounded-lg transition flex items-center justify-center gap-2 text-[13px] md:text-[14px] font-body ${
                        isLocked
                          ? 'bg-gradient-to-r from-orange-600 to-red-600 hover:opacity-90'
                          : 'bg-navy hover:bg-navy-deep'
                      } text-white`}
                    >
                      {isLocked ? (
                        <>
                          <ShoppingCart className="w-4 h-4" />
                          Add to Cart
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          Start Test
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
            )}
          </>
        )}
      </section>
      )}
    </div>
  )
}

export default Examinations
