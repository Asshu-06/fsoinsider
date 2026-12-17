import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, ArrowLeft, CreditCard, Loader2, Tag, X } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { supabase } from '../../lib/supabase'

const Checkout = () => {
  const navigate = useNavigate()
  const { cart, getCartTotal, clearCart } = useCart()
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponError, setCouponError] = useState('')
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [showCouponField, setShowCouponField] = useState(false)

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        navigate('/login?redirect=/checkout')
        return
      }
      setUser(user)
    } catch (error) {
      console.error('Error checking user:', error)
      navigate('/login?redirect=/checkout')
    }
  }

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }

  const validateCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError('Please enter a coupon code')
      return
    }

    setApplyingCoupon(true)
    setCouponError('')

    try {
      // Fetch coupon from database
      const { data: coupon, error: fetchError } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .single()

      if (fetchError || !coupon) {
        setCouponError('Invalid coupon code')
        setApplyingCoupon(false)
        return
      }

      // Check validity dates
      const now = new Date()
      const validFrom = new Date(coupon.valid_from)
      const validUntil = new Date(coupon.valid_until)

      if (now < validFrom || now > validUntil) {
        setCouponError('This coupon has expired')
        setApplyingCoupon(false)
        return
      }

      // Check usage limit
      if (coupon.usage_limit_type === 'limited' && coupon.current_uses >= coupon.max_uses) {
        setCouponError('This coupon has reached its usage limit')
        setApplyingCoupon(false)
        return
      }

      // Check minimum purchase amount
      const cartTotal = getCartTotal()
      if (cartTotal < parseFloat(coupon.min_purchase_amount)) {
        setCouponError(`Minimum purchase of ₹${coupon.min_purchase_amount} required`)
        setApplyingCoupon(false)
        return
      }

      // Check applicable item types
      if (coupon.applicable_to !== 'all') {
        const hasApplicableItems = cart.some(item => {
          if (coupon.applicable_to === 'ebooks') return item.type === 'ebook' || !item.type
          if (coupon.applicable_to === 'courses') return item.type === 'course'
          if (coupon.applicable_to === 'bundles') return item.type === 'bundle'
          return false
        })

        if (!hasApplicableItems) {
          setCouponError(`This coupon is only valid for ${coupon.applicable_to}`)
          setApplyingCoupon(false)
          return
        }
      }

      // Check if user already used this coupon (if one-per-user)
      if (coupon.usage_limit_type === 'one_per_user') {
        const { data: usage } = await supabase
          .from('coupon_usage')
          .select('id')
          .eq('coupon_id', coupon.id)
          .eq('user_id', user.id)
          .maybeSingle()

        if (usage) {
          setCouponError('You have already used this coupon')
          setApplyingCoupon(false)
          return
        }
      }

      // Coupon is valid
      setAppliedCoupon(coupon)
      setCouponError('')
      setApplyingCoupon(false)
    } catch (error) {
      console.error('Error validating coupon:', error)
      setCouponError('Failed to validate coupon')
      setApplyingCoupon(false)
    }
  }

  const removeCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError('')
    setShowCouponField(false)
  }

  const calculateDiscount = () => {
    if (!appliedCoupon) return 0

    const cartTotal = getCartTotal()
    let discount = 0

    if (appliedCoupon.discount_type === 'percentage') {
      discount = (cartTotal * parseFloat(appliedCoupon.discount_value)) / 100
      
      // Apply max discount limit if set
      if (appliedCoupon.max_discount_amount) {
        discount = Math.min(discount, parseFloat(appliedCoupon.max_discount_amount))
      }
    } else if (appliedCoupon.discount_type === 'amount') {
      discount = parseFloat(appliedCoupon.discount_value)
    }

    return Math.min(discount, cartTotal) // Discount cannot exceed cart total
  }

  const getFinalTotal = () => {
    return Math.max(0, getCartTotal() - calculateDiscount())
  }

  const handlePayment = async () => {
    if (!user) {
      setError('Please login to continue')
      return
    }

    if (cart.length === 0) {
      setError('Your cart is empty')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Check if development mode is enabled
      const isDevelopmentMode = import.meta.env.VITE_DEV_MODE === 'true'

      if (isDevelopmentMode) {
        // Development mode - simulate payment without Razorpay
        console.log('Development mode: Simulating payment...')
        await handleDevelopmentPayment()
        return
      }

      // Production/Real Razorpay mode
      await handleRazorpayPayment()
    } catch (error) {
      console.error('Payment error:', error)
      
      let errorMessage = 'Failed to initiate payment. Please try again.'
      
      // Handle specific error cases
      if (error.message && error.message.includes('duplicate key')) {
        errorMessage = 'Some items in your cart have already been purchased. Please refresh the page and try again.'
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setError(errorMessage)
      setLoading(false)
    }
  }

  const handleDevelopmentPayment = async () => {
    const totalAmount = getCartTotal()
    
    // Create/update purchase records
    const purchases = []
    
    for (const item of cart) {
      try {
        // Determine item type
        const itemType = item.type || 'ebook'
        const isEbook = itemType === 'ebook' || !item.type
        const isCourse = itemType === 'course'
        const isBundle = itemType === 'bundle'
        const isExamination = itemType === 'examination'
        
        // Check for existing purchase based on type
        const checkQuery = supabase
          .from('purchases')
          .select('id, payment_status')
          .eq('user_id', user.id)
        
        if (isEbook) {
          checkQuery.eq('ebook_id', item.id)
        } else if (isCourse) {
          checkQuery.eq('course_id', item.id)
        } else if (isBundle) {
          checkQuery.eq('bundle_id', item.id)
        } else if (isExamination) {
          checkQuery.eq('examination_id', item.id)
        }

        const { data: existingRecord } = await checkQuery.maybeSingle()

        if (existingRecord) {
          if (existingRecord.payment_status === 'completed') {
            console.log(`Item ${item.id} already purchased, skipping`)
            continue
          }

          // Update existing pending/failed purchase
          const { data: updated, error: updateError } = await supabase
            .from('purchases')
            .update({
              payment_status: 'completed',
              amount: item.sale_price || item.price || 0,
              razorpay_payment_id: 'dev_payment_' + Date.now(),
              razorpay_order_id: 'dev_order_' + Date.now()
            })
            .eq('id', existingRecord.id)
            .select()
            .single()

          if (updateError) throw updateError
          purchases.push(updated)
        } else {
          // Build purchase data based on type
          const purchaseData = {
            user_id: user.id,
            amount: item.sale_price || item.price || 0,
            currency: 'INR',
            payment_status: 'completed',
            purchase_type: itemType,
            razorpay_payment_id: 'dev_payment_' + Date.now(),
            razorpay_order_id: 'dev_order_' + Date.now()
          }

          // Add the appropriate ID field - ONLY ONE should be set
          if (isEbook) {
            purchaseData.ebook_id = item.id
          } else if (isCourse) {
            purchaseData.course_id = item.id
          } else if (isBundle) {
            purchaseData.bundle_id = item.id
          } else if (isExamination) {
            purchaseData.examination_id = item.id
          }

          console.log('Creating purchase with data:', purchaseData)

          const { data, error } = await supabase
            .from('purchases')
            .insert(purchaseData)
            .select()
            .single()

          if (error) {
            console.error('Purchase insert error:', error)
            if (error.code === '23505') {
              // Build query based on type
              const checkQuery = supabase
                .from('purchases')
                .select('*')
                .eq('user_id', user.id)
              
              if (isEbook) {
                checkQuery.eq('ebook_id', item.id)
              } else if (isCourse) {
                checkQuery.eq('course_id', item.id)
              }

              const { data: existing } = await checkQuery.single()

              if (existing) {
                const { data: updated } = await supabase
                  .from('purchases')
                  .update({
                    payment_status: 'completed',
                    amount: item.sale_price || item.price || 0
                  })
                  .eq('id', existing.id)
                  .select()
                  .single()
                
                purchases.push(updated)
                continue
              }
            }
            throw error
          }
          purchases.push(data)
        }
      } catch (itemError) {
        console.error(`Error processing item ${item.id}:`, itemError)
        throw itemError
      }
    }

    // Clear cart and redirect
    clearCart()
    
    // Record coupon usage if applied
    if (appliedCoupon) {
      await supabase
        .from('coupon_usage')
        .insert({
          coupon_id: appliedCoupon.id,
          user_id: user.id,
          order_amount: totalAmount,
          discount_amount: calculateDiscount()
        })

      // Increment coupon usage count
      await supabase
        .from('coupons')
        .update({
          current_uses: appliedCoupon.current_uses + 1
        })
        .eq('id', appliedCoupon.id)
    }
    
    alert('Development Mode: Payment simulated successfully!')
    
    // Determine redirect based on cart contents
    const hasCourses = cart.some(item => item.type === 'course')
    const hasEbooks = cart.some(item => item.type === 'ebook' || !item.type)
    
    // If cart has courses, redirect to my-courses, otherwise to my-books
    if (hasCourses && !hasEbooks) {
      navigate('/my-courses?payment=success')
    } else if (hasEbooks && !hasCourses) {
      navigate('/my-books?payment=success')
    } else {
      // Mixed cart - redirect to courses if any courses present
      navigate(hasCourses ? '/my-courses?payment=success' : '/my-books?payment=success')
    }
  }

  const handleRazorpayPayment = async () => {
    if (!user) {
      setError('Please login to continue')
      return
    }

    if (cart.length === 0) {
      setError('Your cart is empty')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Load Razorpay script
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded) {
        throw new Error('Failed to load Razorpay SDK')
      }

      const totalAmount = getCartTotal()
      
      // Check for ALL existing purchases (any status) to avoid duplicates
      const { data: existingPurchases, error: checkError } = await supabase
        .from('purchases')
        .select('ebook_id, payment_status, id')
        .eq('user_id', user.id)
        .in('ebook_id', cart.map(item => item.id))

      if (checkError) throw checkError

      console.log('Existing purchases:', existingPurchases)

      // Separate completed vs pending/failed purchases
      const completedIds = existingPurchases
        ?.filter(p => p.payment_status === 'completed')
        .map(p => p.ebook_id) || []

      const pendingOrFailedRecords = existingPurchases
        ?.filter(p => p.payment_status !== 'completed') || []

      // Filter out already completed purchases
      const itemsToPurchase = cart.filter(item => !completedIds.includes(item.id))

      if (itemsToPurchase.length === 0) {
        setError('You have already purchased all items in your cart')
        setLoading(false)
        return
      }

      if (completedIds.length > 0) {
        const alreadyPurchasedTitles = cart
          .filter(item => completedIds.includes(item.id))
          .map(item => item.title)
          .join(', ')
        
        alert(
          `You have already purchased: ${alreadyPurchasedTitles}\n\n` +
          `These items will be removed from your cart.`
        )
      }
      
      // For items to purchase, reuse pending/failed records or create new ones
      const purchases = []
      
      for (const item of itemsToPurchase) {
        try {
          // Check if there's already a pending/failed record for this item
          const existingRecord = pendingOrFailedRecords.find(p => p.ebook_id === item.id)

          if (existingRecord) {
            console.log(`Reusing existing purchase record ${existingRecord.id} for ebook ${item.id}`)
            
            // Update the existing record to pending status
            const { data: updated, error: updateError } = await supabase
              .from('purchases')
              .update({
                payment_status: 'pending',
                amount: item.sale_price || item.price || 0
              })
              .eq('id', existingRecord.id)
              .select()
              .single()

            if (updateError) {
              console.error('Error updating purchase:', updateError)
              throw updateError
            }
            purchases.push(updated)
            continue
          }

          // No existing record, create new one
          console.log(`Creating new purchase record for ebook ${item.id}`)
          const { data, error } = await supabase
            .from('purchases')
            .insert({
              user_id: user.id,
              ebook_id: item.id,
              amount: item.sale_price || item.price || 0,
              currency: 'INR',
              payment_status: 'pending'
            })
            .select()
            .single()

          if (error) {
            // If duplicate key error, fetch and update the existing record
            if (error.code === '23505') {
              console.log(`Duplicate detected for ebook ${item.id}, fetching existing record...`)
              const { data: existing, error: fetchError } = await supabase
                .from('purchases')
                .select('*')
                .eq('user_id', user.id)
                .eq('ebook_id', item.id)
                .single()

              if (fetchError) {
                console.error('Error fetching existing purchase:', fetchError)
                throw new Error(`Unable to process purchase for ${item.title}. Please try again.`)
              }
              
              // Update the existing record to pending
              const { data: updated, error: updateError } = await supabase
                .from('purchases')
                .update({
                  payment_status: 'pending',
                  amount: item.sale_price || item.price || 0
                })
                .eq('id', existing.id)
                .select()
                .single()

              if (updateError) {
                console.error('Error updating existing purchase:', updateError)
                throw new Error(`Unable to process purchase for ${item.title}. Please try again.`)
              }
              purchases.push(updated)
              continue
            }
            
            console.error('Error creating purchase:', error)
            throw new Error(`Unable to create purchase record for ${item.title}. Please try again.`)
          }
          
          purchases.push(data)
        } catch (itemError) {
          console.error(`Error processing item ${item.id}:`, itemError)
          throw itemError
        }
      }
      
      console.log('All purchase records ready:', purchases)

      // Configure Razorpay options
      const finalAmount = getFinalTotal()

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: finalAmount * 100, // Amount in paise
        currency: 'INR',
        name: 'FSO Insider',
        description: `Purchase of ${itemsToPurchase.length} ebook(s)`,
        image: '/logo.png', // Add your logo here
        handler: async function (response) {
          try {
            // Update all purchase records with payment details
            const updatePromises = purchases.map(purchase => 
              supabase
                .from('purchases')
                .update({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id || '',
                  razorpay_signature: response.razorpay_signature || '',
                  payment_status: 'completed'
                })
                .eq('id', purchase.id)
            )

            await Promise.all(updatePromises)

            // Record coupon usage if applied
            if (appliedCoupon) {
              await supabase
                .from('coupon_usage')
                .insert({
                  coupon_id: appliedCoupon.id,
                  user_id: user.id,
                  order_amount: totalAmount,
                  discount_amount: calculateDiscount()
                })

              // Increment coupon usage count
              await supabase
                .from('coupons')
                .update({
                  current_uses: appliedCoupon.current_uses + 1
                })
                .eq('id', appliedCoupon.id)
            }

            // Clear cart
            clearCart()

            // Determine redirect based on cart contents
            const hasCourses = cart.some(item => item.type === 'course')
            const hasEbooks = cart.some(item => item.type === 'ebook' || !item.type)
            
            // If cart has courses, redirect to my-courses, otherwise to my-books
            if (hasCourses && !hasEbooks) {
              navigate('/my-courses?payment=success')
            } else if (hasEbooks && !hasCourses) {
              navigate('/my-books?payment=success')
            } else {
              // Mixed cart - redirect to courses if any courses present
              navigate(hasCourses ? '/my-courses?payment=success' : '/my-books?payment=success')
            }
          } catch (error) {
            console.error('Error updating purchase:', error)
            setError('Payment successful but failed to update records. Please contact support.')
          }
        },
        prefill: {
          email: user.email,
          contact: user.phone || ''
        },
        theme: {
          color: '#9333EA' // Purple color matching your theme
        },
        modal: {
          ondismiss: function() {
            setLoading(false)
          }
        }
      }

      const razorpay = new window.Razorpay(options)
      
      razorpay.on('payment.failed', async function (response) {
        // Update purchase records as failed
        const updatePromises = purchases.map(purchase => 
          supabase
            .from('purchases')
            .update({
              payment_status: 'failed',
              razorpay_payment_id: response.error.metadata.payment_id
            })
            .eq('id', purchase.id)
        )

        await Promise.all(updatePromises)
        
        setError('Payment failed. Please try again.')
        setLoading(false)
      })

      razorpay.open()
    } catch (error) {
      console.error('Razorpay payment error:', error)
      throw error
    }
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
          <p className="text-gray-600 mb-6">Add items to your cart before checkout</p>
          <Link
            to="/ebooks"
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Browse Ebooks
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-8 md:py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-3 md:mb-4">
              Checkout
            </h1>
            <p className="text-sm md:text-base text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <Link to="/cart" className="hover:text-purple-600">CART</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">CHECKOUT</span>
            </p>
          </div>
        </div>
      </section>

      {/* Checkout Content */}
      <section className="container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-4 md:p-8">
            <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-6">Order Summary</h2>

            {/* Cart Items */}
            <div className="space-y-3 md:space-y-4 mb-4 md:mb-6">
              {cart.map((item) => (
                <div key={item.id} className="flex flex-col sm:flex-row gap-3 md:gap-4 p-3 md:p-4 border rounded-lg">
                  <div className="w-full sm:w-16 md:w-20 h-48 sm:h-24 md:h-28 rounded overflow-hidden flex-shrink-0 bg-gradient-to-br from-purple-100 to-blue-100">
                    {(item.cover_image_url || item.featured_image_url || item.thumbnail_url || item.image_url) ? (
                      <img
                        src={item.cover_image_url || item.featured_image_url || item.thumbnail_url || item.image_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.onerror = null
                          e.target.style.display = 'none'
                          const parent = e.target.parentElement
                          parent.classList.add('bg-gradient-to-br', 'from-purple-500', 'to-blue-600', 'flex', 'items-center', 'justify-center')
                          parent.innerHTML = `<svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${item.type === 'ebook' ? 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' : item.type === 'bundle' ? 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' : 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'}"></path></svg>`
                        }}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
                        {item.type === 'ebook' ? (
                          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                          </svg>
                        ) : item.type === 'bundle' ? (
                          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                          </svg>
                        ) : (
                          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 mb-2 text-sm md:text-base">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      {item.original_price && item.sale_price && item.original_price > item.sale_price ? (
                        <>
                          <span className="text-xs md:text-sm text-gray-400 line-through">
                            ₹{item.original_price.toLocaleString()}
                          </span>
                          <span className="text-base md:text-lg font-bold text-purple-600">
                            ₹{item.sale_price.toLocaleString()}
                          </span>
                        </>
                      ) : (
                        <span className="text-base md:text-lg font-bold text-purple-600">
                          ₹{(item.price || 0).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="border-t pt-4 md:pt-6 mb-4 md:mb-6">
              <div className="flex justify-between items-center mb-2 text-sm md:text-base">
                <span className="text-gray-600">Subtotal</span>
                <span className="text-gray-900">₹{getCartTotal().toLocaleString()}</span>
              </div>
              
              {/* Coupon Section */}
              {!appliedCoupon && !showCouponField && (
                <div className="mb-4">
                  <button
                    onClick={() => setShowCouponField(true)}
                    className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center gap-1"
                  >
                    <Tag className="w-4 h-4" />
                    Have a coupon code?
                  </button>
                </div>
              )}

              {showCouponField && !appliedCoupon && (
                <div className="mb-4 p-3 md:p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-start gap-2 mb-2">
                    <label className="block text-xs md:text-sm font-medium text-gray-700 flex-1">
                      Enter coupon code
                    </label>
                    <button
                      onClick={() => setShowCouponField(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Enter code"
                      className="flex-1 px-3 md:px-4 py-2 text-sm md:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button
                      onClick={validateCoupon}
                      disabled={applyingCoupon || !couponCode.trim()}
                      className="px-4 md:px-6 py-2 text-sm md:text-base bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      {applyingCoupon ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Applying...
                        </>
                      ) : (
                        'Apply'
                      )}
                    </button>
                  </div>
                  {couponError && (
                    <p className="mt-2 text-sm text-red-600">{couponError}</p>
                  )}
                </div>
              )}

              {appliedCoupon && (
                <div className="mb-4">
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <Tag className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-semibold text-green-900">{appliedCoupon.code}</p>
                        <p className="text-sm text-green-700">{appliedCoupon.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={removeCoupon}
                      className="text-green-600 hover:text-green-700"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {appliedCoupon && (
                <div className="flex justify-between items-center mb-2 text-green-600">
                  <span>Discount ({appliedCoupon.discount_type === 'percentage' ? `${appliedCoupon.discount_value}%` : `₹${appliedCoupon.discount_value}`})</span>
                  <span>-₹{calculateDiscount().toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between items-center mb-2 text-sm md:text-base">
                <span className="text-gray-600">Tax</span>
                <span className="text-gray-900">₹0</span>
              </div>
              <div className="flex justify-between items-center text-base md:text-xl font-bold">
                <span>Total</span>
                <span className="text-purple-600">₹{getFinalTotal().toLocaleString()}</span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            {/* Payment Button */}
            <button
              onClick={handlePayment}
              disabled={loading}
              className="w-full px-4 md:px-6 py-3 md:py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm md:text-base font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  Pay ₹{getFinalTotal().toLocaleString()} with Razorpay
                </>
              )}
            </button>

            {appliedCoupon && (
              <p className="mt-3 text-center text-sm text-green-600">
                You're saving ₹{calculateDiscount().toLocaleString()} with coupon {appliedCoupon.code}!
              </p>
            )}

            <div className="mt-4 text-center">
              <Link
                to="/cart"
                className="text-purple-600 hover:text-purple-700 font-medium inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Cart
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Checkout
