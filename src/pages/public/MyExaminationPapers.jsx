import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Package, FileText, Clock, Award, Play, Calendar, CheckCircle, XCircle, Trophy, Loader } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const MyExaminationPapers = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedBundle, setSelectedBundle] = useState(null)

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      showToast.error('Please login to view your papers')
      navigate('/login')
      return
    }
    setUser(user)
    fetchPurchases(user.id)
  }

  const fetchPurchases = async (userId) => {
    try {
      setLoading(true)
      
      // First, get bundle purchases
      const { data: purchaseData, error: purchaseError } = await supabase
        .from('purchases')
        .select('*')
        .eq('user_id', userId)
        .eq('payment_status', 'completed')
        .not('bundle_id', 'is', null)

      if (purchaseError) throw purchaseError
      
      if (!purchaseData || purchaseData.length === 0) {
        setPurchases([])
        setLoading(false)
        return
      }

      // Fetch bundle details separately
      const bundleIds = purchaseData.map(p => p.bundle_id)
      const { data: bundleData, error: bundleError } = await supabase
        .from('exam_bundles')
        .select(`
          id,
          title,
          description,
          thumbnail_url,
          validity_days,
          bundle_exams (
            id,
            display_order,
            examinations (
              id,
              title,
              description,
              duration_minutes,
              total_marks,
              max_attempts,
              exam_questions (count)
            )
          )
        `)
        .in('id', bundleIds)

      if (bundleError) throw bundleError

      // Merge purchases with bundle data
      const mergedData = purchaseData.map(purchase => ({
        ...purchase,
        exam_bundles: bundleData.find(b => b.id === purchase.bundle_id)
      }))

      // Fetch attempt status for each exam and calculate expiry
      const purchasesWithAttempts = await Promise.all(
        mergedData.map(async (purchase) => {
          const exams = purchase.exam_bundles?.bundle_exams || []
          
          // Calculate expires_at based on purchased_at + validity_days
          let expiresAt = null
          if (purchase.exam_bundles?.validity_days) {
            const purchaseDate = new Date(purchase.purchased_at)
            expiresAt = new Date(purchaseDate.setDate(purchaseDate.getDate() + purchase.exam_bundles.validity_days))
          }
          
          const examsWithStatus = await Promise.all(
            exams.map(async (bundleExam) => {
              const exam = bundleExam.examinations
              
              // Get user's attempts for this exam
              const { data: attempts } = await supabase
                .from('exam_attempts')
                .select('*')
                .eq('examination_id', exam.id)
                .eq('user_id', userId)
                .order('created_at', { ascending: false })

              const latestAttempt = attempts?.[0]
              const attemptCount = attempts?.length || 0

              return {
                ...bundleExam,
                examinations: {
                  ...exam,
                  attemptCount,
                  latestAttempt,
                  hasCompleted: latestAttempt?.status === 'completed'
                }
              }
            })
          )

          // Calculate bundle progress
          const totalExams = examsWithStatus.length
          const completedExams = examsWithStatus.filter(e => e.examinations.hasCompleted).length
          const progressPercent = totalExams > 0 ? Math.round((completedExams / totalExams) * 100) : 0

          return {
            ...purchase,
            expires_at: expiresAt,
            exam_bundles: {
              ...purchase.exam_bundles,
              bundle_exams: examsWithStatus,
              totalExams,
              completedExams,
              progressPercent
            }
          }
        })
      )

      setPurchases(purchasesWithAttempts)
      
      // Auto-select first bundle
      if (purchasesWithAttempts.length > 0) {
        setSelectedBundle(purchasesWithAttempts[0])
      }
    } catch (error) {
      console.error('Error fetching purchases:', error)
      showToast.error('Failed to load your papers')
    } finally {
      setLoading(false)
    }
  }

  const isExpired = (expiresAt) => {
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  const getDaysRemaining = (expiresAt) => {
    if (!expiresAt) return 'Lifetime'
    const now = new Date()
    const expiry = new Date(expiresAt)
    const diffTime = expiry - now
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays > 0 ? diffDays : 0
  }

  const handleStartExam = (exam) => {
    const bundleContext = { state: { bundleId: selectedBundle?.exam_bundles?.id } }
    if (['in_progress', 'paused'].includes(exam.latestAttempt?.status)) {
      navigate(`/examinations/${exam.id}/attempt/${exam.latestAttempt.id}`, bundleContext)
      return
    }

    navigate(`/examinations/${exam.id}`, bundleContext)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-12 h-12 animate-spin text-purple-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-green-100 via-blue-100 to-purple-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              My Test Series
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">MY TEST SERIES</span>
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="container mx-auto px-4 py-12">
        {purchases.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600 mb-2">No purchased bundles yet</div>
            <p className="text-gray-500 mb-6">
              Purchase examination bundles to start practicing
            </p>
            <button
              onClick={() => navigate('/examination-bundles')}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
            >
              Browse Bundles
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-4 gap-6">
            {/* Bundles List */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-lg p-4 sticky top-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Your Bundles</h2>
                <div className="space-y-2">
                  {purchases.map((purchase) => {
                    const bundle = purchase.exam_bundles
                    const isActive = selectedBundle?.id === purchase.id
                    const expired = isExpired(purchase.expires_at)

                    return (
                      <button
                        key={purchase.id}
                        onClick={() => setSelectedBundle(purchase)}
                        className={`w-full text-left p-3 rounded-lg transition ${
                          isActive 
                            ? 'bg-purple-50 border-2 border-purple-600' 
                            : 'border border-gray-200 hover:border-purple-300'
                        }`}
                      >
                        <h3 className={`font-medium mb-1 text-sm ${
                          isActive ? 'text-purple-700' : 'text-gray-900'
                        }`}>
                          {bundle.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          <span>{bundle.totalExams} exams</span>
                          <span>•</span>
                          <span>{bundle.completedExams} completed</span>
                        </div>
                        {expired && (
                          <span className="inline-block mt-2 px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                            Expired
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Bundle Details */}
            <div className="lg:col-span-3">
              {selectedBundle && (
                <>
                  {/* Bundle Header */}
                  <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">
                          {selectedBundle.exam_bundles.title}
                        </h2>
                        <p className="text-gray-600 text-sm">
                          Purchased on {new Date(selectedBundle.purchased_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                      {selectedBundle.exam_bundles.thumbnail_url && (
                        <img
                          src={selectedBundle.exam_bundles.thumbnail_url}
                          alt={selectedBundle.exam_bundles.title}
                          className="w-24 h-24 object-cover rounded-lg"
                        />
                      )}
                    </div>

                    {/* Stats */}
                    <div className="grid md:grid-cols-4 gap-4">
                      <div className="p-3 bg-purple-50 rounded-lg">
                        <div className="flex items-center gap-2 text-purple-600 mb-1">
                          <Package className="w-4 h-4" />
                          <span className="text-xs font-medium">Total Exams</span>
                        </div>
                        <p className="text-xl font-bold text-gray-900">
                          {selectedBundle.exam_bundles.totalExams}
                        </p>
                      </div>

                      <div className="p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center gap-2 text-green-600 mb-1">
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-xs font-medium">Completed</span>
                        </div>
                        <p className="text-xl font-bold text-gray-900">
                          {selectedBundle.exam_bundles.completedExams}
                        </p>
                      </div>

                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex items-center gap-2 text-blue-600 mb-1">
                          <Trophy className="w-4 h-4" />
                          <span className="text-xs font-medium">Progress</span>
                        </div>
                        <p className="text-xl font-bold text-gray-900">
                          {selectedBundle.exam_bundles.progressPercent}%
                        </p>
                      </div>

                      <div className={`p-3 rounded-lg ${
                        isExpired(selectedBundle.expires_at) 
                          ? 'bg-red-50' 
                          : 'bg-orange-50'
                      }`}>
                        <div className={`flex items-center gap-2 mb-1 ${
                          isExpired(selectedBundle.expires_at)
                            ? 'text-red-600'
                            : 'text-orange-600'
                        }`}>
                          <Calendar className="w-4 h-4" />
                          <span className="text-xs font-medium">Access</span>
                        </div>
                        <p className="text-xl font-bold text-gray-900">
                          {getDaysRemaining(selectedBundle.expires_at)}
                          {selectedBundle.expires_at && !isExpired(selectedBundle.expires_at) && ' days'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Exams List */}
                  <div className="bg-white rounded-xl shadow-lg p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-4">
                      Examination Papers ({selectedBundle.exam_bundles.totalExams})
                    </h3>

                    <div className="space-y-3">
                      {selectedBundle.exam_bundles.bundle_exams.map((bundleExam, index) => {
                        const exam = bundleExam.examinations
                        const canAttempt = !isExpired(selectedBundle.expires_at) && 
                                          (exam.max_attempts === 0 || exam.attemptCount < exam.max_attempts)

                        return (
                          <div
                            key={bundleExam.id}
                            className="p-4 border border-gray-200 rounded-lg hover:border-purple-300 hover:bg-purple-50/30 transition"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                                    #{index + 1}
                                  </span>
                                  <h4 className="font-medium text-gray-900">{exam.title}</h4>
                                  {exam.hasCompleted && (
                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                  )}
                                </div>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                  <span className="flex items-center gap-1">
                                    <FileText className="w-4 h-4" />
                                    {exam.exam_questions?.[0]?.count || 0} Questions
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {exam.duration_minutes} Min
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Award className="w-4 h-4" />
                                    {exam.total_marks} Marks
                                  </span>
                                </div>
                                {exam.attemptCount > 0 && (
                                  <p className="text-xs text-gray-500 mt-2">
                                    Attempts: {exam.attemptCount}
                                    {exam.max_attempts > 0 && ` / ${exam.max_attempts}`}
                                    {exam.latestAttempt && exam.latestAttempt.total_marks && (
                                      <span className="ml-2 text-purple-600 font-medium">
                                        Last Score: {exam.latestAttempt.marks_obtained}/{exam.latestAttempt.total_marks}
                                      </span>
                                    )}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {exam.hasCompleted && exam.latestAttempt && (
                                  <button
                                    onClick={() => navigate(`/examinations/${exam.id}/results/${exam.latestAttempt.id}`)}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                                  >
                                    View Result
                                  </button>
                                )}
                                {canAttempt ? (
                                  <button
                                    onClick={() => handleStartExam(exam)}
                                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
                                  >
                                    <Play className="w-4 h-4" />
                                    {['in_progress', 'paused'].includes(exam.latestAttempt?.status)
                                      ? 'Resume Exam'
                                      : exam.attemptCount > 0
                                        ? 'Reattempt'
                                        : 'Start Test'}
                                  </button>
                                ) : (
                                  <button
                                    disabled
                                    className="px-4 py-2 bg-gray-400 text-white rounded-lg cursor-not-allowed text-sm"
                                  >
                                    {isExpired(selectedBundle.expires_at) ? 'Expired' : 'Max Attempts Reached'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export default MyExaminationPapers
