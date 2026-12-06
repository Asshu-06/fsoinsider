import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, ArrowLeft, CreditCard, Loader2 } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { supabase } from '../../lib/supabase'

const Checkout = () => {
  const navigate = useNavigate()
  const { cart, getCartTotal, clearCart } = useCart()
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')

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
      const purchasePromises = itemsToPurchase.map(async (item) => {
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

          if (updateError) throw updateError
          return updated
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
          // If duplicate key error, fetch the existing record and return it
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
              throw fetchError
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

            if (updateError) throw updateError
            return updated
          }
          
          console.error('Error creating purchase:', error)
          throw error
        }
        return data
      })

      const purchases = await Promise.all(purchasePromises)
      console.log('Purchase records ready:', purchases)

      // Configure Razorpay options
      const finalAmount = itemsToPurchase.reduce((sum, item) => 
        sum + (item.sale_price || item.price || 0), 0
      )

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

            // Clear cart
            clearCart()

            // Redirect to My Books
            navigate('/my-books?payment=success')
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
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Checkout
            </h1>
            <p className="text-gray-600">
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
      <section className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Order Summary</h2>

            {/* Cart Items */}
            <div className="space-y-4 mb-6">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 p-4 border rounded-lg">
                  <img
                    src={item.featured_image_url || '/placeholder.jpg'}
                    alt={item.title}
                    className="w-20 h-28 object-cover rounded"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-2">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      {item.original_price && item.sale_price && item.original_price > item.sale_price ? (
                        <>
                          <span className="text-sm text-gray-400 line-through">
                            ₹{item.original_price.toLocaleString()}
                          </span>
                          <span className="text-lg font-bold text-purple-600">
                            ₹{item.sale_price.toLocaleString()}
                          </span>
                        </>
                      ) : (
                        <span className="text-lg font-bold text-purple-600">
                          ₹{(item.price || 0).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="border-t pt-6 mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Subtotal</span>
                <span className="text-gray-900">₹{getCartTotal().toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Tax</span>
                <span className="text-gray-900">₹0</span>
              </div>
              <div className="flex justify-between items-center text-xl font-bold">
                <span>Total</span>
                <span className="text-purple-600">₹{getCartTotal().toLocaleString()}</span>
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
              className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  Pay ₹{getCartTotal().toLocaleString()} with Razorpay
                </>
              )}
            </button>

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
