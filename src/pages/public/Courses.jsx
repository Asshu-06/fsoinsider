import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, BookOpen } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Courses = () => {
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')

  useEffect(() => {
    fetchCategories()
    fetchCourses()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('course_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchCourses = async (query = '', categoryId = '') => {
    setLoading(true)
    try {
      let dbQuery = supabase
        .from('courses')
        .select(`
          *,
          course_categories(name)
        `)
        .eq('published', true)
        .order('created_at', { ascending: false })

      if (categoryId) {
        dbQuery = dbQuery.eq('category_id', categoryId)
      }

      if (query.trim()) {
        dbQuery = dbQuery.ilike('title', `%${query}%`)
      }

      const { data, error } = await dbQuery

      if (error) throw error
      setCourses(data || [])
    } catch (error) {
      console.error('Error fetching courses:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCourses(searchQuery, selectedCategory)
    }, 500) // Debounce search by 500ms

    return () => clearTimeout(timer)
  }, [selectedCategory, searchQuery])

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Page Banner */}
      <section className="bg-navy py-8 md:py-12">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="text-center">
            <h1 className="text-[24px] md:text-[28px] lg:text-[32px] font-heading font-bold text-white mb-2">
              Our Courses
            </h1>
            <p className="text-[13px] md:text-[14px] text-gray-300 font-body">
              <Link to="/" className="hover:text-golden transition">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-golden font-medium">COURSES</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px] -mt-6 relative z-20">
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-5 border border-[#E2E8F0]">
          <div className="grid md:grid-cols-2 gap-3 md:gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 pr-10 rounded-lg border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-teal font-body text-[14px]"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value)
                if (e.target.value) {
                  setSearchParams({ category: e.target.value })
                } else {
                  setSearchParams({})
                }
              }}
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-teal font-body text-[14px] bg-white"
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

      {/* Courses Grid */}
      <section className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px] py-6 md:py-10">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">Loading courses...</div>
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">No courses found</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {courses.map((course) => (
              <div
                key={course.id}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition overflow-hidden border border-[#E2E8F0]"
              >
                {/* 16:9 Image Thumbnail */}
                {course.image_url ? (
                  <div className="relative aspect-video overflow-hidden bg-gray-100">
                    <img
                      src={course.image_url}
                      alt={course.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="relative aspect-video bg-gradient-to-br from-teal/20 to-navy/20 flex items-center justify-center">
                    <BookOpen className="w-12 h-12 md:w-14 md:h-14 text-teal" />
                  </div>
                )}

                <div className="p-4 md:p-5">
                  {course.course_categories && (
                    <span className="px-2.5 py-1 bg-teal/10 text-teal text-[11px] md:text-[12px] font-semibold rounded font-body inline-block mb-2">
                      {course.course_categories.name}
                    </span>
                  )}

                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-2 line-clamp-2 leading-tight">
                    {course.title}
                  </h3>

                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body mb-3 line-clamp-2 leading-snug">
                    {course.description}
                  </p>

                  <div className="flex items-center justify-between">
                    <span className="text-[20px] md:text-[22px] font-bold text-teal font-heading">
                      ₹{course.price.toLocaleString()}
                    </span>
                    <Link
                      to={`/courses/${course.id}`}
                      className="px-4 py-2 bg-navy text-white font-semibold rounded-lg hover:bg-navy-deep transition text-[13px] md:text-[14px] font-body"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Courses
