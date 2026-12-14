import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Copy, Eye, EyeOff, Archive, BarChart2, Upload, List } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Examinations = () => {
  const [examinations, setExaminations] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetchCategories()
    fetchExaminations()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchExaminations = async () => {
    try {
      let query = supabase
        .from('examinations')
        .select(`
          *,
          exam_categories(name),
          exam_subcategories(name)
        `)
        .order('created_at', { ascending: false })

      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory)
      }

      if (statusFilter !== 'all') {
        if (statusFilter === 'published') {
          query = query.eq('published', true).eq('archived', false)
        } else if (statusFilter === 'draft') {
          query = query.eq('published', false).eq('archived', false)
        } else if (statusFilter === 'archived') {
          query = query.eq('archived', true)
        }
      }

      if (searchQuery.trim()) {
        query = query.ilike('title', `%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      
      // Fetch question counts separately
      if (data && data.length > 0) {
        const examIds = data.map(exam => exam.id)
        
        // Get question counts
        const { data: questionCounts } = await supabase
          .from('exam_questions')
          .select('examination_id')
          .in('examination_id', examIds)
        
        // Count questions per exam
        const countMap = {}
        if (questionCounts) {
          questionCounts.forEach(q => {
            countMap[q.examination_id] = (countMap[q.examination_id] || 0) + 1
          })
        }
        
        // Try to fetch bundle information separately to avoid join errors
        try {
          const { data: bundleData } = await supabase
            .from('bundle_exams')
            .select('examination_id, exam_bundles(id, title)')
            .in('examination_id', examIds)
          
          // Merge data with examinations
          data.forEach(exam => {
            exam.question_count = countMap[exam.id] || 0
            exam.bundle_exams = bundleData ? bundleData.filter(b => b.examination_id === exam.id) : []
          })
        } catch (bundleError) {
          // Silently fail if bundle tables don't exist
          console.warn('Bundle data not available:', bundleError.message)
          data.forEach(exam => {
            exam.question_count = countMap[exam.id] || 0
            exam.bundle_exams = []
          })
        }
      }
      
      setExaminations(data || [])
    } catch (error) {
      console.error('Error fetching examinations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExaminations()
  }, [selectedCategory, statusFilter, searchQuery])

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this examination? This will also delete all questions, student attempts, and results.')) return

    try {
      console.log('Starting deletion process for exam:', id)
      
      // Delete in order: results -> attempts -> answer keys -> options -> questions -> bundle relations -> user access -> examination
      
      // 1. Delete exam results
      console.log('Deleting exam results...')
      const { error: resultsError } = await supabase.from('exam_results').delete().eq('examination_id', id)
      if (resultsError && resultsError.code !== 'PGRST116') {
        console.error('Error deleting results:', resultsError)
        // Continue anyway as results might not exist or have RLS restrictions
      }
      
      // 2. Delete exam attempts
      console.log('Deleting exam attempts...')
      const { error: attemptsError } = await supabase.from('exam_attempts').delete().eq('examination_id', id)
      if (attemptsError && attemptsError.code !== 'PGRST116') {
        console.error('Error deleting attempts:', attemptsError)
        // Continue anyway
      }
      
      // 3. Get all question IDs for this exam
      console.log('Fetching questions...')
      const { data: questions, error: questionsQueryError } = await supabase
        .from('exam_questions')
        .select('id')
        .eq('examination_id', id)
      
      if (questionsQueryError) {
        console.error('Error fetching questions:', questionsQueryError)
      }
      
      if (questions && questions.length > 0) {
        const questionIds = questions.map(q => q.id)
        console.log('Found questions:', questionIds.length)
        
        // 4. Delete answer keys
        console.log('Deleting answer keys...')
        const { error: keysError } = await supabase.from('exam_answer_keys').delete().in('question_id', questionIds)
        if (keysError && keysError.code !== 'PGRST116') {
          console.error('Error deleting answer keys:', keysError)
        }
        
        // 5. Delete options
        console.log('Deleting options...')
        const { error: optionsError } = await supabase.from('exam_question_options').delete().in('question_id', questionIds)
        if (optionsError && optionsError.code !== 'PGRST116') {
          console.error('Error deleting options:', optionsError)
        }
        
        // 6. Delete questions
        console.log('Deleting questions...')
        const { error: questionsError } = await supabase.from('exam_questions').delete().in('id', questionIds)
        if (questionsError) {
          console.error('Error deleting questions:', questionsError)
          throw questionsError
        }
      }
      
      // 7. Delete bundle relationships (skip if table doesn't exist or has permission issues)
      console.log('Deleting bundle relationships...')
      try {
        await supabase.from('bundle_exams').delete().eq('examination_id', id)
      } catch (bundleError) {
        console.log('Skipping bundle deletion (table may not exist or have permissions):', bundleError)
      }
      
      // 8. Skip user exam access deletion if permission denied
      console.log('Deleting user access...')
      try {
        await supabase.from('user_exam_access').delete().eq('examination_id', id)
      } catch (accessError) {
        console.log('Skipping user access deletion (permission denied):', accessError)
      }
      
      // 9. Finally delete the examination
      console.log('Deleting examination...')
      const { error } = await supabase
        .from('examinations')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error deleting examination:', error)
        throw error
      }
      
      console.log('Examination deleted successfully!')
      alert('Examination deleted successfully!')
      fetchExaminations()
    } catch (error) {
      console.error('Error deleting examination:', error)
      alert(`Error deleting examination: ${error.message}\n\nCheck console for details.`)
    }
  }

  const handleDuplicate = async (exam) => {
    try {
      // Create duplicate examination
      const { data: newExam, error: examError } = await supabase
        .from('examinations')
        .insert([{
          category_id: exam.category_id,
          title: `${exam.title} (Copy)`,
          description: exam.description,
          instructions: exam.instructions,
          duration_minutes: exam.duration_minutes,
          total_marks: exam.total_marks,
          marks_per_question: exam.marks_per_question,
          negative_marks: exam.negative_marks,
          passing_marks: exam.passing_marks,
          max_attempts: exam.max_attempts,
          is_free: exam.is_free,
          price: exam.price,
          published: false
        }])
        .select()
        .single()

      if (examError) throw examError

      // Fetch and duplicate questions
      const { data: questions, error: questionsError } = await supabase
        .from('exam_questions')
        .select('*, exam_question_options(*), exam_answer_keys(*)')
        .eq('examination_id', exam.id)

      if (questionsError) throw questionsError

      if (questions && questions.length > 0) {
        for (const question of questions) {
          const { data: newQuestion, error: qError } = await supabase
            .from('exam_questions')
            .insert([{
              examination_id: newExam.id,
              question_number: question.question_number,
              question_text: question.question_text,
              explanation: question.explanation,
              marks: question.marks,
              display_order: question.display_order
            }])
            .select()
            .single()

          if (qError) throw qError

          // Duplicate options
          const options = question.exam_question_options.map(opt => ({
            question_id: newQuestion.id,
            option_key: opt.option_key,
            option_text: opt.option_text,
            display_order: opt.display_order
          }))

          const { error: optError } = await supabase
            .from('exam_question_options')
            .insert(options)

          if (optError) throw optError

          // Duplicate answer key
          if (question.exam_answer_keys && question.exam_answer_keys.length > 0) {
            const { error: ansError } = await supabase
              .from('exam_answer_keys')
              .insert([{
                question_id: newQuestion.id,
                correct_option: question.exam_answer_keys[0].correct_option
              }])

            if (ansError) throw ansError
          }
        }
      }

      alert('Examination duplicated successfully!')
      fetchExaminations()
    } catch (error) {
      console.error('Error duplicating examination:', error)
      alert('Error duplicating examination')
    }
  }

  const togglePublish = async (exam) => {
    try {
      const { error } = await supabase
        .from('examinations')
        .update({ published: !exam.published })
        .eq('id', exam.id)

      if (error) throw error
      fetchExaminations()
    } catch (error) {
      console.error('Error updating examination:', error)
    }
  }

  const toggleArchive = async (exam) => {
    try {
      const { error } = await supabase
        .from('examinations')
        .update({ archived: !exam.archived })
        .eq('id', exam.id)

      if (error) throw error
      fetchExaminations()
    } catch (error) {
      console.error('Error archiving examination:', error)
    }
  }

  const getQuestionCount = (exam) => {
    return exam.question_count || 0
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">All Examinations</h1>
        <div className="flex gap-3">
          <Link
            to="/admin/examinations/bulk-upload"
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <Upload className="w-5 h-5" />
            Bulk Upload
          </Link>
          <Link
            to="/admin/examinations/create"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            Create Examination
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search examinations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <Link
            to="/admin/examinations/results"
            className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <BarChart2 className="w-5 h-5" />
            View Results
          </Link>
        </div>
      </div>

      {/* Examinations Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Bundle
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Questions
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Duration
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Created
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : examinations.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                  No examinations found
                </td>
              </tr>
            ) : (
              examinations.map((exam) => (
                <tr key={exam.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{exam.title}</div>
                    <div className="text-sm text-gray-500">
                      {exam.total_marks} marks • {exam.is_free ? 'Free' : `₹${exam.price}`}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-900">{exam.exam_categories?.name || '-'}</div>
                    {exam.exam_subcategories && (
                      <div className="text-sm text-gray-500">{exam.exam_subcategories.name}</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {exam.bundle_exams && exam.bundle_exams.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {exam.bundle_exams.map((bundleExam, idx) => (
                          <span key={idx} className="inline-block px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                            {bundleExam.exam_bundles?.title || 'Unnamed Bundle'}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">No bundle</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-900 font-medium">
                    {getQuestionCount(exam)}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {exam.duration_minutes} min
                  </td>
                  <td className="px-6 py-4">
                    {exam.archived ? (
                      <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                        Archived
                      </span>
                    ) : (
                      <button
                        onClick={() => togglePublish(exam)}
                        className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                          exam.published
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {exam.published ? (
                          <>
                            <Eye className="w-4 h-4" />
                            Published
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-4 h-4" />
                            Draft
                          </>
                        )}
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {formatDate(exam.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/admin/examinations/${exam.id}/questions`}
                        className="text-green-600 hover:text-green-900"
                        title="Manage Questions"
                      >
                        <List className="w-5 h-5" />
                      </Link>
                      <Link
                        to={`/admin/examinations/edit/${exam.id}`}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <Edit className="w-5 h-5" />
                      </Link>
                      <button
                        onClick={() => handleDuplicate(exam)}
                        className="text-purple-600 hover:text-purple-900"
                        title="Duplicate"
                      >
                        <Copy className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => toggleArchive(exam)}
                        className="text-orange-600 hover:text-orange-900"
                        title={exam.archived ? 'Unarchive' : 'Archive'}
                      >
                        <Archive className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(exam.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}

export default Examinations

