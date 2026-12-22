import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { ArrowLeft, Save, Eye, Trash2, Plus, AlertCircle, CheckCircle, MoveUp, MoveDown } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { validateQuestionsForPublish, findDuplicateQuestions } from '../../utils/fileParser'

const PreviewQuestions = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  
  const [examination, setExamination] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [validationErrors, setValidationErrors] = useState([])
  const [duplicates, setDuplicates] = useState([])
  const [editingIndex, setEditingIndex] = useState(null)

  useEffect(() => {
    fetchExamination()
    if (location.state?.questions) {
      setQuestions(location.state.questions)
      checkForIssues(location.state.questions)
    } else {
      fetchExistingQuestions()
    }
  }, [id])

  const fetchExamination = async () => {
    try {
      const { data, error } = await supabase
        .from('examinations')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      setExamination(data)
    } catch (error) {
      console.error('Error fetching examination:', error)
    }
  }

  const fetchExistingQuestions = async () => {
    try {
      setLoading(true)
      const { data: questionsData, error } = await supabase
        .from('exam_questions')
        .select(`
          *,
          exam_question_options(*),
          exam_answer_keys(*)
        `)
        .eq('examination_id', id)
        .order('display_order')

      if (error) throw error

      const formatted = questionsData.map(q => ({
        questionNumber: q.question_number,
        questionText: q.question_text,
        optionA: q.exam_question_options.find(o => o.option_key === 'A')?.option_text || '',
        optionB: q.exam_question_options.find(o => o.option_key === 'B')?.option_text || '',
        optionC: q.exam_question_options.find(o => o.option_key === 'C')?.option_text || '',
        optionD: q.exam_question_options.find(o => o.option_key === 'D')?.option_text || '',
        correctAnswer: q.exam_answer_keys[0]?.correct_option || '',
        explanation: q.explanation || '',
        subject: q.subject || 'General',
        displayOrder: q.display_order,
        hasError: false,
        errorMessage: ''
      }))

      setQuestions(formatted)
      checkForIssues(formatted)
    } catch (error) {
      console.error('Error fetching questions:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkForIssues = (questionList) => {
    const errors = validateQuestionsForPublish(questionList)
    setValidationErrors(errors)

    const dupes = findDuplicateQuestions(questionList)
    setDuplicates(dupes)
  }

  const handleQuestionEdit = (index, field, value) => {
    const updated = [...questions]
    updated[index][field] = value
    setQuestions(updated)
    checkForIssues(updated)
  }

  const addNewQuestion = () => {
    const newQuestion = {
      questionNumber: questions.length + 1,
      questionText: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: '',
      explanation: '',
      subject: 'General',
      displayOrder: questions.length + 1,
      hasError: true,
      errorMessage: 'New question - please fill in all fields'
    }
    setQuestions([...questions, newQuestion])
    setEditingIndex(questions.length)
  }

  const removeQuestion = (index) => {
    const questionText = questions[index].questionText.substring(0, 50)
    const confirmMessage = `Are you sure you want to delete Question ${index + 1}?\n\n"${questionText}${questionText.length >= 50 ? '...' : ''}"\n\nThis action cannot be undone.`
    if (!confirm(confirmMessage)) return
    
    const updated = questions.filter((_, i) => i !== index)
    // Reorder
    const reordered = updated.map((q, i) => ({
      ...q,
      questionNumber: i + 1,
      displayOrder: i + 1
    }))
    setQuestions(reordered)
    checkForIssues(reordered)
  }

  const moveQuestion = (index, direction) => {
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= questions.length) return

    const updated = [...questions]
    const temp = updated[index]
    updated[index] = updated[newIndex]
    updated[newIndex] = temp

    // Update display order
    const reordered = updated.map((q, i) => ({
      ...q,
      displayOrder: i + 1
    }))

    setQuestions(reordered)
  }

  const handleSaveQuestions = async (publish = false) => {
    if (validationErrors.length > 0 && publish) {
      alert('Please fix all validation errors before publishing')
      return
    }

    try {
      setLoading(true)

      // Fix duplicate question numbers before saving
      const questionNumberSet = new Set()
      const fixedQuestions = questions.map((q, index) => {
        let questionNumber = q.questionNumber
        
        // If duplicate or already used, find the next available number
        if (questionNumberSet.has(questionNumber)) {
          console.warn(`Duplicate question number ${questionNumber} found, auto-fixing...`)
          
          // Find next available number starting from index + 1
          let candidateNumber = index + 1
          while (questionNumberSet.has(candidateNumber)) {
            candidateNumber++
          }
          
          questionNumber = candidateNumber
          console.warn(`Auto-fixed to ${questionNumber}`)
        }
        
        questionNumberSet.add(questionNumber)
        
        return {
          ...q,
          questionNumber: questionNumber,
          displayOrder: index + 1
        }
      })

      // Delete existing questions first (this will cascade delete options and answers)
      console.log('Deleting existing questions for exam:', id)
      const { error: deleteError } = await supabase
        .from('exam_questions')
        .delete()
        .eq('examination_id', id)

      if (deleteError) {
        console.error('Error deleting existing questions:', deleteError)
        throw deleteError
      }

      console.log('Deleted successfully, now inserting', fixedQuestions.length, 'questions')

      // Insert questions one by one
      for (const q of fixedQuestions) {
        // Validate question before inserting
        if (!q.correctAnswer || !['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
          throw new Error(`Question ${q.questionNumber}: Missing or invalid correct answer. Cannot save.`)
        }

        const { data: question, error: qError } = await supabase
          .from('exam_questions')
          .insert([{
            examination_id: id,
            question_number: q.questionNumber,
            question_text: q.questionText,
            explanation: q.explanation || null,
            subject: q.subject?.trim() || 'General',
            marks: examination.marks_per_question,
            display_order: q.displayOrder
          }])
          .select()
          .single()

        if (qError) {
          console.error(`Error inserting question ${q.questionNumber}:`, qError)
          throw qError
        }

        // Insert options
        const options = [
          { question_id: question.id, option_key: 'A', option_text: q.optionA, display_order: 1 },
          { question_id: question.id, option_key: 'B', option_text: q.optionB, display_order: 2 },
          { question_id: question.id, option_key: 'C', option_text: q.optionC, display_order: 3 },
          { question_id: question.id, option_key: 'D', option_text: q.optionD, display_order: 4 }
        ]

        const { error: optError } = await supabase
          .from('exam_question_options')
          .insert(options)

        if (optError) {
          console.error(`Error inserting options for question ${q.questionNumber}:`, optError)
          throw optError
        }

        // Insert answer key
        const { error: ansError } = await supabase
          .from('exam_answer_keys')
          .insert([{
            question_id: question.id,
            correct_option: q.correctAnswer
          }])

        if (ansError) {
          console.error(`Error inserting answer for question ${q.questionNumber}:`, ansError)
          throw ansError
        }

        console.log(`✓ Question ${q.questionNumber} saved successfully`)
      }

      // Update examination status if publishing
      if (publish) {
        const { error: pubError } = await supabase
          .from('examinations')
          .update({ published: true })
          .eq('id', id)

        if (pubError) throw pubError
      }

      alert(publish ? 'Examination published successfully!' : 'Questions saved successfully!')
      navigate(location.state?.courseId
        ? `/admin/courses/${location.state.courseId}/content`
        : '/admin/examinations')
    } catch (error) {
      console.error('Error saving questions:', error)
      alert(`Error saving questions: ${error.message || 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  if (!examination) {
    return <div className="p-6">Loading...</div>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(location.state?.courseId
              ? `/admin/courses/${location.state.courseId}/content`
              : '/admin/examinations')}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Preview & Edit Questions</h1>
            <p className="text-gray-600">{examination.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSaveQuestions(false)}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            Save Draft
          </button>
          <button
            onClick={() => handleSaveQuestions(true)}
            disabled={loading || validationErrors.length > 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
          >
            <Eye className="w-5 h-5" />
            Publish Examination
          </button>
        </div>
      </div>

      {/* Validation Summary */}
      {validationErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900 mb-2">Validation Errors ({validationErrors.length})</h3>
              <ul className="text-sm text-red-700 list-disc list-inside space-y-1">
                {validationErrors.slice(0, 10).map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
                {validationErrors.length > 10 && (
                  <li className="text-red-600 font-medium">...and {validationErrors.length - 10} more errors</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900 mb-2">Possible Duplicate Questions ({duplicates.length})</h3>
              <ul className="text-sm text-yellow-700 list-disc list-inside">
                {duplicates.map((dup, index) => (
                  <li key={index}>
                    Questions {dup.index1 + 1} and {dup.index2 + 1} appear to be duplicates
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Total Questions</p>
            <p className="text-2xl font-bold text-gray-900">{questions.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Valid Questions</p>
            <p className="text-2xl font-bold text-green-600">{questions.length - validationErrors.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Errors</p>
            <p className="text-2xl font-bold text-red-600">{validationErrors.length}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Marks</p>
            <p className="text-2xl font-bold text-blue-600">{questions.length * examination.marks_per_question}</p>
          </div>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((question, index) => (
          <div key={index} className={`bg-white rounded-lg shadow p-6 ${question.hasError ? 'border-2 border-red-300' : ''}`}>
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Question {index + 1}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => moveQuestion(index, 'up')}
                  disabled={index === 0}
                  className="p-2 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move Up"
                >
                  <MoveUp className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={() => moveQuestion(index, 'down')}
                  disabled={index === questions.length - 1}
                  className="p-2 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Move Down"
                >
                  <MoveDown className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={() => setEditingIndex(editingIndex === index ? null : index)}
                  className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 font-medium"
                >
                  {editingIndex === index ? 'Done' : 'Edit'}
                </button>
                <button
                  onClick={() => removeQuestion(index)}
                  className="p-2 text-white bg-red-600 hover:bg-red-700 rounded transition"
                  title="Delete Question"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {editingIndex === index ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Question Text *</label>
                  <textarea
                    value={question.questionText}
                    onChange={(e) => handleQuestionEdit(index, 'questionText', e.target.value)}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input
                    type="text"
                    value={question.subject || ''}
                    onChange={(e) => handleQuestionEdit(index, 'subject', e.target.value)}
                    className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g. Food Safety"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Option A *</label>
                    <input
                      type="text"
                      value={question.optionA}
                      onChange={(e) => handleQuestionEdit(index, 'optionA', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Option B *</label>
                    <input
                      type="text"
                      value={question.optionB}
                      onChange={(e) => handleQuestionEdit(index, 'optionB', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Option C *</label>
                    <input
                      type="text"
                      value={question.optionC}
                      onChange={(e) => handleQuestionEdit(index, 'optionC', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Option D *</label>
                    <input
                      type="text"
                      value={question.optionD}
                      onChange={(e) => handleQuestionEdit(index, 'optionD', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Correct Answer *</label>
                    <select
                      value={question.correctAnswer}
                      onChange={(e) => handleQuestionEdit(index, 'correctAnswer', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select Correct Answer</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Explanation (Optional)</label>
                  <textarea
                    value={question.explanation}
                    onChange={(e) => handleQuestionEdit(index, 'explanation', e.target.value)}
                    rows="2"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="inline-flex px-3 py-1 bg-purple-100 text-purple-800 text-sm font-semibold rounded-full">
                  {question.subject?.trim() || 'General'}
                </span>
                <p className="text-gray-900">{question.questionText}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className={`p-2 rounded ${question.correctAnswer === 'A' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                    <span className="font-medium">A.</span> {question.optionA}
                  </div>
                  <div className={`p-2 rounded ${question.correctAnswer === 'B' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                    <span className="font-medium">B.</span> {question.optionB}
                  </div>
                  <div className={`p-2 rounded ${question.correctAnswer === 'C' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                    <span className="font-medium">C.</span> {question.optionC}
                  </div>
                  <div className={`p-2 rounded ${question.correctAnswer === 'D' ? 'bg-green-50 border border-green-300' : 'bg-gray-50'}`}>
                    <span className="font-medium">D.</span> {question.optionD}
                  </div>
                </div>
                {question.explanation && (
                  <div className="p-2 bg-blue-50 rounded">
                    <p className="text-sm text-blue-900"><strong>Explanation:</strong> {question.explanation}</p>
                  </div>
                )}
                {question.hasError && (
                  <div className="p-2 bg-red-50 rounded">
                    <p className="text-sm text-red-700">⚠️ {question.errorMessage}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add Question Button */}
      <div className="mt-6">
        <button
          onClick={addNewQuestion}
          className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 text-gray-600 rounded-lg hover:border-gray-400 hover:text-gray-700 transition w-full justify-center"
        >
          <Plus className="w-5 h-5" />
          Add New Question
        </button>
      </div>
    </div>
  )
}

export default PreviewQuestions
