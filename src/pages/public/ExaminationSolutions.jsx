import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { X, ChevronLeft, ChevronRight, CheckCircle, XCircle, Circle, TrendingUp, Clock, Award, Lightbulb, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import AIExplanation from '../../components/AIExplanation'

const ExaminationSolutions = () => {
  const { examId, attemptId } = useParams()
  const navigate = useNavigate()
  
  const [examination, setExamination] = useState(null)
  const [result, setResult] = useState(null)
  const [questions, setQuestions] = useState([])
  const [userAnswers, setUserAnswers] = useState({})
  const [correctAnswers, setCorrectAnswers] = useState({})
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [filter, setFilter] = useState('all') // all, correct, incorrect, unanswered, marked
  const [loading, setLoading] = useState(true)
  const [revealedQuestions, setRevealedQuestions] = useState({}) // Track which questions have been clicked
  const [selectedOptions, setSelectedOptions] = useState({}) // Track clicked options in practice mode

  useEffect(() => {
    fetchSolutionsData()
  }, [examId, attemptId])

  const fetchSolutionsData = async () => {
    try {
      // Fetch examination details
      const { data: examData, error: examError } = await supabase
        .from('examinations')
        .select('*')
        .eq('id', examId)
        .single()

      if (examError) throw examError
      setExamination(examData)

      // Fetch result
      const { data: resultData, error: resultError } = await supabase
        .from('exam_results')
        .select('*')
        .eq('attempt_id', attemptId)
        .single()

      if (resultError) throw resultError
      setResult(resultData)

      // Fetch questions with options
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
          timeSpent: answer.time_spent_seconds || 0,
          isMarked: answer.is_marked_for_review || false
        }
      })
      setUserAnswers(answersMap)

      // Fetch correct answers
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
      console.error('Error fetching solutions:', error)
      alert('Error loading solutions')
      navigate(`/examinations/${examId}/results/${attemptId}`)
    } finally {
      setLoading(false)
    }
  }

  const getFilteredQuestions = () => {
    return questions.filter(q => {
      const answer = userAnswers[q.id]
      
      switch(filter) {
        case 'correct':
          return answer?.isCorrect === true
        case 'incorrect':
          return answer?.isCorrect === false
        case 'unanswered':
          return !answer?.selected
        case 'marked':
          return answer?.isMarked === true
        default:
          return true
      }
    })
  }

  const getQuestionStatus = (question) => {
    const answer = userAnswers[question.id]
    if (answer?.isCorrect === true) return 'correct'
    if (answer?.isCorrect === false) return 'incorrect'
    if (!answer?.selected) return 'unanswered'
    return 'unanswered'
  }

  const handlePrevious = () => {
    const filtered = getFilteredQuestions()
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
    }
  }

  const handleNext = () => {
    const filtered = getFilteredQuestions()
    if (currentQuestionIndex < filtered.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
    }
  }

  const handleQuestionClick = (index) => {
    setCurrentQuestionIndex(index)
  }

  const handleOptionClick = (questionId, optionKey) => {
    // Mark this question as revealed
    setRevealedQuestions(prev => ({
      ...prev,
      [questionId]: true
    }))
    
    // Track the clicked option
    setSelectedOptions(prev => ({
      ...prev,
      [questionId]: optionKey
    }))
  }

  const handleRevealAnswer = (questionId) => {
    // Reveal answer without clicking an option (for unanswered questions)
    setRevealedQuestions(prev => ({
      ...prev,
      [questionId]: true
    }))
  }

  const formatTime = (seconds) => {
    if (!seconds) return '0s'
    if (seconds < 60) return `${seconds}s`
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  if (loading || !examination || !result || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading solutions...</div>
      </div>
    )
  }

  const filteredQuestions = getFilteredQuestions()
  const currentQuestion = filteredQuestions[currentQuestionIndex]
  
  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl mb-4">No questions match the selected filter</p>
          <button
            onClick={() => setFilter('all')}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Show All Questions
          </button>
        </div>
      </div>
    )
  }

  const userAnswer = userAnswers[currentQuestion.id]
  const correctAnswer = correctAnswers[currentQuestion.id]
  const isCorrect = userAnswer?.isCorrect
  const wasAnswered = userAnswer?.selected !== null && userAnswer?.selected !== undefined
  const isRevealed = revealedQuestions[currentQuestion.id] || false
  const clickedOption = selectedOptions[currentQuestion.id]
  
  // Show user's selection even before revealing (like Testbook)
  const showUserSelection = wasAnswered && !isRevealed

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-30">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(`/examinations/${examId}/results/${attemptId}`)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
                title="Close Solutions"
              >
                <X className="w-6 h-6 text-gray-700" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-gray-900">{examination.title}</h1>
                <p className="text-sm text-gray-600">Solutions - Question {currentQuestionIndex + 1} of {filteredQuestions.length}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-600">Your Score</div>
                <div className="text-lg font-bold text-purple-600">
                  {result.total_marks_obtained} / {result.total_marks}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Question Panel - Left Side */}
          <div className="lg:col-span-3 space-y-6">
            {/* Question Card - Exam-like Interface */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              {/* Question Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    <h2 className="font-bold text-gray-900 text-lg">Question {currentQuestion.question_number}</h2>
                    {currentQuestion.subject && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                        {currentQuestion.subject}
                      </span>
                    )}
                    {currentQuestion.topic && (
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                        {currentQuestion.topic}
                      </span>
                    )}
                  </div>
                  <p className="text-gray-800 text-base leading-relaxed mb-6">{currentQuestion.question_text}</p>
                </div>
                <div className="flex flex-col gap-2 ml-4">
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium whitespace-nowrap">
                    {currentQuestion.marks} marks
                  </span>
                  {userAnswer?.timeSpent > 0 && (
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium whitespace-nowrap flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTime(userAnswer.timeSpent)}
                    </span>
                  )}
                </div>
              </div>

              {/* Interactive Options - Click to Reveal */}
              <div className="space-y-3">
                {currentQuestion.exam_question_options
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((option) => {
                    const isUserSelected = userAnswer?.selected === option.option_key
                    const isCorrectOption = correctAnswer === option.option_key
                    const isClickedOption = clickedOption === option.option_key
                    
                    // Determine style based on revealed state
                    let optionStyle = 'border-gray-300 bg-white hover:bg-gray-50 hover:border-purple-300'
                    let textStyle = 'text-gray-800'
                    let badge = null
                    
                    if (isRevealed) {
                      // After revealing - show correct answer and user's wrong answer
                      if (isCorrectOption) {
                        optionStyle = 'border-green-500 bg-green-50'
                        textStyle = 'text-green-900 font-medium'
                        badge = (
                          <span className="text-xs bg-green-600 text-white px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Correct Answer
                          </span>
                        )
                      } else if (isUserSelected && !isCorrect) {
                        optionStyle = 'border-red-500 bg-red-50'
                        textStyle = 'text-red-900'
                        badge = (
                          <span className="text-xs bg-red-600 text-white px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">
                            <XCircle className="w-3 h-3" />
                            Your Answer
                          </span>
                        )
                      } else if (isUserSelected && isCorrect) {
                        // User got it correct
                        badge = (
                          <span className="text-xs bg-green-600 text-white px-2 py-1 rounded whitespace-nowrap flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Your Answer
                          </span>
                        )
                      } else if (isClickedOption) {
                        // User clicked this option (practice mode)
                        optionStyle = 'border-blue-400 bg-blue-50'
                        textStyle = 'text-blue-900'
                        badge = (
                          <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded whitespace-nowrap">
                            Clicked
                          </span>
                        )
                      }
                    } else {
                      // Before revealing - only show user's answer if they attempted
                      if (showUserSelection && isUserSelected) {
                        optionStyle = 'border-purple-400 bg-purple-50'
                        textStyle = 'text-purple-900'
                        badge = (
                          <span className="text-xs bg-purple-600 text-white px-2 py-1 rounded whitespace-nowrap">
                            Your Answer
                          </span>
                        )
                      } else if (!showUserSelection && isClickedOption) {
                        // For unanswered questions, show clicked options
                        optionStyle = 'border-purple-600 bg-purple-50'
                        textStyle = 'text-purple-900'
                      }
                    }
                    
                    return (
                      <button
                        key={option.id}
                        onClick={() => handleOptionClick(currentQuestion.id, option.option_key)}
                        disabled={isRevealed}
                        className={`w-full p-4 rounded-lg border-2 transition text-left ${optionStyle} ${
                          isRevealed ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className={`font-bold text-lg ${textStyle}`}>
                            {option.option_key}.
                          </span>
                          <span className={`flex-1 ${textStyle}`}>
                            {option.option_text}
                          </span>
                          {badge && <div>{badge}</div>}
                        </div>
                      </button>
                    )
                  })}
              </div>

              {/* Reveal Button (for ALL questions before revealing) */}
              {!isRevealed && (
                <div className="mt-6 flex items-center justify-center">
                  <button
                    onClick={() => handleRevealAnswer(currentQuestion.id)}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center gap-2 shadow-lg"
                  >
                    <Lightbulb className="w-5 h-5" />
                    {wasAnswered ? 'Reveal Correct Answer & Explanation' : 'Reveal Answer & Explanation'}
                  </button>
                </div>
              )}

              {/* Result Badge - Shows after reveal */}
              {isRevealed && (
                <div className="mt-6 p-4 rounded-lg border-2 flex items-center justify-between" style={{
                  borderColor: isCorrect ? '#10b981' : wasAnswered ? '#ef4444' : '#9ca3af',
                  backgroundColor: isCorrect ? '#f0fdf4' : wasAnswered ? '#fef2f2' : '#f9fafb'
                }}>
                  <div className="flex items-center gap-3">
                    {isCorrect ? (
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    ) : wasAnswered ? (
                      <XCircle className="w-6 h-6 text-red-600" />
                    ) : (
                      <Circle className="w-6 h-6 text-gray-400" />
                    )}
                    <div>
                      <div className={`font-bold ${isCorrect ? 'text-green-700' : wasAnswered ? 'text-red-700' : 'text-gray-700'}`}>
                        {isCorrect ? '✓ Correct!' : wasAnswered ? '✗ Incorrect' : '○ Not Attempted'}
                      </div>
                      <div className="text-sm text-gray-600">
                        Marks: {userAnswer?.marksObtained || 0} / {currentQuestion.marks}
                      </div>
                    </div>
                  </div>
                  {!isCorrect && wasAnswered && (
                    <div className="text-sm text-gray-600">
                      You selected: <span className="font-bold text-red-700">{userAnswer.selected}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Explanation - Shows after reveal */}
              {isRevealed && currentQuestion.explanation && (
                <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                  <div className="flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                        <span>Explanation</span>
                      </div>
                      <div className="text-blue-800 text-sm leading-relaxed whitespace-pre-line">{currentQuestion.explanation}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* AI-powered Explanation - Shows after reveal (even if no manual explanation exists) */}
              {isRevealed && (
                <AIExplanation
                  questionText={currentQuestion.question_text}
                  correctAnswer={correctAnswer}
                  options={currentQuestion.exam_question_options?.map(opt => opt.option_text) || []}
                  existingExplanation={currentQuestion.explanation}
                />
              )}

              {/* Info Message - Shows before reveal */}
              {!isRevealed && (
                <div className={`mt-6 p-4 rounded-lg border ${
                  wasAnswered 
                    ? 'bg-blue-50 border-blue-200' 
                    : 'bg-yellow-50 border-yellow-200'
                }`}>
                  <p className={`text-sm font-medium ${
                    wasAnswered ? 'text-blue-800' : 'text-yellow-800'
                  }`}>
                    {wasAnswered ? (
                      <>💡 Click "Reveal Correct Answer" to see if you got it right and view the explanation.</>
                    ) : (
                      <>⚠️ You did not answer this question during the exam. Click "Reveal Answer" to see the solution.</>
                    )}
                  </p>
                </div>
              )}

              {/* Performance Summary */}
              {isRevealed && (
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Status: </span>
                      <span className={`font-medium ${
                        isCorrect ? 'text-green-600' :
                        wasAnswered ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {isCorrect ? 'Correct' : wasAnswered ? 'Incorrect' : 'Not Attempted'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Marks: </span>
                      <span className="font-medium text-gray-900">
                        {userAnswer?.marksObtained || 0} / {currentQuestion.marks}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Time Spent: </span>
                      <span className="font-medium text-gray-900">
                        {formatTime(userAnswer?.timeSpent || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between">
              <button
                onClick={handlePrevious}
                disabled={currentQuestionIndex === 0}
                className="px-6 py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <ChevronLeft className="w-5 h-5" />
                Previous
              </button>
              
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-600">
                  Question {currentQuestionIndex + 1} of {filteredQuestions.length}
                </div>
                
                {/* Filter Buttons - Inline */}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setFilter('all'); setCurrentQuestionIndex(0); }}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      filter === 'all' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => { setFilter('correct'); setCurrentQuestionIndex(0); }}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      filter === 'correct' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Correct
                  </button>
                  <button
                    onClick={() => { setFilter('incorrect'); setCurrentQuestionIndex(0); }}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      filter === 'incorrect' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Incorrect
                  </button>
                  <button
                    onClick={() => { setFilter('unanswered'); setCurrentQuestionIndex(0); }}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                      filter === 'unanswered' ? 'bg-gray-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Unanswered
                  </button>
                </div>
              </div>
              
              <button
                onClick={handleNext}
                disabled={currentQuestionIndex === filteredQuestions.length - 1}
                className="px-6 py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Question Navigator Sidebar - Right Side */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
              <h3 className="font-bold text-gray-900 mb-4">Question Palette</h3>
              
              {/* Legend */}
              <div className="space-y-2 mb-4 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-green-500"></div>
                  <span>Correct</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-red-500"></div>
                  <span>Incorrect</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-gray-300"></div>
                  <span>Unanswered</span>
                </div>
              </div>

              {/* Question Grid */}
              <div className="grid grid-cols-5 gap-2">
                {filteredQuestions.map((question, index) => {
                  const status = getQuestionStatus(question)
                  const isCurrent = index === currentQuestionIndex
                  
                  return (
                    <button
                      key={question.id}
                      onClick={() => handleQuestionClick(index)}
                      className={`w-9 h-9 rounded font-medium text-xs transition ${
                        isCurrent
                          ? 'ring-2 ring-purple-600 ring-offset-2'
                          : ''
                      } ${
                        status === 'correct' ? 'bg-green-500 text-white hover:bg-green-600' :
                        status === 'incorrect' ? 'bg-red-500 text-white hover:bg-red-600' :
                        'bg-gray-300 text-gray-700 hover:bg-gray-400'
                      }`}
                    >
                      {question.question_number}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExaminationSolutions
