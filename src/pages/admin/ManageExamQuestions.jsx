import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, Plus, Edit, Trash2, Eye, EyeOff, Save, X, Search,
  CheckCircle, XCircle, AlertCircle, FileText
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const ManageExamQuestions = () => {
  const { examId } = useParams()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState([])
  const [filteredQuestions, setFilteredQuestions] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [previewMode, setPreviewMode] = useState('student') // 'student' or 'admin'
  
  // Form state for add/edit
  const [formData, setFormData] = useState({
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'A',
    explanation: '',
    subject: '',
    topic: '',
    difficulty_level: 'medium'
  })

  useEffect(() => {
    if (examId) {
      fetchExamDetails()
      fetchQuestions()
    }
  }, [examId])

  useEffect(() => {
    // Filter questions based on search term
    if (searchTerm.trim() === '') {
      setFilteredQuestions(questions)
    } else {
      const lowercaseSearch = searchTerm.toLowerCase()
      const filtered = questions.filter(q => 
        q.question_text.toLowerCase().includes(lowercaseSearch) ||
        q.subject?.toLowerCase().includes(lowercaseSearch) ||
        q.topic?.toLowerCase().includes(lowercaseSearch)
      )
      setFilteredQuestions(filtered)
    }
  }, [searchTerm, questions])

  const fetchExamDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('examinations')
        .select('*, exam_categories(name)')
        .eq('id', examId)
        .single()

      if (error) throw error
      setExam(data)
    } catch (error) {
      console.error('Error fetching exam:', error)
      showToast.error('Failed to load examination details')
    }
  }

  const fetchQuestions = async () => {
    try {
      setLoading(true)
      
      // Fetch questions with options and answer keys
      const { data: questionsData, error: questionsError } = await supabase
        .from('exam_questions')
        .select(`
          *,
          exam_question_options(*),
          exam_answer_keys(*)
        `)
        .eq('examination_id', examId)
        .order('question_number')

      if (questionsError) throw questionsError

      setQuestions(questionsData || [])
      setFilteredQuestions(questionsData || [])
    } catch (error) {
      console.error('Error fetching questions:', error)
      showToast.error('Failed to load questions')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      question_text: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_option: 'A',
      explanation: '',
      subject: '',
      topic: '',
      difficulty_level: 'medium'
    })
  }

  const handleAddQuestion = async (e) => {
    e.preventDefault()

    if (!formData.question_text || !formData.option_a || !formData.option_b) {
      showToast.warning('Please fill in question text and at least two options')
      return
    }

    try {
      setLoading(true)

      // Get the next question number
      const maxQuestionNumber = questions.length > 0 
        ? Math.max(...questions.map(q => q.question_number || 0))
        : 0

      // Insert question
      const { data: questionData, error: questionError } = await supabase
        .from('exam_questions')
        .insert({
          examination_id: examId,
          question_text: formData.question_text,
          question_number: maxQuestionNumber + 1,
          subject: formData.subject || null,
          topic: formData.topic || null,
          difficulty_level: formData.difficulty_level
        })
        .select()
        .single()

      if (questionError) throw questionError

      // Insert options
      const optionsToInsert = []
      if (formData.option_a) optionsToInsert.push({ question_id: questionData.id, option_key: 'A', option_text: formData.option_a })
      if (formData.option_b) optionsToInsert.push({ question_id: questionData.id, option_key: 'B', option_text: formData.option_b })
      if (formData.option_c) optionsToInsert.push({ question_id: questionData.id, option_key: 'C', option_text: formData.option_c })
      if (formData.option_d) optionsToInsert.push({ question_id: questionData.id, option_key: 'D', option_text: formData.option_d })

      const { error: optionsError } = await supabase
        .from('exam_question_options')
        .insert(optionsToInsert)

      if (optionsError) throw optionsError

      // Insert answer key
      const { error: answerError } = await supabase
        .from('exam_answer_keys')
        .insert({
          question_id: questionData.id,
          correct_option: formData.correct_option,
          explanation: formData.explanation || null
        })

      if (answerError) throw answerError

      showToast.success('Question added successfully!')
      setShowAddModal(false)
      resetForm()
      fetchQuestions()
    } catch (error) {
      console.error('Error adding question:', error)
      showToast.error('Failed to add question')
    } finally {
      setLoading(false)
    }
  }

  const handleEditQuestion = async (e) => {
    e.preventDefault()

    if (!currentQuestion || !formData.question_text) {
      showToast.warning('Please fill in required fields')
      return
    }

    try {
      setLoading(true)

      // Update question
      const { error: questionError } = await supabase
        .from('exam_questions')
        .update({
          question_text: formData.question_text,
          subject: formData.subject || null,
          topic: formData.topic || null,
          difficulty_level: formData.difficulty_level
        })
        .eq('id', currentQuestion.id)

      if (questionError) throw questionError

      // Delete existing options and insert new ones
      await supabase
        .from('exam_question_options')
        .delete()
        .eq('question_id', currentQuestion.id)

      const optionsToInsert = []
      if (formData.option_a) optionsToInsert.push({ question_id: currentQuestion.id, option_key: 'A', option_text: formData.option_a })
      if (formData.option_b) optionsToInsert.push({ question_id: currentQuestion.id, option_key: 'B', option_text: formData.option_b })
      if (formData.option_c) optionsToInsert.push({ question_id: currentQuestion.id, option_key: 'C', option_text: formData.option_c })
      if (formData.option_d) optionsToInsert.push({ question_id: currentQuestion.id, option_key: 'D', option_text: formData.option_d })

      const { error: optionsError } = await supabase
        .from('exam_question_options')
        .insert(optionsToInsert)

      if (optionsError) throw optionsError

      // Update answer key
      const { error: answerError } = await supabase
        .from('exam_answer_keys')
        .update({
          correct_option: formData.correct_option,
          explanation: formData.explanation || null
        })
        .eq('question_id', currentQuestion.id)

      if (answerError) throw answerError

      showToast.success('Question updated successfully!')
      setShowEditModal(false)
      setCurrentQuestion(null)
      resetForm()
      fetchQuestions()
    } catch (error) {
      console.error('Error updating question:', error)
      showToast.error('Failed to update question')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteQuestion = async (questionId) => {
    if (!confirm('Are you sure you want to delete this question? This action cannot be undone.')) {
      return
    }

    try {
      setLoading(true)

      const { error } = await supabase
        .from('exam_questions')
        .delete()
        .eq('id', questionId)

      if (error) throw error

      showToast.success('Question deleted successfully!')
      fetchQuestions()
    } catch (error) {
      console.error('Error deleting question:', error)
      showToast.error('Failed to delete question')
    } finally {
      setLoading(false)
    }
  }

  const openEditModal = (question) => {
    setCurrentQuestion(question)
    
    // Find options
    const options = question.exam_question_options || []
    const optionA = options.find(o => o.option_key === 'A')
    const optionB = options.find(o => o.option_key === 'B')
    const optionC = options.find(o => o.option_key === 'C')
    const optionD = options.find(o => o.option_key === 'D')
    
    // Find answer
    const answer = question.exam_answer_keys?.[0]

    setFormData({
      question_text: question.question_text || '',
      option_a: optionA?.option_text || '',
      option_b: optionB?.option_text || '',
      option_c: optionC?.option_text || '',
      option_d: optionD?.option_text || '',
      correct_option: answer?.correct_option || 'A',
      explanation: answer?.explanation || '',
      subject: question.subject || '',
      topic: question.topic || '',
      difficulty_level: question.difficulty_level || 'medium'
    })
    
    setShowEditModal(true)
  }

  const openPreviewModal = (question) => {
    console.log('=== OPENING PREVIEW MODAL ===')
    console.log('Question ID:', question.id)
    console.log('Question Text:', question.question_text)
    console.log('Has Options:', question.exam_question_options?.length || 0)
    console.log('Has Answer Key:', question.exam_answer_keys)
    console.log('Full Question Data:', JSON.stringify(question, null, 2))
    
    setCurrentQuestion(question)
    setShowPreviewModal(true)
    
    console.log('Modal state set - showPreviewModal:', true)
    console.log('Current question set to:', question.id)
  }

  if (loading && !exam) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto" data-version="v2.3-modal-fix" data-timestamp={Date.now()}>
      {/* VERSION INDICATOR - Remove this after confirming fix works */}
      <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded mb-4 text-sm font-semibold">
        ✅ Fixed Version Loaded (v2.3 - Modal Rendering Fix) - Timestamp: {new Date().toLocaleTimeString()}
      </div>
      
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-4 mb-4">
              <button
                onClick={() => navigate('/admin/examinations')}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{exam?.title}</h1>
                <p className="text-sm text-gray-600 mt-1">
                  {exam?.exam_categories?.name} • {questions.length} Questions
                </p>
              </div>
            </div>

            {exam?.description && (
              <p className="text-gray-700 mb-4">{exam.description}</p>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Duration</p>
                <p className="text-lg font-semibold text-blue-900">{exam?.duration_minutes} min</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Total Marks</p>
                <p className="text-lg font-semibold text-green-900">{exam?.total_marks}</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Per Question</p>
                <p className="text-lg font-semibold text-purple-900">{exam?.marks_per_question} marks</p>
              </div>
              <div className="bg-amber-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Status</p>
                <p className={`text-lg font-semibold ${exam?.published ? 'text-green-900' : 'text-amber-900'}`}>
                  {exam?.published ? 'Published' : 'Draft'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search questions..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <button
            onClick={() => {
              resetForm()
              setShowAddModal(true)
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            Add New Question
          </button>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {filteredQuestions.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {searchTerm ? 'No matching questions found' : 'No questions yet'}
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm 
                ? 'Try a different search term'
                : 'Start by adding your first question to this examination'
              }
            </p>
            {!searchTerm && (
              <button
                onClick={() => {
                  resetForm()
                  setShowAddModal(true)
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Plus className="w-5 h-5" />
                Add First Question
              </button>
            )}
          </div>
        ) : (
          filteredQuestions.map((question, index) => {
            const options = question.exam_question_options || []
            const answer = question.exam_answer_keys?.[0]
            const correctOption = answer?.correct_option

            return (
              <div key={question.id} className="bg-white rounded-lg shadow hover:shadow-md transition">
                <div className="p-6">
                  {/* Question Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                          Q{question.question_number || index + 1}
                        </span>
                        {question.subject && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                            {question.subject}
                          </span>
                        )}
                        {question.topic && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                            {question.topic}
                          </span>
                        )}
                        {question.difficulty_level && (
                          <span className={`px-2 py-1 text-xs rounded ${
                            question.difficulty_level === 'easy' ? 'bg-green-100 text-green-800' :
                            question.difficulty_level === 'hard' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {question.difficulty_level}
                          </span>
                        )}
                      </div>
                      <p className="text-gray-900 text-lg">{question.question_text}</p>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          openPreviewModal(question)
                        }}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Preview"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          openEditModal(question)
                        }}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                        title="Edit"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteQuestion(question.id)
                        }}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Options */}
                  <div className="space-y-2 mb-4">
                    {options.sort((a, b) => a.option_key.localeCompare(b.option_key)).map((option) => (
                      <div
                        key={option.id}
                        className={`flex items-start gap-3 p-3 rounded-lg border ${
                          option.option_key === correctOption
                            ? 'border-green-300 bg-green-50'
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium ${
                          option.option_key === correctOption
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-300 text-gray-700'
                        }`}>
                          {option.option_key}
                        </span>
                        <p className="flex-1 text-gray-900">{option.option_text}</p>
                        {option.option_key === correctOption && (
                          <CheckCircle className="flex-shrink-0 w-5 h-5 text-green-600" />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Explanation */}
                  {answer?.explanation && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm font-medium text-blue-900 mb-1">Explanation:</p>
                      <p className="text-sm text-blue-800">{answer.explanation}</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'white', zIndex: 10000 }} onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Add New Question</h2>
              <button
                onClick={() => {
                  setShowAddModal(false)
                  resetForm()
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddQuestion} className="p-6 space-y-4">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Question Text *
                </label>
                <textarea
                  value={formData.question_text}
                  onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
                  required
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter question text"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option A *
                  </label>
                  <input
                    type="text"
                    value={formData.option_a}
                    onChange={(e) => setFormData({ ...formData, option_a: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option A"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option B *
                  </label>
                  <input
                    type="text"
                    value={formData.option_b}
                    onChange={(e) => setFormData({ ...formData, option_b: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option B"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option C
                  </label>
                  <input
                    type="text"
                    value={formData.option_c}
                    onChange={(e) => setFormData({ ...formData, option_c: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option C"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option D
                  </label>
                  <input
                    type="text"
                    value={formData.option_d}
                    onChange={(e) => setFormData({ ...formData, option_d: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option D"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Correct Option *
                </label>
                <select
                  value={formData.correct_option}
                  onChange={(e) => setFormData({ ...formData, correct_option: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>

              {/* EXPLANATION FIELD - HIGHLIGHTED FOR ADD MODAL */}
              <div className="bg-yellow-50 border-2 border-yellow-400 p-4 rounded-lg">
                <label className="block text-gray-900 font-bold mb-2 text-lg flex items-center gap-2">
                  <span>📝</span>
                  <span>Explanation (Optional)</span>
                </label>
                <textarea
                  value={formData.explanation}
                  onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                  rows="4"
                  className="w-full px-4 py-2 border-2 border-yellow-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                  placeholder="✏️ Explain why this is the correct answer - this helps students learn!"
                />
                <p className="text-xs text-gray-600 mt-2">💡 This explanation field is now HIGHLIGHTED to be easily visible</p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Mathematics"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={formData.topic}
                    onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Algebra"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Difficulty
                  </label>
                  <select
                    value={formData.difficulty_level}
                    onChange={(e) => setFormData({ ...formData, difficulty_level: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  {loading ? 'Adding...' : 'Add Question'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false)
                    resetForm()
                  }}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Question Modal - Similar structure to Add Modal */}
      {showEditModal && currentQuestion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" style={{ zIndex: 9999 }}>
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'white', zIndex: 10000 }} onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Edit Question #{currentQuestion.question_number}</h2>
              <button
                onClick={() => {
                  setShowEditModal(false)
                  setCurrentQuestion(null)
                  resetForm()
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleEditQuestion} className="p-6 space-y-4">
              {/* Same form fields as Add Modal */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Question Text *
                </label>
                <textarea
                  value={formData.question_text}
                  onChange={(e) => setFormData({ ...formData, question_text: e.target.value })}
                  required
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter question text"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option A *
                  </label>
                  <input
                    type="text"
                    value={formData.option_a}
                    onChange={(e) => setFormData({ ...formData, option_a: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option A"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option B *
                  </label>
                  <input
                    type="text"
                    value={formData.option_b}
                    onChange={(e) => setFormData({ ...formData, option_b: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option B"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option C
                  </label>
                  <input
                    type="text"
                    value={formData.option_c}
                    onChange={(e) => setFormData({ ...formData, option_c: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option C"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Option D
                  </label>
                  <input
                    type="text"
                    value={formData.option_d}
                    onChange={(e) => setFormData({ ...formData, option_d: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Option D"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Correct Option *
                </label>
                <select
                  value={formData.correct_option}
                  onChange={(e) => setFormData({ ...formData, correct_option: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>

              {/* EXPLANATION FIELD - HIGHLIGHTED FOR EDIT MODAL */}
              <div className="bg-yellow-50 border-2 border-yellow-400 p-4 rounded-lg">
                <label className="block text-gray-900 font-bold mb-2 text-lg flex items-center gap-2">
                  <span>📝</span>
                  <span>Explanation (Optional) - EDIT MODE</span>
                </label>
                <textarea
                  value={formData.explanation}
                  onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                  rows="4"
                  className="w-full px-4 py-2 border-2 border-yellow-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                  placeholder="✏️ Explain why this is the correct answer - this helps students learn!"
                />
                <p className="text-xs text-gray-600 mt-2">💡 This explanation field is now HIGHLIGHTED to be easily visible</p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Mathematics"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={formData.topic}
                    onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Algebra"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Difficulty
                  </label>
                  <select
                    value={formData.difficulty_level}
                    onChange={(e) => setFormData({ ...formData, difficulty_level: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  {loading ? 'Updating...' : 'Update Question'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false)
                    setCurrentQuestion(null)
                    resetForm()
                  }}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && currentQuestion && (
        <div 
          id="preview-modal-container"
          className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black bg-opacity-75" 
          style={{ 
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999999
          }}
          onMouseDown={(e) => {
            // Only close if clicking directly on the backdrop
            if (e.target === e.currentTarget) {
              console.log('Backdrop clicked - closing modal')
              setShowPreviewModal(false)
              setCurrentQuestion(null)
            }
          }}
        >
          <div 
            className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            style={{ 
              backgroundColor: 'white',
              zIndex: 1000000,
              position: 'relative'
            }}
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Question Preview</h2>
                <button
                  onClick={() => {
                    setShowPreviewModal(false)
                    setCurrentQuestion(null)
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewMode('student')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                    previewMode === 'student'
                      ? 'bg-blue-100 text-blue-900'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <EyeOff className="w-4 h-4" />
                  Student View
                </button>
                <button
                  onClick={() => setPreviewMode('admin')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                    previewMode === 'admin'
                      ? 'bg-blue-100 text-blue-900'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Admin View
                </button>
              </div>
            </div>
            
            <div className="p-6">
              {/* Question Number */}
              <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 font-medium rounded-full">
                  Question {currentQuestion.question_number}
                </span>
                {previewMode === 'admin' && currentQuestion.subject && (
                  <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                    {currentQuestion.subject}
                  </span>
                )}
                {previewMode === 'admin' && currentQuestion.topic && (
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                    {currentQuestion.topic}
                  </span>
                )}
              </div>

              {/* Question Text */}
              <p className="text-lg text-gray-900 mb-6">{currentQuestion.question_text}</p>

              {/* Options */}
              <div className="space-y-3 mb-6">
                {(currentQuestion.exam_question_options || [])
                  .sort((a, b) => a.option_key.localeCompare(b.option_key))
                  .map((option) => {
                    // Handle both array and object formats for answer keys
                    const answerKey = Array.isArray(currentQuestion.exam_answer_keys) 
                      ? currentQuestion.exam_answer_keys[0] 
                      : currentQuestion.exam_answer_keys
                    const isCorrect = option.option_key === answerKey?.correct_option
                    const showAnswer = previewMode === 'admin'

                    return (
                      <div
                        key={option.id}
                        className={`flex items-start gap-3 p-4 rounded-lg border-2 transition ${
                          showAnswer && isCorrect
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-300 bg-white hover:border-blue-400 cursor-pointer'
                        }`}
                      >
                        <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-medium ${
                          showAnswer && isCorrect
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-200 text-gray-700'
                        }`}>
                          {option.option_key}
                        </span>
                        <p className="flex-1 text-gray-900 pt-1">{option.option_text}</p>
                        {showAnswer && isCorrect && (
                          <CheckCircle className="flex-shrink-0 w-6 h-6 text-green-600" />
                        )}
                      </div>
                    )
                  })}
              </div>

              {/* Explanation - Always show in preview */}
              {(() => {
                const answerKey = Array.isArray(currentQuestion.exam_answer_keys) 
                  ? currentQuestion.exam_answer_keys[0] 
                  : currentQuestion.exam_answer_keys
                return answerKey?.explanation ? (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-medium text-blue-900 mb-2">
                      <span className="inline-flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        Explanation:
                      </span>
                    </p>
                    <p className="text-sm text-blue-800 leading-relaxed">{answerKey.explanation}</p>
                  </div>
                ) : null
              })()}

              {/* Info Banner */}
              <div className={`mt-6 p-4 rounded-lg ${
                previewMode === 'student' 
                  ? 'bg-amber-50 border border-amber-200'
                  : 'bg-green-50 border border-green-200'
              }`}>
                <p className={`text-sm ${
                  previewMode === 'student' ? 'text-amber-800' : 'text-green-800'
                }`}>
                  {previewMode === 'student' 
                    ? '👁️ This is what students will see during the exam (without correct answers)'
                    : '✅ Admin view shows the correct answer and explanation'
                  }
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageExamQuestions
