import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Clock, FileText, Award, Play, Lock } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Examinations = () => {
  const navigate = useNavigate()
  const [examinations, setExaminations] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [user, setUser] = useState(null)

  useEffect(() => {
    checkUser()
    fetchCategories()
    fetchExaminations()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
  }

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
          exam_subcategories(name),
          exam_questions(count)
        `)
        .eq('published', true)
        .eq('archived', false)
        .order('created_at', { ascending: false })

      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory)
      }

      if (searchQuery.trim()) {
        query = query.ilike('title', `%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setExaminations(data || [])
    } catch (error) {
      console.error('Error fetching examinations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExaminations()
  }, [selectedCategory, searchQuery])

  const getQuestionCount = (exam) => {
    return exam.exam_questions?.[0]?.count || 0
  }

  const handleStartExam = (examId) => {
    if (!user) {
      alert('Please login to take the examination')
      navigate('/login')
      return
    }
    navigate(`/examinations/${examId}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Online Examinations
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">EXAMINATIONS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="container mx-auto px-4 -mt-8 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search examinations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Examinations Grid */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading examinations...</div>
          </div>
        ) : examinations.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600">No examinations found</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {examinations.map((exam) => (
              <div
                key={exam.id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
              >
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex flex-col gap-1">
                      {exam.exam_categories && (
                        <span className="px-3 py-1 bg-white/20 backdrop-blur-sm text-white text-xs font-medium rounded-full w-fit">
                          {exam.exam_categories.name}
                        </span>
                      )}
                      {exam.exam_subcategories && (
                        <span className="px-3 py-1 bg-white/10 backdrop-blur-sm text-white text-xs font-medium rounded-full w-fit">
                          {exam.exam_subcategories.name}
                        </span>
                      )}
                    </div>
                    {exam.is_free ? (
                      <span className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                        FREE
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-yellow-500 text-white text-xs font-medium rounded-full flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        ₹{exam.price}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold mt-3">
                    {exam.title}
                  </h3>
                </div>

                <div className="p-6">
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {exam.description || 'No description available'}
                  </p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-gray-700">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span className="text-sm">{getQuestionCount(exam)} Questions</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Clock className="w-4 h-4 text-orange-600" />
                      <span className="text-sm">{exam.duration_minutes} Minutes</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Award className="w-4 h-4 text-purple-600" />
                      <span className="text-sm">{exam.total_marks} Marks</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartExam(exam.id)}
                    className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5" />
                    Start Test
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Examinations
