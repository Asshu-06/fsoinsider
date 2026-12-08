import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Clock, FileText, Award, Play, Lock, TrendingUp, CheckCircle, XCircle, Eye } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Examinations = () => {
  const navigate = useNavigate()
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

      if (error) throw error
      setUserExamAccess(data || [])
    } catch (error) {
      console.error('Error fetching exam access:', error)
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

  const fetchExaminations = async () => {
    try {
      let query = supabase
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

      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory)
      }

      if (searchQuery.trim()) {
        query = query.ilike('title', `%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setExaminations(data || [])
    } catch (error) {
      console.error('Error fetching examinations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExaminations()
  }, [selectedCategory, searchQuery])

  const getQuestionCount = (exam) => {
    return exam.exam_questions?.[0]?.count || 0
  }

  const handleStartExam = async (exam) => {
    if (!user) {
      alert('Please login to take the examination')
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
        // Redirect to purchase flow
        alert(`This is a paid mock test. Price: ₹${exam.price}\nAccess Duration: ${exam.access_duration_days ? exam.access_duration_days + ' days' : 'Lifetime'}\n\nPlease purchase access to attempt this exam.`)
        // You can redirect to a purchase page or open a payment modal here
        // For now, we'll just show an alert
        return
      }
    }

    navigate(`/examinations/${exam.id}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Online Examinations
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">EXAMINATIONS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="container mx-auto px-4 -mt-8 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search examinations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                className={`px-4 py-3 rounded-lg font-medium transition ${
                  showMyAttempts
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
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
        <section className="container mx-auto px-4 py-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">My Attempted Tests</h2>
          
          {loadingAttempts ? (
            <div className="text-center py-12">
              <div className="text-xl text-gray-600">Loading your attempts...</div>
            </div>
          ) : myAttempts.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <div className="text-xl text-gray-600 mb-2">No attempted tests yet</div>
              <p className="text-gray-500">Start taking tests to see your attempts here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myAttempts.map((attempt) => {
                const result = attempt.exam_results?.[0]
                const exam = attempt.examinations
                const isPassed = result?.pass_status === true
                
                return (
                  <div
                    key={attempt.id}
                    className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition p-6"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-xl font-bold text-gray-900">{exam?.title}</h3>
                          {result && (
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              isPassed
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}>
                              {isPassed ? 'Passed' : 'Failed'}
                            </span>
                          )}
                        </div>
                        
                        {exam?.exam_categories && (
                          <span className="text-sm text-gray-600 mb-3 inline-block">
                            {exam.exam_categories.name}
                          </span>
                        )}
                        
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm mt-3">
                          <div>
                            <span className="text-gray-600">Score:</span>
                            <span className="ml-2 font-bold text-purple-600">
                              {result?.total_marks_obtained || 0} / {exam?.total_marks}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Percentage:</span>
                            <span className="ml-2 font-bold text-blue-600">
                              {result?.percentage?.toFixed(2) || 0}%
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Rank:</span>
                            <span className="ml-2 font-bold text-orange-600">
                              {result?.rank || 'N/A'}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Correct:</span>
                            <span className="ml-2 font-bold text-green-600">
                              {result?.correct_answers || 0}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Incorrect:</span>
                            <span className="ml-2 font-bold text-red-600">
                              {result?.incorrect_answers || 0}
                            </span>
                          </div>
                        </div>
                        
                        <div className="text-xs text-gray-500 mt-2">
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
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                          <Eye className="w-4 h-4" />
                          View Report
                        </button>
                        <button
                          onClick={() => navigate(`/examinations/${exam.id}/attempt/${attempt.id}/solutions`)}
                          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2 whitespace-nowrap"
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
        <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading examinations...</div>
          </div>
        ) : examinations.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600">No examinations found</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {examinations.map((exam) => {
              const hasAccess = exam.is_free || !exam.requires_payment || 
                userExamAccess.find(
                  access => access.examination_id === exam.id && 
                  access.is_active && 
                  (!access.access_expires_at || new Date(access.access_expires_at) > new Date())
                )
              const isLocked = exam.requires_payment && !exam.is_free && !hasAccess

              return (
                <div
                  key={exam.id}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
                >
                  <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex flex-col gap-1">
                        {exam.exam_categories && (
                          <span className="px-3 py-1 bg-white/20 backdrop-blur-sm text-white text-xs font-medium rounded-full w-fit">
                            {exam.exam_categories.name}
                          </span>
                        )}
                        {exam.exam_subcategories && (
                          <span className="px-3 py-1 bg-white/10 backdrop-blur-sm text-white text-xs font-medium rounded-full w-fit">
                            {exam.exam_subcategories.name}
                          </span>
                        )}
                      </div>
                      {exam.is_free ? (
                        <span className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                          FREE
                        </span>
                      ) : isLocked ? (
                        <span className="px-3 py-1 bg-red-500 text-white text-xs font-medium rounded-full flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          LOCKED
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          UNLOCKED
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold mt-3">
                      {exam.title}
                    </h3>
                  </div>

                  <div className="p-6">
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                      {exam.description || 'No description available'}
                    </p>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-gray-700">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span className="text-sm">{getQuestionCount(exam)} Questions</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-700">
                        <Clock className="w-4 h-4 text-orange-600" />
                        <span className="text-sm">{exam.duration_minutes} Minutes</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-700">
                        <Award className="w-4 h-4 text-purple-600" />
                        <span className="text-sm">{exam.total_marks} Marks</span>
                      </div>
                      {!exam.is_free && (
                        <>
                          <div className="flex items-center gap-2 text-gray-700">
                            <span className="text-sm font-bold">💰 Price: ₹{exam.price}</span>
                          </div>
                          {exam.access_duration_days && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <span className="text-sm">⏰ {exam.access_duration_days} days access</span>
                            </div>
                          )}
                          {!exam.access_duration_days && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <span className="text-sm">♾️ Lifetime access</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => handleStartExam(exam)}
                      className={`w-full px-6 py-3 font-medium rounded-lg transition flex items-center justify-center gap-2 ${
                        isLocked
                          ? 'bg-gradient-to-r from-orange-600 to-red-600 hover:opacity-90'
                          : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90'
                      } text-white`}
                    >
                      {isLocked ? (
                        <>
                          <Lock className="w-5 h-5" />
                          Purchase Access
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5" />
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
      </section>
      )}
    </div>
  )
}

export default Examinations
