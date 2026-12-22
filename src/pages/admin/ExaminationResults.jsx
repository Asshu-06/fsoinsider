import { useState, useEffect } from 'react'
import { Search, Download, Eye, Calendar, User, CheckCircle, XCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import * as XLSX from 'xlsx'

const ExaminationResults = () => {
  const [results, setResults] = useState([])
  const [examinations, setExaminations] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedExam, setSelectedExam] = useState('')
  const [selectedResult, setSelectedResult] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  useEffect(() => {
    fetchExaminations()
    fetchResults()
  }, [])

  const fetchExaminations = async () => {
    try {
      const { data, error } = await supabase
        .from('examinations')
        .select('id, title')
        .order('title')

      if (error) throw error
      setExaminations(data || [])
    } catch (error) {
      console.error('Error fetching examinations:', error)
    }
  }

  const fetchResults = async () => {
    try {
      let query = supabase
        .from('exam_results')
        .select(`
          *,
          examinations(title),
          profiles(id, email),
          exam_attempts(started_at, submitted_at)
        `)
        .order('created_at', { ascending: false })

      if (selectedExam) {
        query = query.eq('examination_id', selectedExam)
      }

      const { data, error } = await query

      if (error) throw error
      setResults(data || [])
    } catch (error) {
      console.error('Error fetching results:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResults()
  }, [selectedExam])

  const viewResultDetails = async (result) => {
    try {
      const { data: answers, error } = await supabase
        .from('exam_attempt_answers')
        .select(`
          *,
          exam_questions(
            question_text,
            explanation,
            exam_question_options(option_key, option_text),
            exam_answer_keys(correct_option)
          )
        `)
        .eq('attempt_id', result.attempt_id)
        .order('question_id')

      if (error) throw error
      setSelectedResult({ ...result, answers })
      setShowDetailsModal(true)
    } catch (error) {
      console.error('Error fetching result details:', error)
    }
  }

  const exportToExcel = () => {
    const exportData = results.map(r => ({
      'Student Email': r.profiles?.email || 'N/A',
      'Examination': r.examinations?.title || 'N/A',
      'Completed On': formatDate(r.created_at),
      'Total Questions': r.total_questions,
      'Attempted': r.attempted_questions,
      'Correct': r.correct_answers,
      'Incorrect': r.incorrect_answers,
      'Unanswered': r.unanswered_questions,
      'Marks Obtained': r.total_marks_obtained,
      'Total Marks': r.total_marks,
      'Percentage': r.percentage.toFixed(2) + '%',
      'Accuracy': r.accuracy?.toFixed(2) + '%' || 'N/A',
      'Time Taken (min)': Math.floor(r.time_taken_seconds / 60),
      'Status': r.pass_status === null ? 'N/A' : (r.pass_status ? 'Pass' : 'Fail')
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Results')
    XLSX.writeFile(wb, `examination_results_${Date.now()}.xlsx`)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const filteredResults = results.filter(r => {
    if (!searchQuery) return true
    const email = r.profiles?.email?.toLowerCase() || ''
    const examTitle = r.examinations?.title?.toLowerCase() || ''
    const query = searchQuery.toLowerCase()
    return email.includes(query) || examTitle.includes(query)
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Examination Results</h1>
        <button
          onClick={exportToExcel}
          disabled={results.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
        >
          <Download className="w-5 h-5" />
          Export to Excel
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by student email or examination..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          </div>

          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Examinations</option>
            {examinations.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Student
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Examination
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Score
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Percentage
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Completed
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : filteredResults.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  No results found
                </td>
              </tr>
            ) : (
              filteredResults.map((result) => (
                <tr key={result.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900">{result.profiles?.email || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-900 font-medium">{result.examinations?.title}</div>
                    <div className="text-sm text-gray-500">
                      {result.correct_answers}/{result.total_questions} correct
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-900 font-medium">
                    {result.total_marks_obtained}/{result.total_marks}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-900 font-medium">{result.percentage.toFixed(2)}%</div>
                    <div className="text-sm text-gray-500">
                      Accuracy: {result.accuracy?.toFixed(2) || 'N/A'}%
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {result.pass_status === null ? (
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                        N/A
                      </span>
                    ) : result.pass_status ? (
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 flex items-center gap-1 w-fit">
                        <CheckCircle className="w-4 h-4" />
                        Pass
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 flex items-center gap-1 w-fit">
                        <XCircle className="w-4 h-4" />
                        Fail
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600 text-sm">
                    {formatDate(result.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => viewResultDetails(result)}
                      className="text-blue-600 hover:text-blue-900 flex items-center gap-1 ml-auto"
                    >
                      <Eye className="w-4 h-4" />
                      <span className="text-sm">View Details</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedResult && (
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Examination Details</h2>
                <p className="text-gray-600">{selectedResult.examinations?.title}</p>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              {/* Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-600 font-medium">Total Questions</p>
                  <p className="text-2xl font-bold text-blue-900">{selectedResult.total_questions}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-green-600 font-medium">Correct</p>
                  <p className="text-2xl font-bold text-green-900">{selectedResult.correct_answers}</p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <p className="text-sm text-red-600 font-medium">Incorrect</p>
                  <p className="text-2xl font-bold text-red-900">{selectedResult.incorrect_answers}</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <p className="text-sm text-purple-600 font-medium">Score</p>
                  <p className="text-2xl font-bold text-purple-900">{selectedResult.percentage.toFixed(1)}%</p>
                </div>
              </div>

              {/* Question-by-Question Review */}
              <h3 className="text-lg font-bold text-gray-900 mb-4">Question-by-Question Review</h3>
              <div className="space-y-4">
                {selectedResult.answers?.map((answer, index) => {
                  const question = answer.exam_questions
                  const correctOption = question?.exam_answer_keys?.[0]?.correct_option || null
                  const isCorrect = answer.is_correct

                  return (
                    <div key={answer.id} className={`border rounded-lg p-4 ${isCorrect ? 'border-green-300 bg-green-50' : answer.selected_option ? 'border-red-300 bg-red-50' : 'border-gray-300'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-gray-900">Question {index + 1}</h4>
                        {isCorrect ? (
                          <span className="text-green-600 font-medium flex items-center gap-1">
                            <CheckCircle className="w-4 h-4" />
                            Correct
                          </span>
                        ) : answer.selected_option ? (
                          <span className="text-red-600 font-medium flex items-center gap-1">
                            <XCircle className="w-4 h-4" />
                            Incorrect
                          </span>
                        ) : (
                          <span className="text-gray-600 font-medium">Not Answered</span>
                        )}
                      </div>
                      <p className="text-gray-900 mb-3">{question?.question_text || 'Question text not available'}</p>
                      <div className="space-y-2">
                        {question?.exam_question_options?.map(option => (
                          <div
                            key={option.id}
                            className={`p-2 rounded ${
                              option.option_key === correctOption
                                ? 'bg-green-100 border border-green-300'
                                : option.option_key === answer.selected_option
                                ? 'bg-red-100 border border-red-300'
                                : 'bg-gray-50'
                            }`}
                          >
                            <span className="font-medium">{option.option_key}.</span> {option.option_text}
                            {option.option_key === correctOption && (
                              <span className="ml-2 text-green-600 text-sm font-medium">(Correct Answer)</span>
                            )}
                            {option.option_key === answer.selected_option && option.option_key !== correctOption && (
                              <span className="ml-2 text-red-600 text-sm font-medium">(Your Answer)</span>
                            )}
                          </div>
                        ))}
                      </div>
                      {question.explanation && (
                        <div className="mt-3 p-3 bg-blue-50 rounded">
                          <p className="text-sm text-blue-900"><strong>Explanation:</strong> {question.explanation}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExaminationResults
