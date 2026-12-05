import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Award, Clock, CheckCircle, XCircle, Circle, Flag, TrendingUp, FileText } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const ExaminationResults = () => {
  const { examId, attemptId } = useParams()
  const navigate = useNavigate()
  
  const [examination, setExamination] = useState(null)
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(null)
  const [questions, setQuestions] = useState([])
  const [userAnswers, setUserAnswers] = useState({})
  const [correctAnswers, setCorrectAnswers] = useState({})
  const [loading, setLoading] = useState(true)
  const [showSolutions, setShowSolutions] = useState(false)

  useEffect(() => {
    fetchResults()
  }, [examId, attemptId])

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
          marksObtained: answer.marks_obtained
        }
      })
      setUserAnswers(answersMap)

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
    }
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours}h ${minutes}m ${secs}s`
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

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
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

        {/* Score Summary */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold mb-6">Your Performance</h2>
          
          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-3xl font-bold text-blue-600">{result.percentage.toFixed(2)}%</div>
              <div className="text-sm text-gray-600 mt-1">Percentage</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-3xl font-bold text-purple-600">
                {result.total_marks_obtained} / {result.total_marks}
              </div>
              <div className="text-sm text-gray-600 mt-1">Marks Obtained</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-3xl font-bold text-green-600">{result.accuracy?.toFixed(2) || 0}%</div>
              <div className="text-sm text-gray-600 mt-1">Accuracy</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-3xl font-bold text-orange-600">{formatTime(result.time_taken_seconds)}</div>
              <div className="text-sm text-gray-600 mt-1">Time Taken</div>
            </div>
          </div>

          <div className="grid md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <FileText className="w-8 h-8 text-gray-600" />
              <div>
                <div className="text-2xl font-bold">{result.total_questions}</div>
                <div className="text-sm text-gray-600">Total Questions</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
              <CheckCircle className="w-8 h-8 text-green-600" />
              <div>
                <div className="text-2xl font-bold text-green-600">{result.correct_answers}</div>
                <div className="text-sm text-gray-600">Correct</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-red-50 rounded-lg">
              <XCircle className="w-8 h-8 text-red-600" />
              <div>
                <div className="text-2xl font-bold text-red-600">{result.incorrect_answers}</div>
                <div className="text-sm text-gray-600">Incorrect</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <Circle className="w-8 h-8 text-gray-600" />
              <div>
                <div className="text-2xl font-bold text-gray-600">{result.unanswered_questions}</div>
                <div className="text-sm text-gray-600">Unanswered</div>
              </div>
            </div>
          </div>
        </div>

        {/* Solutions Toggle */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold">Review Your Answers</h3>
              <p className="text-gray-600 text-sm mt-1">View detailed solutions and explanations</p>
            </div>
            <button
              onClick={() => setShowSolutions(!showSolutions)}
              className="px-6 py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition"
            >
              {showSolutions ? 'Hide Solutions' : 'Show Solutions'}
            </button>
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
                        <h4 className="font-bold text-gray-900">Question {question.question_number}</h4>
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
                        
                        return (
                          <div
                            key={option.id}
                            className={`p-3 rounded-lg border-2 ${
                              isCorrectOption ? 'border-green-500 bg-green-50' :
                              isUserSelected && !isCorrect ? 'border-red-500 bg-red-50' :
                              'border-gray-200'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <span className="font-medium">{option.option_key}.</span>
                              <span className="flex-1">{option.option_text}</span>
                              {isCorrectOption && (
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

                  {/* Explanation */}
                  {question.explanation && (
                    <div className="mt-4 ml-9 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-start gap-2">
                        <TrendingUp className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <div className="font-medium text-blue-900 mb-1">Explanation</div>
                          <div className="text-blue-800 text-sm">{question.explanation}</div>
                        </div>
                      </div>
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
          <div className="flex flex-wrap gap-4">
            <Link
              to="/examinations"
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition text-center"
            >
              Back to Examinations
            </Link>
            {examination.max_attempts > attempt.attempt_number && (
              <Link
                to={`/examinations/${examId}`}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition text-center"
              >
                Attempt Again
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExaminationResults
