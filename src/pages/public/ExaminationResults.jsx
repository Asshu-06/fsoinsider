import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom'
import { Award, Clock, CheckCircle, XCircle, Circle, Flag, TrendingUp, FileText, BarChart3, Target, Users, Trophy, ShoppingCart } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useCart } from '../../context/CartContext'
import { showToast } from '../../utils/toast'
import AIExplanation from '../../components/AIExplanation'

const ExaminationResults = () => {
  const { examId, attemptId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const searchParams = new URLSearchParams(location.search)
  const courseId = location.state?.courseId || searchParams.get('courseId')
  const returnToCourse = (location.state?.fromCourse === true || searchParams.get('fromCourse') === 'true') && Boolean(courseId)
  const { addToCart, isInCart } = useCart()
  
  const [examination, setExamination] = useState(null)
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(null)
  const [questions, setQuestions] = useState([])
  const [userAnswers, setUserAnswers] = useState({})
  const [correctAnswers, setCorrectAnswers] = useState({})
  const [loading, setLoading] = useState(true)
  const [showSolutions, setShowSolutions] = useState(false)
  const [performanceStats, setPerformanceStats] = useState(null)
  const [subjectPerformance, setSubjectPerformance] = useState([])
  const [topicPerformance, setTopicPerformance] = useState([])
  const [revealedQuestions, setRevealedQuestions] = useState({}) // Track which questions have revealed answers
  
  // Bundle promotion states
  const [bundleInfo, setBundleInfo] = useState(null)
  const [showBundlePromo, setShowBundlePromo] = useState(false)
  const [user, setUser] = useState(null)
  const [hasPurchasedBundle, setHasPurchasedBundle] = useState(false)
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    checkUser()
    fetchResults()
  }, [examId, attemptId])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
  }

  const fetchBundleInfo = async () => {
    try {
      console.log('Fetching bundle info for exam:', examId)
      
      // Check if this exam belongs to any bundle
      const { data: bundleExamData, error: bundleExamError } = await supabase
        .from('bundle_exams')
        .select(`
          bundle_id,
          exam_bundles (
            id,
            title,
            description,
            price,
            status
          )
        `)
        .eq('exam_id', examId)
        .limit(1)
        .maybeSingle()
      
      console.log('Bundle exam data:', bundleExamData, bundleExamError)
      
      if (bundleExamError || !bundleExamData) {
        console.log('Not part of a bundle')
        return // Not part of a bundle
      }

      const bundle = bundleExamData.exam_bundles
      
      // Check if exam is free in this bundle
      const { data: bundleData } = await supabase
        .from('exam_bundles')
        .select('free_exam_ids')
        .eq('id', bundle.id)
        .single()
      
      console.log('Bundle free exam IDs:', bundleData?.free_exam_ids)
      
      // Also fetch exam's is_free status
      const { data: examData } = await supabase
        .from('examinations')
        .select('is_free')
        .eq('id', examId)
        .single()
      
      const isExamFree = bundleData?.free_exam_ids?.includes(examId) || examData?.is_free
      
      console.log('Is exam free?', isExamFree, 'exam.is_free:', examData?.is_free)
      
      if (!isExamFree) {
        console.log('Not a free exam, no promo')
        return // Not a free exam, no need to show promo
      }

      // Check if user already purchased the bundle
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        const { data: purchaseData } = await supabase
          .from('purchases')
          .select('id')
          .eq('user_id', user.id)
          .eq('bundle_id', bundle.id)
          .eq('payment_status', 'completed')
          .maybeSingle()
        
        console.log('Has purchased?', !!purchaseData)
        setHasPurchasedBundle(!!purchaseData)
        
        if (purchaseData) {
          console.log('User already purchased bundle, no promo')
          return // Don't show promo if already purchased
        }
      }

      console.log('Showing bundle promo for:', bundle.title)
      setBundleInfo(bundle)
      setShowBundlePromo(true) // Show promo for free exam completions
      
    } catch (error) {
      console.error('Error fetching bundle info:', error)
    }
  }

  const fetchResults = async () => {
    try {
      // Fetch examination details
      const { data: examData, error: examError } = await supabase
        .from('examinations')
        .select('*')
        .eq('id', examId)
        .single()

      if (examError) throw examError
      setExamination(examData)

      // Fetch attempt details
      const { data: attemptData, error: attemptError } = await supabase
        .from('exam_attempts')
        .select('*')
        .eq('id', attemptId)
        .single()

      if (attemptError) throw attemptError
      setAttempt(attemptData)

      // Fetch result
      const { data: resultData, error: resultError } = await supabase
        .from('exam_results')
        .select('*')
        .eq('attempt_id', attemptId)
        .single()

      if (resultError) throw resultError
      setResult(resultData)

      // Fetch performance statistics for the examination
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_exam_performance_stats', { p_examination_id: examId })

      if (!statsError && statsData && statsData.length > 0) {
        setPerformanceStats(statsData[0])
      }

      // Fetch subject-wise performance
      const { data: subjectData, error: subjectError } = await supabase
        .rpc('get_subject_wise_performance', { p_attempt_id: attemptId })

      if (!subjectError && subjectData) {
        setSubjectPerformance(subjectData)
      }

      // Fetch topic-wise performance
      const { data: topicData, error: topicError } = await supabase
        .rpc('get_topic_wise_performance', { p_attempt_id: attemptId })

      if (!topicError && topicData) {
        setTopicPerformance(topicData)
      }

      // Fetch questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('exam_questions')
        .select(`
          id,
          question_number,
          question_text,
          explanation,
          marks,
          display_order,
          subject,
          topic,
          exam_question_options(
            id,
            option_key,
            option_text,
            display_order
          )
        `)
        .eq('examination_id', examId)
        .order('display_order')

      if (questionsError) throw questionsError
      setQuestions(questionsData)

      // Fetch user answers
      const { data: answersData } = await supabase
        .from('exam_attempt_answers')
        .select('*')
        .eq('attempt_id', attemptId)

      const answersMap = {}
      answersData?.forEach(answer => {
        answersMap[answer.question_id] = {
          selected: answer.selected_option,
          isCorrect: answer.is_correct,
          marksObtained: answer.marks_obtained,
          timeSpent: answer.time_spent_seconds || 0
        }
      })
      setUserAnswers(answersMap)

      const computedSubjectPerformance = buildSubjectPerformance(questionsData, answersMap)
      if (computedSubjectPerformance.length > 0 && (!subjectData || subjectData.length === 0)) {
        setSubjectPerformance(computedSubjectPerformance)
      }

      // Fetch correct answers (only admins can see, but we show after submission)
      const { data: answerKeysData } = await supabase
        .from('exam_answer_keys')
        .select('question_id, correct_option')
        .in('question_id', questionsData.map(q => q.id))

      const correctAnswersMap = {}
      answerKeysData?.forEach(key => {
        correctAnswersMap[key.question_id] = key.correct_option
      })
      setCorrectAnswers(correctAnswersMap)

    } catch (error) {
      console.error('Error fetching results:', error)
      alert('Error loading results')
      navigate('/examinations')
    } finally {
      setLoading(false)
      // Fetch bundle info after results are loaded
      fetchBundleInfo()
    }
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours}h ${minutes}m ${secs}s`
  }

  const handleRevealAnswer = (questionId) => {
    setRevealedQuestions(prev => ({
      ...prev,
      [questionId]: true
    }))
  }

  // Keep subject analysis available when the optional Supabase RPC is missing
  // or has not yet been deployed to an older project.
  const buildSubjectPerformance = (questionRows, answerMap) => {
    const grouped = new Map()

    questionRows.forEach((question) => {
      const subject = question.subject?.trim() || 'General'
      const current = grouped.get(subject) || {
        subject,
        total_questions: 0,
        correct_answers: 0,
        incorrect_answers: 0,
        unanswered: 0,
        marks_obtained: 0,
        accuracy: 0
      }
      const answer = answerMap[question.id]
      const answered = answer?.selected !== null && answer?.selected !== undefined
      current.total_questions += 1
      if (!answered) current.unanswered += 1
      else if (answer.isCorrect) current.correct_answers += 1
      else current.incorrect_answers += 1
      current.marks_obtained += Number(answer?.marksObtained || 0)
      grouped.set(subject, current)
    })

    return Array.from(grouped.values()).map((subject) => ({
      ...subject,
      accuracy: subject.total_questions
        ? (subject.correct_answers / subject.total_questions) * 100
        : 0
    }))
  }

  const handleAddToCart = async () => {
    if (!bundleInfo) return

    try {
      setAddingToCart(true)

      const cartItem = {
        id: bundleInfo.id,
        title: bundleInfo.title,
        description: bundleInfo.description,
        price: bundleInfo.price,
        sale_price: bundleInfo.price,
        type: 'bundle'
      }

      const success = addToCart(cartItem)
      
      if (success) {
        showToast.success('Bundle added to cart!')
      }
    } catch (error) {
      console.error('Error adding to cart:', error)
      showToast.error('Failed to add bundle to cart')
    } finally {
      setAddingToCart(false)
    }
  }

  const handleBuyNow = async () => {
    if (!bundleInfo) return

    try {
      setAddingToCart(true)

      const cartItem = {
        id: bundleInfo.id,
        title: bundleInfo.title,
        description: bundleInfo.description,
        price: bundleInfo.price,
        sale_price: bundleInfo.price,
        type: 'bundle'
      }

      const success = addToCart(cartItem)
      
      if (success) {
        showToast.success('Bundle added to cart!')
        navigate('/checkout')
      }
    } catch (error) {
      console.error('Error adding to cart:', error)
      showToast.error('Failed to add bundle to cart')
    } finally {
      setAddingToCart(false)
    }
  }

  if (loading || !examination || !result || !attempt) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading results...</div>
      </div>
    )
  }

  const isPassed = result.pass_status === true
  const isFailed = result.pass_status === false

  // Prepare chart data
  const performanceDonutData = [
    { name: 'Correct', value: result.correct_answers, color: '#10b981' },
    { name: 'Incorrect', value: result.incorrect_answers, color: '#ef4444' },
    { name: 'Unanswered', value: result.unanswered_questions, color: '#9ca3af' }
  ]

  // Format average time per question
  const formatAvgTime = (seconds) => {
    if (!seconds) return '0s'
    if (seconds < 60) return `${Math.round(seconds)}s`
    const mins = Math.floor(seconds / 60)
    const secs = Math.round(seconds % 60)
    return `${mins}m ${secs}s`
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Back Button */}
        <div className="mb-6">
          <Link
            to={returnToCourse ? `/course-viewer/${courseId}` : '/examinations'}
            className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {returnToCourse ? 'Go back to that Course' : 'Back to Examinations'}
          </Link>
        </div>

        {/* Result Header */}
        <div className={`rounded-2xl p-8 text-white mb-6 ${
          isPassed ? 'bg-gradient-to-r from-green-600 to-emerald-600' :
          isFailed ? 'bg-gradient-to-r from-red-600 to-rose-600' :
          'bg-gradient-to-r from-blue-600 to-purple-600'
        }`}>
          <div className="text-center">
            <div className="flex justify-center mb-4">
              {isPassed ? (
                <CheckCircle className="w-20 h-20" />
              ) : isFailed ? (
                <XCircle className="w-20 h-20" />
              ) : (
                <Award className="w-20 h-20" />
              )}
            </div>
            <h1 className="text-4xl font-bold mb-2">
              {isPassed ? 'Congratulations!' : isFailed ? 'Keep Trying!' : 'Exam Completed'}
            </h1>
            <p className="text-xl text-white/90 mb-4">{examination.title}</p>
            {isPassed && (
              <p className="text-lg">You have successfully passed the examination</p>
            )}
            {isFailed && (
              <p className="text-lg">You need {examination.passing_marks} marks to pass. Keep practicing!</p>
            )}
          </div>
        </div>

        {/* Bundle Promotion Box (for free exams) */}
        {showBundlePromo && bundleInfo && !hasPurchasedBundle && (
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-300 rounded-2xl p-6 mb-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-purple-500 rounded-lg">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    🎉 Want More Practice Tests?
                  </h3>
                </div>
                <p className="text-gray-700 text-lg mb-4">
                  You just completed a <span className="font-semibold text-green-600">FREE</span> test from <span className="font-bold text-purple-700">"{bundleInfo.title}"</span>
                </p>
                <p className="text-gray-600 mb-4">
                  Unlock the complete bundle to access <span className="font-semibold">all premium mock tests, detailed solutions, and comprehensive study material</span> to ace your exam preparation!
                </p>
                <div className="flex items-center gap-2 text-purple-700 font-semibold text-xl mb-4">
                  <span className="text-3xl">₹{bundleInfo.price}</span>
                  <span className="text-sm text-gray-600">• One-time payment • Lifetime access</span>
                </div>
              </div>
              <button
                onClick={() => setShowBundlePromo(false)}
                className="text-gray-400 hover:text-gray-600 transition"
                title="Close"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            {/* Action Buttons */}
            {isInCart(bundleInfo.id) ? (
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => navigate('/cart')}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold rounded-lg hover:opacity-90 transition shadow-lg flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Go to Cart
                </button>
                <button
                  onClick={() => setShowBundlePromo(false)}
                  className="px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition"
                >
                  Continue
                </button>
              </div>
            ) : (
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleBuyNow}
                  disabled={addingToCart}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold rounded-lg hover:opacity-90 transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {addingToCart ? 'Adding...' : 'Buy Now'}
                </button>
                <button
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  className="flex-1 px-6 py-3 bg-white border-2 border-purple-600 text-purple-600 font-bold rounded-lg hover:bg-purple-50 transition shadow flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {addingToCart ? 'Adding...' : 'Add to Cart'}
                </button>
                <button
                  onClick={() => setShowBundlePromo(false)}
                  className="px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition"
                >
                  Skip
                </button>
              </div>
            )}
          </div>
        )}

        {/* Key Performance Metrics */}
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <Trophy className="w-8 h-8 opacity-80" />
              <div className="text-3xl font-bold">{result.rank || 'N/A'}</div>
            </div>
            <div className="text-purple-100">Your Rank</div>
            {performanceStats && (
              <div className="text-xs text-purple-200 mt-1">
                Out of {performanceStats.unique_students} students
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <Target className="w-8 h-8 opacity-80" />
              <div className="text-3xl font-bold">{result.percentile?.toFixed(1) || 0}%</div>
            </div>
            <div className="text-blue-100">Percentile</div>
            <div className="text-xs text-blue-200 mt-1">
              Better than {result.percentile?.toFixed(0) || 0}% students
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <Award className="w-8 h-8 opacity-80" />
              <div className="text-3xl font-bold">
                {result.total_marks_obtained} / {result.total_marks}
              </div>
            </div>
            <div className="text-green-100">Score</div>
            <div className="text-xs text-green-200 mt-1">
              {result.percentage.toFixed(2)}% | Accuracy: {result.accuracy?.toFixed(2) || 0}%
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <Clock className="w-8 h-8 opacity-80" />
              <div className="text-3xl font-bold">{formatTime(result.time_taken_seconds)}</div>
            </div>
            <div className="text-orange-100">Time Taken</div>
            <div className="text-xs text-orange-200 mt-1">
              Avg: {formatAvgTime(result.average_time_per_question)}/question
            </div>
          </div>
        </div>

        {/* Detailed Statistics Row */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <FileText className="w-6 h-6 text-gray-600" />
              <div className="text-sm text-gray-600 font-medium">Questions</div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-2xl font-bold text-gray-900">{result.total_questions}</div>
                <div className="text-gray-500">Total</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">{result.attempted_questions}</div>
                <div className="text-gray-500">Attempted</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div className="text-sm text-gray-600 font-medium">Correct</div>
            </div>
            <div className="text-3xl font-bold text-green-600 mb-1">{result.correct_answers}</div>
            <div className="text-sm text-gray-500">
              +{(result.correct_answers * examination.marks_per_question).toFixed(2)} marks
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <XCircle className="w-6 h-6 text-red-600" />
              <div className="text-sm text-gray-600 font-medium">Incorrect</div>
            </div>
            <div className="text-3xl font-bold text-red-600 mb-1">{result.incorrect_answers}</div>
            <div className="text-sm text-gray-500">
              {result.negative_marks_deducted > 0 ? `-${result.negative_marks_deducted.toFixed(2)} marks` : 'No penalty'}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <Circle className="w-6 h-6 text-gray-400" />
              <div className="text-sm text-gray-600 font-medium">Unanswered</div>
            </div>
            <div className="text-3xl font-bold text-gray-600 mb-1">{result.unanswered_questions}</div>
            <div className="text-sm text-gray-500">Not attempted</div>
          </div>
        </div>

        {/* Performance Comparison */}
        {performanceStats && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-6 h-6 text-purple-600" />
              <h2 className="text-2xl font-bold">Performance Comparison</h2>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Topper Score</div>
                <div className="text-3xl font-bold text-green-600">{performanceStats.highest_score}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {((performanceStats.highest_score / result.total_marks) * 100).toFixed(1)}%
                </div>
              </div>
              
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Average Score</div>
                <div className="text-3xl font-bold text-blue-600">{performanceStats.avg_score?.toFixed(2)}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {performanceStats.avg_percentage?.toFixed(1)}%
                </div>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Your Score</div>
                <div className="text-3xl font-bold text-purple-600">{result.total_marks_obtained}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {result.percentage.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">
                <span className="font-medium">Total Attempts:</span> {performanceStats.total_attempts} | 
                <span className="font-medium ml-2">Unique Students:</span> {performanceStats.unique_students}
              </div>
            </div>
          </div>
        )}

        {/* Visual Analytics */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Performance Donut Chart */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-6 h-6 text-purple-600" />
              <h3 className="text-xl font-bold">Question-wise Breakdown</h3>
            </div>
            
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={performanceDonutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                >
                  {performanceDonutData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="flex justify-center gap-6 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-500"></div>
                <span>Correct ({result.correct_answers})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-500"></div>
                <span>Incorrect ({result.incorrect_answers})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-gray-400"></div>
                <span>Unanswered ({result.unanswered_questions})</span>
              </div>
            </div>
          </div>

          {/* Subject-wise Performance Bar Chart */}
          {subjectPerformance.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-6 h-6 text-blue-600" />
                <h3 className="text-xl font-bold">Subject-wise Performance</h3>
              </div>
              
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={subjectPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="subject" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="correct_answers" fill="#10b981" name="Correct" />
                  <Bar dataKey="incorrect_answers" fill="#ef4444" name="Incorrect" />
                  <Bar dataKey="unanswered" fill="#9ca3af" name="Unanswered" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Subject-wise Detailed Analysis */}
        {subjectPerformance.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h3 className="text-xl font-bold mb-4">Subject-wise Analysis</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Subject</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Total</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Correct</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Incorrect</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Unanswered</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Marks</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {subjectPerformance.map((subject, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{subject.subject}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700">{subject.total_questions}</td>
                      <td className="px-4 py-3 text-sm text-center text-green-600 font-medium">{subject.correct_answers}</td>
                      <td className="px-4 py-3 text-sm text-center text-red-600 font-medium">{subject.incorrect_answers}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-500">{subject.unanswered}</td>
                      <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">{subject.marks_obtained}</td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          subject.accuracy >= 70 ? 'bg-green-100 text-green-700' :
                          subject.accuracy >= 50 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {subject.accuracy.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Topic-wise Detailed Analysis */}
        {topicPerformance.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h3 className="text-xl font-bold mb-4">Topic-wise Analysis</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Subject</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Topic</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Total</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Correct</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Incorrect</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Marks</th>
                    <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {topicPerformance.map((topic, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-700">{topic.subject}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{topic.topic}</td>
                      <td className="px-4 py-3 text-sm text-center text-gray-700">{topic.total_questions}</td>
                      <td className="px-4 py-3 text-sm text-center text-green-600 font-medium">{topic.correct_answers}</td>
                      <td className="px-4 py-3 text-sm text-center text-red-600 font-medium">{topic.incorrect_answers}</td>
                      <td className="px-4 py-3 text-sm text-center font-medium text-gray-900">{topic.marks_obtained}</td>
                      <td className="px-4 py-3 text-sm text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          topic.accuracy >= 70 ? 'bg-green-100 text-green-700' :
                          topic.accuracy >= 50 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {topic.accuracy.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Solutions Toggle */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold">Review Your Answers</h3>
              <p className="text-gray-600 text-sm mt-1">View detailed solutions and explanations</p>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/examinations/${examId}/attempt/${attemptId}/solutions`}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center gap-2"
              >
                <FileText className="w-5 h-5" />
                View Solutions
              </Link>
              <button
                onClick={() => setShowSolutions(!showSolutions)}
                className="px-6 py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition"
              >
                {showSolutions ? 'Hide Answers' : 'Show Answers'}
              </button>
            </div>
          </div>
        </div>

        {/* Solutions */}
        {showSolutions && (
          <div className="space-y-6 mb-6">
            {questions.map((question, index) => {
              const userAnswer = userAnswers[question.id]
              const correctAnswer = correctAnswers[question.id]
              const isCorrect = userAnswer?.isCorrect
              const wasAnswered = userAnswer?.selected !== null && userAnswer?.selected !== undefined
              const isRevealed = revealedQuestions[question.id] || false

              return (
                <div
                  key={question.id}
                  className={`bg-white rounded-2xl shadow-lg p-6 border-l-4 ${
                    isCorrect ? 'border-green-500' :
                    wasAnswered ? 'border-red-500' :
                    'border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                      ) : wasAnswered ? (
                        <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                      ) : (
                        <Circle className="w-6 h-6 text-gray-400 flex-shrink-0 mt-1" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-gray-900">Question {question.question_number}</h4>
                          <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 text-xs font-semibold rounded-full">
                            {question.subject?.trim() || 'General'}
                          </span>
                        </div>
                        <p className="text-gray-800 mt-2">{question.question_text}</p>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      isCorrect ? 'bg-green-100 text-green-700' :
                      wasAnswered ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {userAnswer?.marksObtained || 0} / {question.marks}
                    </div>
                  </div>

                  {/* Options */}
                  <div className="space-y-2 ml-9">
                    {question.exam_question_options
                      .sort((a, b) => a.display_order - b.display_order)
                      .map((option) => {
                        const isUserSelected = userAnswer?.selected === option.option_key
                        const isCorrectOption = correctAnswer === option.option_key
                        
                        // Show correct answer only if revealed
                        const showCorrectAnswer = isRevealed
                        
                        return (
                          <div
                            key={option.id}
                            className={`p-3 rounded-lg border-2 ${
                              showCorrectAnswer && isCorrectOption ? 'border-green-500 bg-green-50' :
                              isUserSelected && !isCorrect ? 'border-red-500 bg-red-50' :
                              'border-gray-200'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <span className="font-medium">{option.option_key}.</span>
                              <span className="flex-1">{option.option_text}</span>
                              {showCorrectAnswer && isCorrectOption && (
                                <span className="text-xs bg-green-600 text-white px-2 py-1 rounded">
                                  Correct Answer
                                </span>
                              )}
                              {isUserSelected && !isCorrect && (
                                <span className="text-xs bg-red-600 text-white px-2 py-1 rounded">
                                  Your Answer
                                </span>
                              )}
                              {isUserSelected && isCorrect && (
                                <span className="text-xs bg-green-600 text-white px-2 py-1 rounded">
                                  Your Answer
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                  </div>

                  {/* Reveal Answer Button */}
                  {!isRevealed && (
                    <div className="mt-4 ml-9">
                      <button
                        onClick={() => handleRevealAnswer(question.id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
                      >
                        Reveal Answer & Explanation
                      </button>
                    </div>
                  )}

                  {/* Show explanation and AI explanation when revealed */}
                  {isRevealed && (
                    <div className="mt-4 ml-9">
                      {/* AI-powered explanation - will show manual explanation if available */}
                      <AIExplanation
                        questionText={question.question_text}
                        correctAnswer={correctAnswers[question.id]}
                        options={question.exam_question_options
                          ?.slice()
                          .sort((a, b) => a.display_order - b.display_order)
                          .map(opt => opt.option_text) || []}
                        existingExplanation={question.explanation} // Pass manual explanation to AIExplanation
                      />
                    </div>
                  )}

                  {!wasAnswered && (
                    <div className="mt-4 ml-9 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <p className="text-yellow-800 text-sm">You did not answer this question</p>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Actions */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <Link
            to={`/examinations/${examId}`}
            className="block w-full px-6 py-3 bg-[#6246EA] text-white font-medium rounded-lg hover:bg-[#5235D8] transition text-center"
          >
            Attempt Again
          </Link>
        </div>
      </div>
    </div>
  )
}

export default ExaminationResults
