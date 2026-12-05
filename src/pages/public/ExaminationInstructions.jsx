import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Clock, FileText, Award, AlertCircle, CheckCircle, XCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const ExaminationInstructions = () => {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [examination, setExamination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [attemptCount, setAttemptCount] = useState(0)
  const [canAttempt, setCanAttempt] = useState(true)
  const [agreedToTerms, setAgreedToTerms] = useState(false)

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
      const { data: examData, error: examError } = await supabase
        .from('examinations')
        .select(`
          *,
          exam_categories(name),
          exam_questions(id)
        `)
        .eq('id', examId)
        .eq('published', true)
        .single()

      if (examError) throw examError
      
      if (!examData) {
        alert('Examination not found or not published')
        navigate('/examinations')
        return
      }

      setExamination(examData)

      // Check previous attempts
      const { data: attempts, error: attemptsError } = await supabase
        .from('exam_attempts')
        .select('*')
        .eq('examination_id', examId)
        .eq('user_id', user.id)
        .eq('status', 'completed')

      if (attemptsError) throw attemptsError

      const completedAttempts = attempts?.length || 0
      setAttemptCount(completedAttempts)

      // Check if user can attempt
      if (examData.max_attempts && completedAttempts >= examData.max_attempts) {
        setCanAttempt(false)
      }

    } catch (error) {
      console.error('Error:', error)
      alert('Error loading examination')
      navigate('/examinations')
    } finally {
      setLoading(false)
    }
  }

  const handleStartExam = async () => {
    if (!agreedToTerms) {
      alert('Please agree to the terms and conditions')
      return
    }

    if (!canAttempt) {
      alert('You have reached maximum attempts for this examination')
      return
    }

    try {
      console.log('Starting exam...', { examId, userId: user.id, attemptCount })
      
      // Create new attempt
      const nextAttemptNumber = attemptCount + 1

      const { data: attempt, error: attemptError } = await supabase
        .from('exam_attempts')
        .insert({
          examination_id: examId,
          user_id: user.id,
          attempt_number: nextAttemptNumber,
          status: 'in_progress',
          started_at: new Date().toISOString()
        })
        .select()
        .single()

      if (attemptError) {
        console.error('Error creating attempt:', attemptError)
        throw new Error(`Failed to create attempt: ${attemptError.message} (Code: ${attemptError.code})`)
      }

      console.log('Attempt created:', attempt)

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
          throw new Error(`Failed to create attempt answers: ${answersError.message}`)
        }

        console.log('Attempt answers created')
      }

      // Navigate to exam interface
      console.log('Navigating to exam interface...')
      navigate(`/examinations/${examId}/attempt/${attempt.id}`)
    } catch (error) {
      console.error('Error starting exam:', error)
      alert(`Error starting examination: ${error.message}\n\nPlease check the console for details.`)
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

          {/* Attempt Status */}
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Your Attempts</div>
                <div className="text-lg font-bold">
                  {attemptCount} / {examination.max_attempts}
                </div>
              </div>
              {canAttempt ? (
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">Can Attempt</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-red-600">
                  <XCircle className="w-5 h-5" />
                  <span className="font-medium">Max Attempts Reached</span>
                </div>
              )}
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

        {/* Terms and Start */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <label className="flex items-start gap-3 mb-6 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-1 w-5 h-5 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
              disabled={!canAttempt}
            />
            <span className="text-gray-700">
              I have read and understood all the instructions. I agree to follow the examination rules and guidelines.
            </span>
          </label>

          <div className="flex gap-4">
            <button
              onClick={() => navigate('/examinations')}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
            >
              Back to Examinations
            </button>
            <button
              onClick={handleStartExam}
              disabled={!agreedToTerms || !canAttempt}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start Examination
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExaminationInstructions
