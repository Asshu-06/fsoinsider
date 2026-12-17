import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, Users, Clock, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../context/CartContext'
import { showToast } from '../../utils/toast'

const CourseDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart, isInCart } = useCart()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)
  const [hasPurchased, setHasPurchased] = useState(false)
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    fetchCourse()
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
            <div className="flex items-center gap-6 text-gray-700">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                <span>1,234 Students</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                <span>12 Hours</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                <span>Last Updated {new Date(course.updated_at || course.created_at).toLocaleDateString()}</span>
              </div>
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
              <div className="mb-8 rounded-2xl overflow-hidden shadow-lg">
                <img
                  src={course.image_url}
                  alt={course.title}
                  className="w-full h-96 object-cover"
                />
              </div>
            )}

            {/* What You'll Learn */}
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">What You'll Learn</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                  <span className="text-gray-700">Master the fundamentals</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                  <span className="text-gray-700">Practical hands-on experience</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                  <span className="text-gray-700">Real-world projects</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                  <span className="text-gray-700">Certificate of completion</span>
                </div>
              </div>
            </div>

            {/* Course Description */}
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Course</h2>
              <div className="prose max-w-none text-gray-700">
                <p>{course.description || 'No detailed description available.'}</p>
              </div>
            </div>

            {/* Requirements */}
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Requirements</h2>
              <ul className="list-disc list-inside space-y-2 text-gray-700">
                <li>Basic understanding of the subject</li>
                <li>Computer with internet connection</li>
                <li>Willingness to learn</li>
              </ul>
            </div>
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

              <div className="mt-6 pt-6 border-t">
                <h3 className="font-bold text-gray-900 mb-4">This course includes:</h3>
                <ul className="space-y-3 text-gray-700">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    <span>12 hours video content</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    <span>Downloadable resources</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    <span>Full lifetime access</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    <span>Certificate of completion</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default CourseDetail
