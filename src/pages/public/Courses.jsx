import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { Search, BookOpen, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Courses = () => {
  const navigate = useNavigate()
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')
  const [user, setUser] = useState(null)
  const [userPurchases, setUserPurchases] = useState(new Set())

  // Calculate discount percentage
  const getDiscountPercentage = (original, selling) => {
    if (!original || original <= selling) return 0
    return Math.round(((original - selling) / original) * 100)
  }

  useEffect(() => {
    checkUser()
    fetchCategories()
    fetchCourses()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    
    if (user) {
      fetchUserPurchases(user.id)
    }
  }

  const fetchUserPurchases = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('purchases')
        .select('course_id')
        .eq('user_id', userId)
        .eq('payment_status', 'completed')
        .not('course_id', 'is', null)

      if (error) throw error

      const purchasedIds = new Set(data.map(p => p.course_id))
      setUserPurchases(purchasedIds)
    } catch (error) {
      console.error('Error fetching user purchases:', error)
    }
  }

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

  const hasPurchased = (courseId) => {
    return userPurchases.has(courseId)
  }

  return (
    <div className="min-h-screen bg-white">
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

      {/* Search and Filter - White Background */}
      <section className="bg-white py-8">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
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
        </div>
      </section>

      {/* Courses Grid - Light Blue Background */}
      <section className="bg-blue-50 py-6 md:py-10">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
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
            {courses.map((course) => {
              const purchased = hasPurchased(course.id)
              const discount = getDiscountPercentage(course.original_price, course.price)
              
              return (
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
                      className="w-full h-full object-contain"
                    />
                    {/* Discount Badge */}
                    {discount > 0 && !purchased && (
                      <div className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-md z-10">
                        {discount}% OFF
                      </div>
                    )}
                    {purchased && (
                      <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Purchased
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative aspect-video bg-gradient-to-br from-teal/20 to-navy/20 flex items-center justify-center">
                    <BookOpen className="w-12 h-12 md:w-14 md:h-14 text-teal" />
                    {/* Discount Badge */}
                    {discount > 0 && !purchased && (
                      <div className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-md z-10">
                        {discount}% OFF
                      </div>
                    )}
                    {purchased && (
                      <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Purchased
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4 md:p-5 flex flex-col">
                  {course.course_categories && (
                    <span className="px-2.5 py-1 bg-teal/10 text-teal text-[11px] md:text-[12px] font-semibold rounded font-body inline-block mb-2 w-fit">
                      {course.course_categories.name}
                    </span>
                  )}

                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-2 line-clamp-2 leading-tight">
                    {course.title}
                  </h3>

                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body mb-4 line-clamp-2 leading-snug">
                    {course.description}
                  </p>

                  {/* Pricing Section */}
                  <div className="mt-auto">
                    <div className="flex items-center gap-2 mb-3">
                      {discount > 0 && course.original_price ? (
                        <>
                          <span className="text-[16px] text-gray-400 line-through font-body">
                            ₹{course.original_price.toLocaleString()}
                          </span>
                          <span className="text-[24px] font-bold text-green-600 font-heading">
                            ₹{course.price.toLocaleString()}
                          </span>
                          <span className="ml-auto text-[13px] font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
                            Save {discount}%
                          </span>
                        </>
                      ) : (
                        <span className="text-[24px] font-bold text-green-600 font-heading">
                          ₹{course.price.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {/* Action Button */}
                    {purchased ? (
                      <button
                        onClick={() => navigate(`/course-viewer/${course.id}`)}
                        className="w-full px-4 py-2.5 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition text-[14px] font-body flex items-center justify-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Start Learning
                      </button>
                    ) : (
                      <Link
                        to={`/courses/${course.id}`}
                        className="block text-center w-full px-4 py-2.5 bg-gradient-to-r from-red-500 to-orange-500 text-white font-semibold rounded-lg hover:from-red-600 hover:to-orange-600 transition text-[14px] font-body shadow-md hover:shadow-lg"
                      >
                        Buy Now
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )})}
          </div>
        )}
        </div>
      </section>
    </div>
  )
}

export default Courses
