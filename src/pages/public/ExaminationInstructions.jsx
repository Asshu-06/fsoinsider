import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Clock, FileText, Award, AlertCircle, CheckCircle, XCircle, Lock } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const ExaminationInstructions = () => {
  const { examId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const searchParams = new URLSearchParams(location.search)
  const courseId = location.state?.courseId || searchParams.get('courseId')
  const fromCourse = location.state?.fromCourse === true || searchParams.get('fromCourse') === 'true'
  const bundleId = location.state?.bundleId || searchParams.get('bundleId')
  const courseContextState = {
    ...location.state,
    ...(fromCourse && courseId ? { fromCourse: true, courseId } : {}),
    ...(bundleId ? { bundleId } : {})
  }
  const contextParams = new URLSearchParams()
  if (fromCourse && courseId) {
    contextParams.set('fromCourse', 'true')
    contextParams.set('courseId', courseId)
  }
  if (bundleId) contextParams.set('bundleId', bundleId)
  const courseContextQuery = contextParams.toString() ? `?${contextParams.toString()}` : ''
  const [examination, setExamination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [attemptCount, setAttemptCount] = useState(0)
  const [activeAttempt, setActiveAttempt] = useState(null)
  const [canAttempt, setCanAttempt] = useState(true)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [bundleInfo, setBundleInfo] = useState(null)
  const [showBundlePrompt, setShowBundlePrompt] = useState(false)
  const [courseLock, setCourseLock] = useState(null)

  useEffect(() => {
    checkUserAndFetchExam()
  }, [examId])

  const checkUserAndFetchExam = async () => {
    try {
      // Check if user is logged in
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        alert('Please login to take the examination')
        navigate('/login')
        return
      }
      
      setUser(user)

      // Fetch examination details
      console.log('Fetching exam with ID:', examId)
      
      const { data: examData, error: examError } = await supabase
        .from('examinations')
        .select(`
          *,
          exam_categories(name),
          exam_questions(id)
        `)
        .eq('id', examId)
        // Temporarily removed: .eq('published', true)
        .maybeSingle()

      console.log('Exam fetch result:', { examData, examError })

      if (examError) {
        console.error('Error fetching examination:', examError)
        throw examError
      }
      
      if (!examData) {
        alert('Examination not found. The exam may have been deleted or the ID is incorrect.')
        navigate('/examinations')
        return
      }

      // An unpublished exam may be accessed through a published bundle, but
      // remains unpublished in the general examination listings.
      const { data: bundleLinks } = await supabase
        .from('bundle_exams')
        .select('bundle_id')
        .eq('examination_id', examId)
      const bundleIds = [...new Set((bundleLinks || []).map(link => link.bundle_id).filter(Boolean))]
      const { data: publishedBundles, error: bundleError } = bundleIds.length > 0
        ? await supabase
          .from('exam_bundles')
          .select('id, title, price, free_exam_ids')
          .in('id', bundleIds)
          .eq('status', 'published')
        : { data: [], error: null }
      const accessibleBundles = bundleError ? [] : (publishedBundles || [])
      const bundleData = accessibleBundles.find(bundle => (bundle.free_exam_ids || []).includes(examId)) || accessibleBundles[0] || null
      const isFreeBundleExam = accessibleBundles.some(bundle => (bundle.free_exam_ids || []).includes(examId))

      if (!examData.published && accessibleBundles.length === 0) {
        alert('This examination is not yet published and cannot be taken.')
        navigate('/examinations')
        return
      }

      setExamination(examData)

      // Resolve every entitlement before showing any purchase prompt. A course
      // purchase unlocks all of its linked resources, even when an exam also
      // belongs to a separate paid test-series bundle.
      const { data: courseLinks, error: courseLinksError } = await supabase
        .from('course_examinations')
        .select('course_id')
        .eq('examination_id', examId)
      const courseIds = !courseLinksError
        ? [...new Set((courseLinks || []).map(link => link.course_id).filter(Boolean))]
        : []

      const { data: directPurchases } = await supabase
        .from('purchases')
        .select('id')
        .eq('user_id', user.id)
        .eq('examination_id', examId)
        .eq('payment_status', 'completed')
        .limit(1)
      const { data: examAccess } = await supabase
        .from('user_exam_access')
        .select('is_active,access_expires_at')
        .eq('user_id', user.id)
        .eq('examination_id', examId)
        .eq('is_active', true)
      const hasExamAccess = Boolean(directPurchases?.length) || (examAccess || []).some(access =>
        access.is_active && (!access.access_expires_at || new Date(access.access_expires_at) > new Date())
      )

      let hasCourseAccess = false
      if (courseIds.length > 0) {
        const { data: coursePurchases } = await supabase
          .from('purchases')
          .select('course_id')
          .eq('user_id', user.id)
          .in('course_id', courseIds)
          .eq('payment_status', 'completed')
          .limit(1)
        hasCourseAccess = Boolean(coursePurchases?.length)
      }

      // Include bundle purchases as an entitlement even if the access trigger
      // has not yet created a user_exam_access row.
      let hasBundleAccess = false
      if (bundleIds.length > 0) {
        const { data: bundlePurchases } = await supabase
          .from('purchases')
          .select('bundle_id')
          .eq('user_id', user.id)
          .in('bundle_id', bundleIds)
          .eq('payment_status', 'completed')
          .limit(1)
        hasBundleAccess = Boolean(bundlePurchases?.length)
      }

      const hasPaidEntitlement = hasExamAccess || hasCourseAccess || hasBundleAccess
      if (!examData.published && !isFreeBundleExam && !hasPaidEntitlement) {
        navigate(`/examination-bundles/${bundleData.id}`)
        return
      }
      if (examData.requires_payment && !examData.is_free && courseIds.length > 0 && !hasPaidEntitlement) {
        const { data: linkedCourses } = await supabase
          .from('courses')
          .select('id,title,price')
          .in('id', courseIds)
          .eq('published', true)
          .limit(1)

        setCourseLock(linkedCourses?.[0] || { id: courseIds[0], title: 'the related course' })
        return
      }

      // Users who already own the course or bundle go directly to the exam;
      // only unentitled users should see the free-trial bundle prompt.
      if (isFreeBundleExam && !hasPaidEntitlement) {
        setBundleInfo(bundleData)
        setShowBundlePrompt(true)
      }

      // Check previous attempts (for display only, no longer blocking)
      const { data: attempts, error: attemptsError } = await supabase
        .from('exam_attempts')
        .select('*')
        .eq('examination_id', examId)
        .eq('user_id', user.id)
        .eq('status', 'completed')

      if (attemptsError) throw attemptsError

      const completedAttempts = attempts?.length || 0
      setAttemptCount(completedAttempts)

      const { data: activeAttemptData, error: activeAttemptError } = await supabase
        .from('exam_attempts')
        .select('id, attempt_number, status')
        .eq('examination_id', examId)
        .eq('user_id', user.id)
        .in('status', ['in_progress', 'paused'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (activeAttemptError) throw activeAttemptError
      setActiveAttempt(activeAttemptData || null)

      // Always allow attempts - unlimited
      setCanAttempt(true)

    } catch (error) {
      console.error('Error loading examination:', error)
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      })
      alert(`Error loading examination: ${error.message || 'Unknown error'}`)
      navigate('/examinations')
    } finally {
      setLoading(false)
    }
  }

  const handleStartExam = async () => {
    if (activeAttempt) {
      try {
        const { error } = await supabase
          .from('exam_attempts')
          .update({ status: 'in_progress', started_at: new Date().toISOString() })
          .eq('id', activeAttempt.id)
        if (error) throw error
        navigate(`/examinations/${examId}/attempt/${activeAttempt.id}${courseContextQuery}`, { state: courseContextState })
      } catch (error) {
        console.error('Error resuming exam:', error)
        alert('Unable to resume this examination. Please try again.')
      }
      return
    }

    if (!agreedToTerms) {
      alert('Please agree to the terms and conditions')
      return
    }

    try {
      console.log('Starting exam...', { examId, userId: user?.id })
      
      // First, check if there's already an in-progress attempt
      const { data: inProgressAttempts, error: checkError } = await supabase
        .from('exam_attempts')
        .select('id, attempt_number')
        .eq('examination_id', examId)
        .eq('user_id', user.id)
        .in('status', ['in_progress', 'paused'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking for in-progress attempts:', checkError)
        throw checkError
      }

      // Resume an existing attempt automatically. The entry button is labelled
      // "Resume Exam", so do not show a browser confirmation dialog or delete
      // the saved attempt.
      if (inProgressAttempts) {
        console.log('Found existing in-progress attempt:', inProgressAttempts)
        console.log('Resuming existing attempt:', inProgressAttempts.id)
        const { error: resumeError } = await supabase
          .from('exam_attempts')
          .update({ status: 'in_progress', started_at: new Date().toISOString() })
          .eq('id', inProgressAttempts.id)
        if (resumeError) throw resumeError
        navigate(`/examinations/${examId}/attempt/${inProgressAttempts.id}${courseContextQuery}`, { state: courseContextState })
        return
      }

      // Get the maximum attempt number for this user and exam
      const { data: maxAttemptData, error: maxAttemptError } = await supabase
        .from('exam_attempts')
        .select('attempt_number')
        .eq('examination_id', examId)
        .eq('user_id', user.id)
        .order('attempt_number', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (maxAttemptError && maxAttemptError.code !== 'PGRST116') {
        console.error('Error fetching max attempt:', maxAttemptError)
        throw maxAttemptError
      }

      const nextAttemptNumber = maxAttemptData ? maxAttemptData.attempt_number + 1 : 1
      console.log('Next attempt number will be:', nextAttemptNumber)

      // Create new attempt with retry logic for duplicate key errors
      let attempt = null
      let retryCount = 0
      const maxRetries = 3

      while (!attempt && retryCount < maxRetries) {
        try {
          const attemptNumber = nextAttemptNumber + retryCount
          console.log(`Creating attempt #${attemptNumber} (retry ${retryCount})...`)

          const { data: attemptData, error: attemptError } = await supabase
            .from('exam_attempts')
            .insert({
              examination_id: examId,
              user_id: user.id,
              attempt_number: attemptNumber,
              status: 'in_progress',
              started_at: new Date().toISOString()
            })
            .select()
            .single()

          if (attemptError) {
            if (attemptError.code === '23505') {
              // Duplicate key error - increment and retry
              console.warn(`Attempt #${attemptNumber} already exists, trying next number...`)
              retryCount++
              continue
            } else {
              throw attemptError
            }
          }

          attempt = attemptData
          console.log('Attempt created successfully:', attempt)
        } catch (error) {
          if (retryCount >= maxRetries - 1) {
            throw error
          }
          retryCount++
        }
      }

      if (!attempt) {
        throw new Error('Failed to create attempt after multiple retries')
      }

      // Create attempt answers for all questions
      const { data: questions, error: questionsError } = await supabase
        .from('exam_questions')
        .select('id')
        .eq('examination_id', examId)
        .order('display_order')

      if (questionsError) {
        console.error('Error fetching questions:', questionsError)
        throw new Error(`Failed to fetch questions: ${questionsError.message}`)
      }

      console.log('Questions fetched:', questions?.length)

      if (questions && questions.length > 0) {
        const attemptAnswers = questions.map(q => ({
          attempt_id: attempt.id,
          question_id: q.id,
          selected_option: null
        }))

        const { error: answersError } = await supabase
          .from('exam_attempt_answers')
          .insert(attemptAnswers)

        if (answersError) {
          console.error('Error creating attempt answers:', answersError)
          console.warn('Continuing without pre-creating answers...')
        } else {
          console.log('Attempt answers created successfully')
        }
      }

      // Navigate to exam interface
      console.log('Navigating to exam interface...')
      navigate(`/examinations/${examId}/attempt/${attempt.id}${courseContextQuery}`, { state: courseContextState })
    } catch (error) {
      console.error('Error starting exam:', error)
      alert(`Error starting examination: ${error.message}\n\nPlease try refreshing the page or contact support.`)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  if (!examination) {
    return null
  }

  const questionCount = examination.exam_questions?.length || 0

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Bundle Purchase Prompt Modal */}
        {showBundlePrompt && bundleInfo && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-fade-in">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  🎁 Free Trial Test
                </h3>
                <p className="text-gray-600 text-sm">
                  This mock test is part of our premium bundle
                </p>
              </div>
              
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
                <p className="font-semibold text-purple-900 mb-1">
                  {bundleInfo.title}
                </p>
                <p className="text-sm text-purple-700">
                  Get access to all tests in this series for just <span className="font-bold">₹{bundleInfo.price}</span>
                </p>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-2 text-sm text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Try this test for free before purchasing</span>
                </div>
                <div className="flex items-start gap-2 text-sm text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Unlock all tests in the bundle after purchase</span>
                </div>
                <div className="flex items-start gap-2 text-sm text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Lifetime access to all mock tests</span>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowBundlePrompt(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
                >
                  Continue Free Trial
                </button>
                <button
                  onClick={() => navigate(`/examination-bundles/${bundleInfo.id}`)}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition"
                >
                  View Bundle
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-8 text-white mb-6">
          <div className="flex items-start justify-between mb-4">
            {examination.exam_categories && (
              <span className="px-3 py-1 bg-white/20 backdrop-blur-sm text-white text-sm font-medium rounded-full">
                {examination.exam_categories.name}
              </span>
            )}
            {examination.is_free ? (
              <span className="px-3 py-1 bg-green-500 text-white text-sm font-medium rounded-full">
                FREE
              </span>
            ) : (
              <span className="px-3 py-1 bg-yellow-500 text-white text-sm font-medium rounded-full">
                ₹{examination.price}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-bold mb-2">{examination.title}</h1>
          <p className="text-white/90">{examination.description}</p>
        </div>

        {/* Exam Details */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">Examination Details</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
              <FileText className="w-8 h-8 text-blue-600" />
              <div>
                <div className="text-sm text-gray-600">Questions</div>
                <div className="text-xl font-bold">{questionCount}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-lg">
              <Clock className="w-8 h-8 text-orange-600" />
              <div>
                <div className="text-sm text-gray-600">Duration</div>
                <div className="text-xl font-bold">{examination.duration_minutes} min</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg">
              <Award className="w-8 h-8 text-purple-600" />
              <div>
                <div className="text-sm text-gray-600">Total Marks</div>
                <div className="text-xl font-bold">{examination.total_marks}</div>
              </div>
            </div>
          </div>

          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid md:grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Marks per question:</span>
                <span className="font-medium">{examination.marks_per_question}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Negative marks:</span>
                <span className="font-medium">{examination.negative_marks || 0}</span>
              </div>
              {examination.passing_marks && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Passing marks:</span>
                  <span className="font-medium">{examination.passing_marks}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Max attempts:</span>
                <span className="font-medium">{examination.max_attempts}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">Instructions</h2>
          
          {examination.instructions ? (
            <div className="prose max-w-none text-gray-700 whitespace-pre-wrap">
              {examination.instructions}
            </div>
          ) : (
            <div className="space-y-3 text-gray-700">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p>Read each question carefully before selecting your answer.</p>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p>You can mark questions for review and come back to them later.</p>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p>The timer will start once you begin the examination.</p>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p>Once time expires, the exam will be automatically submitted.</p>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p>Ensure you have a stable internet connection throughout the exam.</p>
              </div>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <p className="font-medium">
                  Do not refresh or close the browser during the examination.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Course-linked paid test access */}
        {courseLock ? (
          <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
            <Lock className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Course purchase required</h2>
            <p className="text-gray-600 mb-5">This paid mock test is included with {courseLock.title}. Purchase the course to unlock it.</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={() => navigate(`/courses/${courseLock.id}`)} className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition">View course{courseLock.price != null ? ` · ₹${courseLock.price}` : ''}</button>
              <button onClick={() => navigate('/examinations')} className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition">Back to Examinations</button>
            </div>
          </div>
        ) : (
        /* Terms and Start */
        <div className="bg-white rounded-2xl shadow-lg p-6">
          {!activeAttempt && <label className="flex items-start gap-3 mb-6 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-1 w-5 h-5 text-purple-600 rounded focus:ring-2 focus:ring-purple-500 cursor-pointer"
            />
            <span className="text-gray-700">
              I have read and understood all the instructions. I agree to follow the examination rules and guidelines.
            </span>
          </label>}

          <div className="flex gap-4">
            <button
              onClick={() => navigate('/examinations')}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
            >
              Back to Examinations
            </button>
            <button
              onClick={handleStartExam}
              disabled={!activeAttempt && !agreedToTerms}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {activeAttempt ? 'Resume Examination' : 'Start Examination'}
            </button>
          </div>
        </div>
        )}
      </div>
    </div>
  )
}

export default ExaminationInstructions
