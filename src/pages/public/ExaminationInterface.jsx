import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Clock, ChevronLeft, ChevronRight, Flag, CheckCircle, Circle, AlertTriangle, Grid3x3, X, Pause, LogOut } from 'lucide-react'
import { supabase } from '../../lib/supabase'
const ExaminationInterface = () => {
  const { examId, attemptId } = useParams()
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
  const [questions, setQuestions] = useState([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [markedForReview, setMarkedForReview] = useState(new Set())
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [pausing, setPausing] = useState(false)
  const [autoSubmitted, setAutoSubmitted] = useState(false)
  const [showMobilePalette, setShowMobilePalette] = useState(false)
  const [showLeavePrompt, setShowLeavePrompt] = useState(false)
  const [accumulatedTime, setAccumulatedTime] = useState(0)
  const attemptStartedAtRef = useRef(null)
  const leavingRef = useRef(false)

  const requestLeave = useCallback(() => {
    if (!leavingRef.current) setShowLeavePrompt(true)
  }, [])

  useEffect(() => {
    window.history.pushState({ examAttempt: true }, '', window.location.href)
    const handlePopState = () => {
      window.history.pushState({ examAttempt: true }, '', window.location.href)
      requestLeave()
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [requestLeave])

  useEffect(() => {
    fetchExamData()
  }, [examId, attemptId])

  // Timer countdown
  useEffect(() => {
    // Don't start countdown until data is fully loaded
    if (loading || !examination || questions.length === 0) {
      console.log('Timer not starting - waiting for data to load')
      return
    }
    
    // Safety check: Don't auto-submit if time remaining is suspiciously low or negative on first load
    // This prevents immediate submission due to calculation errors
    if (timeRemaining <= 0 && !autoSubmitted) {
      console.error('⚠️ WARNING: Time already expired on load. This should not happen for a fresh attempt.')
      console.log('Time remaining:', timeRemaining)
      console.log('If this is a new attempt, there may be a time calculation issue.')
      
      // Only auto-submit if this is truly expired (not on first load)
      setAutoSubmitted(true)
      setTimeout(() => handleSubmit(true), 1000)
      return
    }

    console.log('Starting timer countdown with', timeRemaining, 'seconds remaining')
    
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = prev - 1
        
        if (newTime <= 0) {
          console.log('Timer reached 0 - auto-submitting')
          clearInterval(timer)
          if (!autoSubmitted) {
            setAutoSubmitted(true)
            handleSubmit(true)
          }
          return 0
        }
        
        // Log time warnings
        if (newTime === 300) console.log('⚠️  5 minutes remaining')
        if (newTime === 60) console.log('⚠️  1 minute remaining')
        
        return newTime
      })
    }, 1000)

    return () => {
      console.log('Timer cleanup')
      clearInterval(timer)
    }
  }, [loading, examination, questions.length]) // Only restart timer when these deps change

  // Auto-save answers periodically
  useEffect(() => {
    const saveInterval = setInterval(() => {
      if (Object.keys(answers).length > 0) {
        saveAnswers()
      }
    }, 30000) // Save every 30 seconds

    return () => clearInterval(saveInterval)
  }, [answers])

  const fetchExamData = async () => {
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

      // Check if attempt is still in progress
      if (!['in_progress', 'paused'].includes(attemptData.status)) {
        alert('This attempt has already been completed')
        navigate(`/examinations/${examId}/results/${attemptId}${courseContextQuery}`, { state: courseContextState })
        return
      }

      if (attemptData.status === 'paused') {
        const { error: resumeError } = await supabase
          .from('exam_attempts')
          .update({ status: 'in_progress', started_at: new Date().toISOString() })
          .eq('id', attemptId)
        if (resumeError) throw resumeError
      }

      // Calculate time remaining, including time already spent before a pause
      const startedAt = attemptData.status === 'paused'
        ? new Date()
        : new Date(attemptData.started_at)
      const savedTimeSpent = Number(attemptData.time_spent_seconds || 0)
      attemptStartedAtRef.current = startedAt
      setAccumulatedTime(savedTimeSpent)
      const now = new Date()
      const elapsedSeconds = savedTimeSpent + Math.floor((now - startedAt) / 1000)
      const totalSeconds = examData.duration_minutes * 60 // Total duration in seconds
      const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds)
      
      console.log('Time calculation:', {
        startedAt: startedAt.toISOString(),
        now: now.toISOString(),
        elapsedSeconds,
        elapsedMinutes: (elapsedSeconds / 60).toFixed(2),
        durationMinutes: examData.duration_minutes,
        totalSeconds,
        remainingSeconds,
        remainingMinutes: (remainingSeconds / 60).toFixed(2)
      })
      
      // Safety check: If time calculation seems wrong (like negative elapsed time), use full duration
      if (elapsedSeconds < 0 || isNaN(elapsedSeconds)) {
        console.error('⚠️ Time calculation error detected! Using full duration.')
        setTimeRemaining(totalSeconds)
      } else {
        setTimeRemaining(remainingSeconds)
      }

      // Fetch questions with options and user's previous answers
      const { data: questionsData, error: questionsError } = await supabase
        .from('exam_questions')
        .select(`
          id,
          question_number,
          question_text,
          subject,
          marks,
          display_order,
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

      // Fetch existing answers
      const { data: answersData } = await supabase
        .from('exam_attempt_answers')
        .select('*')
        .eq('attempt_id', attemptId)

      const answersMap = {}
      const markedSet = new Set()

      answersData?.forEach(answer => {
        if (answer.selected_option) {
          answersMap[answer.question_id] = answer.selected_option
        }
        if (answer.is_marked_for_review) {
          markedSet.add(answer.question_id)
        }
      })

      setQuestions(questionsData)
      setAnswers(answersMap)
      setMarkedForReview(markedSet)

    } catch (error) {
      console.error('Error fetching exam data:', error)
      alert('Error loading examination')
      navigate('/examinations')
    } finally {
      setLoading(false)
    }
  }

  const saveAnswers = async () => {
    try {
      const updates = Object.entries(answers).map(([questionId, selectedOption]) => ({
        attempt_id: attemptId,
        question_id: questionId,
        selected_option: selectedOption,
        is_marked_for_review: markedForReview.has(questionId),
        answered_at: new Date().toISOString()
      }))

      if (updates.length > 0) {
        const { error } = await supabase
          .from('exam_attempt_answers')
          .upsert(updates, { onConflict: 'attempt_id,question_id' })
        if (error) throw error
      }
    } catch (error) {
      console.error('Error saving answers:', error)
    }
  }

  const getElapsedTime = () => {
    if (!attemptStartedAtRef.current) return accumulatedTime
    return accumulatedTime + Math.max(0, Math.floor((Date.now() - attemptStartedAtRef.current.getTime()) / 1000))
  }

  const handlePause = async () => {
    if (pausing || submitting) return
    setPausing(true)
    try {
      await saveAnswers()
      const elapsed = Math.max(0, Math.min(examination.duration_minutes * 60, getElapsedTime()))
      const { error } = await supabase
        .from('exam_attempts')
        .update({ status: 'paused', time_spent_seconds: elapsed })
        .eq('id', attemptId)
      if (error) throw error
      leavingRef.current = true
      setShowLeavePrompt(false)
      navigate(`/examinations/${examId}${courseContextQuery}`, { state: courseContextState })
    } catch (error) {
      console.error('Error pausing exam:', error)
      alert('Unable to pause the examination. Please try again.')
      setPausing(false)
    }
  }

  const handleExit = async () => {
    try {
      await saveAnswers()
    } finally {
      leavingRef.current = true
      setShowLeavePrompt(false)
      navigate(`/examinations/${examId}`, { state: location.state })
    }
  }

  const handleAnswerSelect = (questionId, optionKey) => {
    setAnswers(prev => {
      const currentAnswer = prev[questionId]
      // If clicking the same option, deselect it
      if (currentAnswer === optionKey) {
        const newAnswers = { ...prev }
        delete newAnswers[questionId]
        return newAnswers
      }
      // Otherwise, select the new option
      return {
        ...prev,
        [questionId]: optionKey
      }
    })
  }

  const handleMarkForReview = (questionId) => {
    setMarkedForReview(prev => {
      const newSet = new Set(prev)
      if (newSet.has(questionId)) {
        newSet.delete(questionId)
      } else {
        newSet.add(questionId)
      }
      return newSet
    })
  }

  const handleClearResponse = (questionId) => {
    setAnswers(prev => {
      const newAnswers = { ...prev }
      delete newAnswers[questionId]
      return newAnswers
    })
  }

  const handleSubmit = async (isAutoSubmit = false) => {
    if (!isAutoSubmit) {
      const answered = Object.keys(answers).length
      const unanswered = questions.length - answered
      
      if (unanswered > 0) {
        const confirmSubmit = window.confirm(
          `You have ${unanswered} unanswered question(s). Are you sure you want to submit?`
        )
        if (!confirmSubmit) return
      } else {
        const confirmSubmit = window.confirm('Are you sure you want to submit the examination?')
        if (!confirmSubmit) return
      }
    }

    setSubmitting(true)

    try {
      // Save all answers one final time
      await saveAnswers()

      // Calculate time spent
      const { data: attemptData } = await supabase
        .from('exam_attempts')
        .select('started_at, time_spent_seconds')
        .eq('id', attemptId)
        .single()

      const startedAt = new Date(attemptData.started_at)
      const now = new Date()
      const timeSpentSeconds = Number(attemptData.time_spent_seconds || 0) + Math.floor((now - startedAt) / 1000)

      // Evaluate answers and calculate marks
      const { data: answerKeys } = await supabase
        .from('exam_answer_keys')
        .select('question_id, correct_option')
        .in('question_id', questions.map(q => q.id))

      const answerKeyMap = {}
      answerKeys?.forEach(key => {
        answerKeyMap[key.question_id] = key.correct_option
      })

      // Update attempt answers with correctness and marks
      const evaluatedAnswers = questions.map(question => {
        const selectedOption = answers[question.id]
        const correctOption = answerKeyMap[question.id]
        const isCorrect = selectedOption === correctOption
        
        let marksObtained = 0
        if (selectedOption) {
          if (isCorrect) {
            marksObtained = examination.marks_per_question
          } else {
            marksObtained = -examination.negative_marks
          }
        }

        return {
          attempt_id: attemptId,
          question_id: question.id,
          selected_option: selectedOption || null,
          is_correct: selectedOption ? isCorrect : null,
          marks_obtained: marksObtained,
          is_marked_for_review: markedForReview.has(question.id)
        }
      })

      await supabase
        .from('exam_attempt_answers')
        .upsert(evaluatedAnswers, { onConflict: 'attempt_id,question_id' })

      // Update attempt status
      await supabase
        .from('exam_attempts')
        .update({
          status: 'completed',
          submitted_at: new Date().toISOString(),
          time_spent_seconds: timeSpentSeconds
        })
        .eq('id', attemptId)

      // Calculate and store results using database function
      await supabase.rpc('calculate_exam_results', {
        p_attempt_id: attemptId
      })

      // Navigate to results page
      navigate(`/examinations/${examId}/results/${attemptId}${courseContextQuery}`, { state: courseContextState })

    } catch (error) {
      console.error('Error submitting exam:', error)
      alert('Error submitting examination. Please try again.')
      setSubmitting(false)
    }
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getQuestionStatus = (question) => {
    const hasAnswer = answers[question.id]
    const isMarked = markedForReview.has(question.id)
    
    if (hasAnswer && isMarked) return 'answered-marked'
    if (hasAnswer) return 'answered'
    if (isMarked) return 'marked'
    return 'not-answered'
  }

  if (loading || !examination || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading examination...</div>
      </div>
    )
  }

  const currentQuestion = questions[currentQuestionIndex]
  const answered = Object.keys(answers).length
  const notAnswered = questions.length - answered
  const marked = markedForReview.size

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-gray-50">
      {/* Fixed Header with Timer */}
      <div className="flex-shrink-0 bg-white shadow-md z-30">
        <div className="px-4 py-3 md:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h1 className="text-base md:text-xl font-bold text-gray-900 truncate">{examination.title}</h1>
              <div className="text-xs md:text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </div>
            </div>
              <div className="flex items-center gap-2 md:gap-6">
              <div className={`flex items-center gap-1 md:gap-2 px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-sm md:text-base ${
                timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
              }`}>
                <Clock className="w-4 h-4 md:w-5 md:h-5" />
                <span className="font-bold font-mono">{formatTime(timeRemaining)}</span>
              </div>
              <button
                onClick={requestLeave}
                disabled={submitting}
                className="flex items-center gap-2 px-2 sm:px-3 md:px-4 py-2 bg-amber-100 text-amber-800 font-medium rounded-lg hover:bg-amber-200 transition disabled:opacity-50 text-xs sm:text-sm"
              >
                <Pause className="w-4 h-4" />
                Pause
              </button>
              <button
                onClick={() => handleSubmit(false)}
                disabled={submitting}
                className="hidden sm:flex px-4 md:px-6 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition disabled:opacity-50 text-sm md:text-base"
              >
                {submitting ? 'Submitting..' : 'Submit'}
              </button>
              {/* Mobile Palette Toggle */}
              <button
                onClick={() => setShowMobilePalette(true)}
                className="md:hidden p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                title="Question Palette"
              >
                <Grid3x3 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container - Split into Question Area and Palette */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Side: Question Panel (Static, only scrolls if single question is too tall) */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 md:px-6 py-4 md:py-6">
          <div className="max-w-4xl mx-auto">
            {/* Question Card */}
            <div className="bg-white rounded-xl md:rounded-2xl shadow-lg p-4 sm:p-5 md:p-6 mb-4 md:mb-6">
              <div className="flex items-start justify-between mb-3 md:mb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h2 className="text-base sm:text-lg font-bold text-gray-900">
                      Question {currentQuestion.question_number}
                    </h2>
                    <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 text-xs sm:text-sm font-semibold rounded-full">
                      {currentQuestion.subject?.trim() || 'General'}
                    </span>
                  </div>
                </div>
                <span className="px-2 sm:px-3 py-1 bg-purple-100 text-purple-700 text-xs sm:text-sm font-medium rounded-full whitespace-nowrap">
                  {currentQuestion.marks} marks
                </span>
              </div>
              
              <div className="text-gray-800 text-base sm:text-lg mb-4 sm:mb-6 leading-relaxed">
                {currentQuestion.question_text}
              </div>

              {/* Options */}
              <div className="space-y-2 sm:space-y-3">
                {currentQuestion.exam_question_options
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((option) => {
                    const isSelected = answers[currentQuestion.id] === option.option_key
                    return (
                      <label
                        key={option.id}
                        className={`flex items-start gap-2 sm:gap-3 p-3 sm:p-4 rounded-lg border-2 cursor-pointer transition ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50'
                            : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          checked={isSelected}
                          onChange={() => handleAnswerSelect(currentQuestion.id, option.option_key)}
                          className="mt-0.5 sm:mt-1 w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="font-medium text-gray-700 mr-1 sm:mr-2 text-sm sm:text-base">
                            {option.option_key}.
                          </span>
                          <span className="text-gray-800 text-sm sm:text-base break-words">{option.option_text}</span>
                        </div>
                      </label>
                    )
                  })}
              </div>

              {/* Mark for Review */}
              <div className="mt-4 sm:mt-6 flex items-center gap-2 sm:gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={markedForReview.has(currentQuestion.id)}
                    onChange={() => handleMarkForReview(currentQuestion.id)}
                    className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600 rounded focus:ring-2 focus:ring-orange-500"
                  />
                  <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
                  <span className="text-gray-700 font-medium text-sm sm:text-base">Mark for Review</span>
                </label>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between gap-3 sm:gap-4 pb-4">
              <button
                onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 sm:gap-2 text-sm sm:text-base"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Previous</span>
                <span className="sm:hidden">Prev</span>
              </button>
              
              <button
                onClick={() => {
                  if (currentQuestionIndex === questions.length - 1) {
                    handleSubmit(false)
                  } else {
                    setCurrentQuestionIndex(prev => prev + 1)
                  }
                }}
                className="px-4 sm:px-6 py-2 sm:py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition flex items-center gap-1 sm:gap-2 text-sm sm:text-base"
              >
                {currentQuestionIndex === questions.length - 1 ? 'Submit' : 'Next'}
                {currentQuestionIndex < questions.length - 1 && <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>
            </div>

            {/* Clear Response Button - Mobile Only */}
            <div className="md:hidden mt-3 pb-4">
              <button
                onClick={() => handleClearResponse(currentQuestion.id)}
                disabled={!answers[currentQuestion.id]}
                className="w-full px-4 py-2 bg-red-50 border border-red-200 text-red-600 font-medium rounded-lg hover:bg-red-100 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                Clear Response
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Question Palette Sidebar (Desktop) - Clean Vertical Layout */}
        <div className="hidden md:flex md:flex-col md:flex-shrink-0 md:w-80 bg-white border-l border-gray-200 overflow-hidden">
          {/* Header Section - Sticky */}
          <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">Question Palette</h3>
          </div>

          {/* Status Legend Section - Sticky */}
          <div className="flex-shrink-0 px-6 py-4 border-b border-gray-200 bg-gray-50">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-green-500 flex-shrink-0"></div>
                <span className="text-sm text-gray-700">Answered ({answered})</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-orange-500 flex-shrink-0"></div>
                <span className="text-sm text-gray-700">Marked ({marked})</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-gray-300 flex-shrink-0"></div>
                <span className="text-sm text-gray-700">Not Answered ({notAnswered})</span>
              </div>
            </div>
          </div>

          {/* Scrollable Question Grid Section */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-6">
            <div 
              className="grid gap-2.5"
              style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}
            >
              {questions.map((question, index) => {
                const status = getQuestionStatus(question)
                const isCurrent = index === currentQuestionIndex
                
                return (
                  <button
                    key={question.id}
                    onClick={() => setCurrentQuestionIndex(index)}
                    style={{ aspectRatio: '1 / 1' }}
                    className={`flex items-center justify-center rounded-lg font-medium text-sm transition-all ${
                      isCurrent
                        ? 'border-2 border-purple-600 bg-purple-50'
                        : 'border border-transparent'
                    } ${
                      status === 'answered' ? 'bg-green-500 text-white hover:bg-green-600' :
                      status === 'answered-marked' ? 'bg-green-500 text-white hover:bg-green-600' :
                      status === 'marked' ? 'bg-orange-500 text-white hover:bg-orange-600' :
                      'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {index + 1}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Question Palette Drawer */}
      {showMobilePalette && (
        <div className="md:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setShowMobilePalette(false)}>
          <div className="bg-white w-full max-h-[85vh] rounded-t-3xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* Drawer Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-3xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">Question Palette</h3>
                <button
                  onClick={() => setShowMobilePalette(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {/* Legend */}
              <div className="mt-4 flex flex-wrap gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-green-500"></div>
                  <span>Answered ({answered})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-orange-500"></div>
                  <span>Marked ({marked})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-gray-300"></div>
                  <span>Not Answered ({notAnswered})</span>
                </div>
              </div>
            </div>

            {/* Scrollable Question Grid */}
            <div className="overflow-y-auto px-6 py-4" style={{ maxHeight: 'calc(85vh - 140px)' }}>
              <div className="grid grid-cols-5 gap-3">
                {questions.map((question, index) => {
                  const status = getQuestionStatus(question)
                  const isCurrent = index === currentQuestionIndex
                  
                  return (
                    <button
                      key={question.id}
                      onClick={() => {
                        setCurrentQuestionIndex(index)
                        setShowMobilePalette(false)
                      }}
                      className={`w-full aspect-square flex items-center justify-center rounded-lg font-medium text-sm transition ${
                        isCurrent
                          ? 'ring-2 ring-purple-600 ring-offset-2'
                          : ''
                      } ${
                        status === 'answered' ? 'bg-green-500 text-white' :
                        status === 'answered-marked' ? 'bg-green-500 text-white' :
                        status === 'marked' ? 'bg-orange-500 text-white' :
                        'bg-gray-300 text-gray-700'
                      }`}
                    >
                      {index + 1}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Drawer Footer with Submit Button */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4">
              <button
                onClick={() => {
                  setShowMobilePalette(false)
                  handleSubmit(false)
                }}
                disabled={submitting}
                className="w-full px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Exam'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Warning Modal for Time Running Out */}
      {timeRemaining > 0 && timeRemaining < 60 && (
        <div className="fixed bottom-4 right-4 bg-red-600 text-white px-6 py-4 rounded-lg shadow-xl flex items-center gap-3 z-50 animate-pulse">
          <AlertTriangle className="w-6 h-6" />
          <div>
            <div className="font-bold">Time Running Out!</div>
            <div className="text-sm">Less than 1 minute remaining</div>
          </div>
        </div>
      )}

      {showLeavePrompt && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
              <Pause className="h-6 w-6 text-amber-600" />
            </div>
            <h2 className="mb-2 text-center text-xl font-bold text-gray-900">Leave this examination?</h2>
            <p className="mb-6 text-center text-sm leading-relaxed text-gray-600">
              Your answers can be saved and the exam timer can be paused. What would you like to do?
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <button onClick={handlePause} disabled={submitting || pausing} className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-3 py-3 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50">
                <Pause className="h-4 w-4" /> {pausing ? 'Pausing...' : 'Pause Exam'}
              </button>
              <button onClick={handleExit} disabled={submitting} className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50">
                <LogOut className="h-4 w-4" /> Exit
              </button>
              <button onClick={() => setShowLeavePrompt(false)} className="rounded-lg border border-gray-300 px-3 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExaminationInterface
