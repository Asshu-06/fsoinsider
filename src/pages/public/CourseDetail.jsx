import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, Users, Clock, CheckCircle, Lock, BookOpen, FileText } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../context/CartContext'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { showToast } from '../../utils/toast'

const CourseDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart, isInCart } = useCart()
  const [course, setCourse] = useState(null)
  const [courseEbooks, setCourseEbooks] = useState([])
  const [courseExaminations, setCourseExaminations] = useState([])
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)
  const [hasPurchased, setHasPurchased] = useState(false)
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    fetchCourse()
    fetchCourseResources()
    checkPurchaseStatus()
  }, [id])

  const fetchCourse = async () => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select(`
          *,
          course_categories(name)
        `)
        .eq('id', id)
        .eq('published', true)
        .single()

      if (error) throw error
      setCourse(data)
    } catch (error) {
      console.error('Error fetching course:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkPurchaseStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('purchases')
        .select('id')
        .eq('user_id', user.id)
        .eq('course_id', id)
        .eq('payment_status', 'completed')
        .maybeSingle()

      if (!error && data) {
        setHasPurchased(true)
      }
    } catch (error) {
      console.error('Error checking purchase status:', error)
    }
  }

  const handleEnrollNow = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        navigate('/login?redirect=/courses/' + id)
        return
      }

      if (hasPurchased) {
        navigate('/my-courses')
        return
      }

      setPurchasing(true)

      // Check if development mode
      const isDevelopmentMode = import.meta.env.VITE_RAZORPAY_KEY_ID === 'dev_mode'

      if (isDevelopmentMode) {
        // Development mode - simulate purchase
        await handleDevelopmentPurchase()
      } else {
        // Production mode - Razorpay payment
        await handleRazorpayPurchase()
      }
    } catch (error) {
      console.error('Error during enrollment:', error)
      alert('Failed to process enrollment. Please try again.')
    } finally {
      setPurchasing(false)
    }
  }

  const handleDevelopmentPurchase = async () => {
    const { data: { user } } = await supabase.auth.getUser()

    // Check for existing purchase
    const { data: existing } = await supabase
      .from('purchases')
      .select('id, payment_status')
      .eq('user_id', user.id)
      .eq('course_id', course.id)
      .maybeSingle()

    if (existing) {
      if (existing.payment_status === 'completed') {
        alert('You have already purchased this course!')
        navigate('/my-courses')
        return
      }

      // Update existing pending/failed purchase
      const { error } = await supabase
        .from('purchases')
        .update({
          payment_status: 'completed',
          amount: course.price,
          razorpay_payment_id: 'dev_payment_' + Date.now(),
          razorpay_order_id: 'dev_order_' + Date.now()
        })
        .eq('id', existing.id)

      if (error) throw error
    } else {
      // Create new purchase
      const { error } = await supabase
        .from('purchases')
        .insert({
          user_id: user.id,
          course_id: course.id,
          purchase_type: 'course',
          amount: course.price,
          currency: 'INR',
          payment_status: 'completed',
          razorpay_payment_id: 'dev_payment_' + Date.now(),
          razorpay_order_id: 'dev_order_' + Date.now()
        })

      if (error) throw error
    }

    alert('Development Mode: Course purchase simulated successfully!')
    navigate('/my-courses?payment=success')
  }

  const handleRazorpayPurchase = async () => {
    // Load Razorpay script
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    document.body.appendChild(script)

    script.onload = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      // Create Razorpay order via Edge Function
      const { data: orderData, error: orderError } = await supabase
        .functions.invoke('create-course-order', {
          body: {
            courseId: course.id,
            amount: course.price
          }
        })

      if (orderError) throw orderError

      // Open Razorpay payment
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: course.price * 100,
        currency: 'INR',
        name: 'FSO Insider',
        description: course.title,
        order_id: orderData.orderId,
        handler: async function (response) {
          // Verify payment
          try {
            const { error: verifyError } = await supabase
              .functions.invoke('verify-course-payment', {
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  courseId: course.id
                }
              })

            if (verifyError) throw verifyError

            alert('Payment successful! Course enrolled.')
            navigate('/my-courses?payment=success')
          } catch (error) {
            console.error('Payment verification failed:', error)
            alert('Payment verification failed. Please contact support.')
          }
        },
        prefill: {
          email: user.email
        },
        theme: {
          color: '#9333ea'
        }
      }

      const razorpay = new window.Razorpay(options)
      razorpay.open()
    }
  }

  const handleAddToCart = async () => {
    if (!course) return

    try {
      setAddingToCart(true)

      const added = addToCart({
        id: course.id,
        title: course.title,
        price: course.price,
        type: 'course',
        image_url: course.image_url
      })

      if (added) {
        showToast.success('✅ Course added to cart!')
      }
      // If added === false, login modal is already open
    } catch (error) {
      console.error('Error adding to cart:', error)
      showToast.error('Failed to add course to cart')
    } finally {
      setAddingToCart(false)
    }
  }

  const handleBuyNow = async () => {
    if (!course) return

    try {
      setAddingToCart(true)

      const added = addToCart({
        id: course.id,
        title: course.title,
        price: course.price,
        type: 'course',
        image_url: course.image_url
      })

      if (added) {
        showToast.success('✅ Course added to cart!')
        navigate('/checkout')
      }
      // If added === false, login modal is already open
    } catch (error) {
      console.error('Error adding to cart:', error)
      showToast.error('Failed to add course to cart')
    } finally {
      setAddingToCart(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading course details...</div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-12">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Course Not Found</h2>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700"
            >
              <ArrowLeft className="w-5 h-5" />
              Back to Courses
            </Link>
          </div>
        </div>
      </div>
    )
  }

  async function fetchCourseResources() {
    try {
      const [ebooksResult, examinationsResult] = await Promise.all([
        supabase.from('course_ebooks').select('id,order_index,ebooks(id,title,published,is_free)').eq('course_id', id).order('order_index'),
        supabase.from('course_examinations').select('id,order_index,examinations(id,title,published,is_free,duration_minutes,total_marks)').eq('course_id', id).order('order_index')
      ])
      if (ebooksResult.error) throw ebooksResult.error
      if (examinationsResult.error) throw examinationsResult.error
      setCourseEbooks((ebooksResult.data || []).filter(item => item.ebooks?.published))
      setCourseExaminations((examinationsResult.data || []).filter(item => item.examinations?.published))
    } catch (error) {
      console.error('Error loading course resource previews:', error)
      setCourseEbooks([])
      setCourseExaminations([])
    }
  }

  const studentsCount = Number(course.students_count)
  const durationHours = Number(course.duration_hours)
  const whatYouLearn = Array.isArray(course.what_you_learn) ? course.what_you_learn.filter(Boolean) : []
  const requirements = Array.isArray(course.requirements) ? course.requirements.filter(Boolean) : []
  const courseIncludes = Array.isArray(course.course_includes) ? course.course_includes.filter(Boolean) : []
  const aboutCourse = (course.about_course || course.description || '').trim()
  const lastUpdated = course.last_updated_date || course.updated_at || course.created_at
  const formattedLastUpdated = lastUpdated
    ? new Date(lastUpdated.length === 10 ? `${lastUpdated}T00:00:00` : lastUpdated).toLocaleDateString()
    : null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-gray-700 hover:text-purple-600 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Courses
          </Link>
          <div className="max-w-4xl">
            <div className="mb-4">
              {course.course_categories?.name && (
                <span className="inline-block px-4 py-1 bg-purple-600 text-white text-sm font-medium rounded-full">
                  {course.course_categories.name}
                </span>
              )}
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              {course.title}
            </h1>
            <p className="text-xl text-gray-600 mb-6">
              {course.description}
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-gray-700">
              {Number.isFinite(studentsCount) && studentsCount > 0 && (
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  <span>{studentsCount.toLocaleString()} {studentsCount === 1 ? 'Student' : 'Students'}</span>
                </div>
              )}
              {Number.isFinite(durationHours) && durationHours > 0 && (
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  <span>{durationHours} {durationHours === 1 ? 'Hour' : 'Hours'}</span>
                </div>
              )}
              {formattedLastUpdated && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  <span>Last Updated {formattedLastUpdated}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Course Content */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="md:col-span-2">
            {/* Course Image */}
            {course.image_url && (
              <div className="mb-8 aspect-video rounded-2xl overflow-hidden shadow-lg bg-gray-100">
                <img
                  src={course.image_url}
                  alt={course.title}
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            {/* What You'll Learn */}
            {whatYouLearn.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">What You'll Learn</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {whatYouLearn.map((outcome, index) => (
                    <div key={`${index}-${outcome}`} className="flex items-start gap-3">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                      <span className="text-gray-700">{outcome}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Course Description */}
            {aboutCourse && (
              <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Course</h2>
                <div className="prose max-w-none text-gray-700 whitespace-pre-line">
                  <p>{aboutCourse}</p>
                </div>
              </div>
            )}

            {/* Requirements */}
            {requirements.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Requirements</h2>
                <ul className="list-disc list-inside space-y-2 text-gray-700">
                  {requirements.map((requirement, index) => <li key={`${index}-${requirement}`}>{requirement}</li>)}
                </ul>
              </div>
            )}

            {(courseEbooks.length > 0 || courseExaminations.length > 0) && (
              <div className="bg-white rounded-2xl shadow-lg p-8 mt-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Course ebooks and mock tests</h2>
                <p className="text-gray-600 mb-6">
                  {hasPurchased ? 'These published resources are included with your course.' : 'These paid resources are included when you purchase this course.'}
                </p>
                <div className="space-y-3">
                  {courseEbooks.map(item => (
                    <div key={`ebook-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 border rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <BookOpen className="w-5 h-5 text-purple-600 mt-0.5" />
                        <div><EbookCourseTag courseNames={[course.title]} className="mb-1" /><p className="font-semibold text-gray-900">{item.ebooks.title}</p><p className="text-sm text-gray-500">eBook / PDF · {hasPurchased ? 'Included with your course' : 'Paid · locked until course purchase'}</p></div>
                      </div>
                      {!hasPurchased && !item.ebooks.is_free && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800"><Lock className="w-3 h-3" />Paid</span>}
                      <Link to={`/ebooks/${item.ebooks.id}`} className="text-sm font-medium text-purple-600 hover:underline">View eBook</Link>
                    </div>
                  ))}
                  {courseExaminations.map(item => (
                    <div key={`exam-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 border rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
                        <div><p className="font-semibold text-gray-900">{item.examinations.title}</p><p className="text-sm text-gray-500">Mock test · {item.examinations.duration_minutes || 0} minutes · {item.examinations.total_marks || 0} marks · {hasPurchased ? 'Included with your course' : 'Paid · locked until course purchase'}</p></div>
                      </div>
                      {!hasPurchased && !item.examinations.is_free && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800"><Lock className="w-3 h-3" />Paid</span>}
                      <Link
                        to={`/examinations/${item.examinations.id}?fromCourse=true&courseId=${encodeURIComponent(id)}`}
                        state={{ fromCourse: true, courseId: id }}
                        className="text-sm font-medium text-blue-600 hover:underline"
                      >
                        View test
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="md:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-6">
              <div className="text-center mb-6">
                <div className="text-4xl font-bold text-purple-600 mb-2">
                  ₹{course.price.toLocaleString()}
                </div>
                <div className="text-gray-500">One-time payment</div>
              </div>

              {hasPurchased ? (
                <button 
                  className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-lg hover:opacity-90 transition mb-3"
                  onClick={() => navigate('/my-courses')}
                >
                  Go to My Courses
                </button>
              ) : isInCart(course.id) ? (
                <>
                  <button 
                    className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-lg hover:opacity-90 transition mb-3"
                    onClick={() => navigate('/cart')}
                  >
                    Go to Cart
                  </button>
                  <button 
                    className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:opacity-90 transition"
                    onClick={() => navigate('/checkout')}
                  >
                    Checkout Now
                  </button>
                </>
              ) : (
                <>
                  <button 
                    className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:opacity-90 transition mb-3 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleBuyNow}
                    disabled={addingToCart}
                  >
                    {addingToCart ? 'Adding...' : 'Buy Now'}
                  </button>

                  <button 
                    className="w-full px-6 py-3 border-2 border-purple-600 text-purple-600 font-semibold rounded-lg hover:bg-purple-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleAddToCart}
                    disabled={addingToCart}
                  >
                    {addingToCart ? 'Adding...' : 'Add to Cart'}
                  </button>
                </>
              )}

              {courseIncludes.length > 0 && (
                <div className="mt-6 pt-6 border-t">
                  <h3 className="font-bold text-gray-900 mb-4">This course includes:</h3>
                  <ul className="space-y-3 text-gray-700">
                    {courseIncludes.map((item, index) => (
                      <li key={`${index}-${item}`} className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default CourseDetail
