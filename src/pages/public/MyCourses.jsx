import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { GraduationCap, ArrowLeft, Loader2, CheckCircle, PlayCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const MyCourses = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const paymentSuccess = searchParams.get('payment') === 'success'
  
  console.log('MyCourses component loaded!')
  
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [errorState, setErrorState] = useState(null)

  useEffect(() => {
    checkUserAndFetchPurchases()
  }, [])

  useEffect(() => {
    if (paymentSuccess) {
      showToast.success('🎉 Payment successful! Your course is now available.')
    }
  }, [paymentSuccess])

  const checkUserAndFetchPurchases = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError) {
        console.error('Auth error:', authError)
        setErrorState('Authentication error. Please try logging in again.')
        setLoading(false)
        setTimeout(() => {
          navigate('/login?redirect=/my-courses', { replace: true })
        }, 2000)
        return
      }
      
      if (!user) {
        navigate('/login?redirect=/my-courses', { replace: true })
        return
      }
      
      setUser(user)
      await fetchPurchases(user.id)
    } catch (error) {
      console.error('Error:', error)
      setErrorState(`Error loading your courses: ${error.message}`)
      setLoading(false)
      showToast.error('Error loading your courses. Please try again.')
    }
  }

  const fetchPurchases = async (userId) => {
    try {
      console.log('Fetching course purchases for user:', userId)
      
      const { data, error } = await supabase
        .from('purchases')
        .select(`
          *,
          course:courses(
            id,
            title,
            description,
            image_url,
            price,
            published,
            course_categories(name)
          )
        `)
        .eq('user_id', userId)
        .eq('payment_status', 'completed')
        .not('course_id', 'is', null)
        .order('purchased_at', { ascending: false })

      if (error) {
        console.error('Error fetching purchases:', error)
        throw error
      }

      console.log('Fetched purchases:', data)
      
      // Filter out any purchases where the course was deleted or unpublished
      const validPurchases = (data || []).filter(p => p.course && p.course.published)
      
      setPurchases(validPurchases)
    } catch (error) {
      console.error('Error fetching purchases:', error)
      showToast.error('Failed to load your courses')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
          <div className="text-xl text-gray-600">Loading your courses...</div>
        </div>
      </div>
    )
  }

  if (errorState) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="text-red-600 text-xl mb-4">{errorState}</div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700"
          >
            <ArrowLeft className="w-5 h-5" />
            Browse Courses
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              My Courses
            </h1>
            <p className="text-xl text-gray-600 mb-2">
              Your purchased courses
            </p>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">MY COURSES</span>
            </p>
          </div>
        </div>
      </section>

      {/* Success Banner */}
      {paymentSuccess && (
        <section className="container mx-auto px-4 -mt-6 relative z-10">
          <div className="bg-green-100 border-2 border-green-500 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center gap-4">
              <CheckCircle className="w-10 h-10 text-green-600 flex-shrink-0" />
              <div>
                <h3 className="text-xl font-bold text-green-900 mb-1">
                  🎉 Payment Successful!
                </h3>
                <p className="text-green-700">
                  Your course has been added to your library. Start learning now!
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Courses Grid */}
      <section className="container mx-auto px-4 py-12">
        {purchases.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
            <GraduationCap className="w-20 h-20 text-gray-400 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              No Courses Yet
            </h2>
            <p className="text-gray-600 mb-8">
              You haven't purchased any courses yet. Browse our course catalog to get started!
            </p>
            <Link
              to="/courses"
              className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium"
            >
              Browse Courses
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6 text-gray-700">
              <span className="font-semibold">{purchases.length}</span> {purchases.length === 1 ? 'course' : 'courses'} purchased
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {purchases.map((purchase) => {
                const course = purchase.course

                return (
                  <div
                    key={purchase.id}
                    className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
                  >
                    {/* Course Image */}
                    <div className="relative aspect-video overflow-hidden bg-gray-100">
                      {course.image_url ? (
                        <img
                          src={course.image_url}
                          alt={course.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
                          <GraduationCap className="w-20 h-20 text-white/50" />
                        </div>
                      )}
                    </div>

                    {/* Course Info */}
                    <div className="p-6">
                      {course.course_categories && (
                        <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full mb-3">
                          {course.course_categories.name}
                        </span>
                      )}

                      <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                        {course.title}
                      </h3>

                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {course.description}
                      </p>

                      <div className="mb-4 pb-4 border-b">
                        <div className="text-sm text-gray-500">
                          Purchased on {new Date(purchase.purchased_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </div>
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => navigate(`/course-viewer/${course.id}`)}
                        className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition font-medium flex items-center justify-center gap-2"
                      >
                        <PlayCircle className="w-5 h-5" />
                        Start Learning
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default MyCourses
