import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Clock, FileText, Award, Play, Calendar, CheckCircle, XCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const PurchasedExams = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [purchasedExams, setPurchasedExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      showToast.error('Please login to view purchased exams')
      navigate('/login')
      return
    }
    setUser(user)
    fetchPurchasedExams(user.id)
  }

  const fetchPurchasedExams = async (userId) => {
    try {
      setLoading(true)
      
      // Fetch user's exam access with examination details
      const { data, error } = await supabase
        .from('user_exam_access')
        .select(`
          *,
          examinations (
            id,
            title,
            description,
            duration_minutes,
            total_marks,
            price,
            exam_categories (name),
            exam_questions (count)
          )
        `)
        .eq('user_id', userId)
        .order('access_granted_at', { ascending: false })

      if (error) throw error

      setPurchasedExams(data || [])
    } catch (error) {
      console.error('Error fetching purchased exams:', error)
      showToast.error('Failed to load purchased exams')
    } finally {
      setLoading(false)
    }
  }

  const getDaysRemaining = (expiresAt) => {
    if (!expiresAt) return 'Lifetime'
    const now = new Date()
    const expiry = new Date(expiresAt)
    const diffTime = expiry - now
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays > 0 ? diffDays : 0
  }

  const isExpired = (expiresAt) => {
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  const getQuestionCount = (exam) => {
    return exam.exam_questions?.[0]?.count || 0
  }

  const handleStartExam = (examId) => {
    navigate(`/examinations/${examId}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-green-100 via-blue-100 to-purple-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              My Purchased Exams
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <Link to="/examinations" className="hover:text-purple-600">EXAMINATIONS</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">PURCHASED</span>
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading your purchased exams...</div>
          </div>
        ) : purchasedExams.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
            <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600 mb-2">No purchased exams yet</div>
            <p className="text-gray-500 mb-6">
              Purchase mock tests to access them here
            </p>
            <button
              onClick={() => navigate('/examinations')}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
            >
              Browse Mock Tests
            </button>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 rounded-lg">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Active Exams</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {purchasedExams.filter(e => !isExpired(e.access_expires_at)).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-red-100 rounded-lg">
                    <XCircle className="w-8 h-8 text-red-600" />
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Expired Exams</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {purchasedExams.filter(e => isExpired(e.access_expires_at)).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-100 rounded-lg">
                    <Award className="w-8 h-8 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Total Purchased</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {purchasedExams.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Exams Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {purchasedExams.map((access) => {
                const exam = access.examinations
                const expired = isExpired(access.access_expires_at)
                const daysRemaining = getDaysRemaining(access.access_expires_at)

                return (
                  <div
                    key={access.id}
                    className={`bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden ${
                      expired ? 'opacity-75' : ''
                    }`}
                  >
                    <div className={`p-6 text-white ${
                      expired 
                        ? 'bg-gradient-to-r from-gray-600 to-gray-700'
                        : 'bg-gradient-to-r from-green-600 to-blue-600'
                    }`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex flex-col gap-1">
                          {exam?.exam_categories && (
                            <span className="px-3 py-1 bg-white/20 backdrop-blur-sm text-white text-xs font-medium rounded-full w-fit">
                              {exam.exam_categories.name}
                            </span>
                          )}
                        </div>
                        {expired ? (
                          <span className="px-3 py-1 bg-red-500 text-white text-xs font-medium rounded-full flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            EXPIRED
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold mt-3">
                        {exam?.title}
                      </h3>
                    </div>

                    <div className="p-6">
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {exam?.description || 'No description available'}
                      </p>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-gray-700">
                          <FileText className="w-4 h-4 text-blue-600" />
                          <span className="text-sm">{getQuestionCount(exam)} Questions</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <Clock className="w-4 h-4 text-orange-600" />
                          <span className="text-sm">{exam?.duration_minutes} Minutes</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <Award className="w-4 h-4 text-purple-600" />
                          <span className="text-sm">{exam?.total_marks} Marks</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-700">
                          <Calendar className="w-4 h-4 text-green-600" />
                          <span className="text-sm">
                            Purchased: {new Date(access.access_granted_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Access Status */}
                      <div className={`p-3 rounded-lg mb-4 ${
                        expired ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'
                      }`}>
                        {expired ? (
                          <div className="text-center">
                            <p className="text-sm text-red-700 font-medium">
                              Access Expired
                            </p>
                            <p className="text-xs text-red-600 mt-1">
                              Expired on: {new Date(access.access_expires_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </p>
                          </div>
                        ) : (
                          <div className="text-center">
                            <p className="text-sm text-green-700 font-medium">
                              {daysRemaining === 'Lifetime' ? (
                                'Lifetime Access'
                              ) : (
                                `${daysRemaining} Day${daysRemaining !== 1 ? 's' : ''} Remaining`
                              )}
                            </p>
                            {access.access_expires_at && (
                              <p className="text-xs text-green-600 mt-1">
                                Valid until: {new Date(access.access_expires_at).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => handleStartExam(exam.id)}
                        disabled={expired}
                        className={`w-full px-6 py-3 font-medium rounded-lg transition flex items-center justify-center gap-2 ${
                          expired
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-green-600 to-blue-600 hover:opacity-90'
                        } text-white`}
                      >
                        {expired ? (
                          <>
                            <XCircle className="w-5 h-5" />
                            Access Expired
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
          </>
        )}
      </section>
    </div>
  )
}

export default PurchasedExams
