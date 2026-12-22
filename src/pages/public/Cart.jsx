import { Link } from 'react-router-dom'
import { Trash2, ShoppingBag, ArrowLeft, Plus, Minus } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useNavigate } from 'react-router-dom'
import EbookCourseTag from '../../components/public/EbookCourseTag'

const Cart = () => {
  const navigate = useNavigate()
  const { cart, removeFromCart, updateQuantity, getCartTotal, clearCart } = useCart()

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
          <p className="text-gray-600 mb-6">Start shopping to add items to your cart</p>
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
              Shopping Cart
            </h1>
            <p className="text-sm md:text-base text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">CART</span>
            </p>
          </div>
        </div>
      </section>

      {/* Cart Content */}
      <section className="container mx-auto px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900">
                  Cart Items ({cart.length})
                </h2>
                <button
                  onClick={() => {
                    if (confirm('Clear all items from cart?')) {
                      clearCart()
                    }
                  }}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Clear Cart
                </button>
              </div>

              <div className="space-y-4">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row gap-4 p-3 md:p-4 border rounded-lg hover:shadow-md transition"
                  >
                    {/* Image */}
                    <div className="w-full sm:w-20 md:w-24 h-48 sm:h-28 md:h-32 rounded overflow-hidden flex-shrink-0 bg-gradient-to-br from-purple-100 to-blue-100">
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
                            parent.innerHTML = `<svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${item.type === 'ebook' ? 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' : item.type === 'bundle' ? 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' : 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'}"></path></svg>`
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center">
                          {item.type === 'ebook' ? (
                            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                          ) : item.type === 'bundle' ? (
                            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                          ) : (
                            <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Details - Full width on mobile */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 mb-2 text-sm md:text-base">
                        {item.title}
                      </h3>
                      {item.type === 'ebook' && <EbookCourseTag courseNames={item.courseNames} className="mb-2" />}

                      <div className="flex items-center gap-2 mb-3">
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

                      <div className="flex items-center justify-between sm:justify-start gap-4">
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-1 md:gap-2 border rounded-lg">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-1.5 md:p-2 hover:bg-gray-100 rounded-l-lg transition"
                          >
                            <Minus className="w-3 h-3 md:w-4 md:h-4" />
                          </button>
                          <span className="px-2 md:px-4 font-medium text-sm md:text-base">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-1.5 md:p-2 hover:bg-gray-100 rounded-r-lg transition"
                          >
                            <Plus className="w-3 h-3 md:w-4 md:h-4" />
                          </button>
                        </div>

                        {/* Remove Button */}
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-1.5 md:p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Remove from cart"
                        >
                          <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                        </button>
                        
                        {/* Mobile Subtotal - Inline */}
                        <div className="sm:hidden ml-auto">
                          <p className="text-sm font-bold text-gray-900">
                            ₹{((item.sale_price || item.price || 0) * item.quantity).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Subtotal */}
                    <div className="hidden sm:block text-right">
                      <p className="text-xs md:text-sm text-gray-600 mb-1">Subtotal</p>
                      <p className="text-base md:text-lg font-bold text-gray-900">
                        ₹{((item.sale_price || item.price || 0) * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary - Full width on mobile */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6 lg:sticky lg:top-4">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4 md:mb-6">Order Summary</h2>

              <div className="space-y-2 md:space-y-3 mb-4 md:mb-6">
                <div className="flex justify-between text-sm md:text-base text-gray-600">
                  <span>Subtotal</span>
                  <span>₹{getCartTotal().toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm md:text-base text-gray-600">
                  <span>Tax</span>
                  <span>₹0</span>
                </div>
                <div className="flex justify-between text-sm md:text-base text-gray-600">
                  <span>Shipping</span>
                  <span>Free</span>
                </div>
                <div className="border-t pt-3 flex justify-between text-base md:text-lg font-bold text-gray-900">
                  <span>Total</span>
                  <span>₹{getCartTotal().toLocaleString()}</span>
                </div>
              </div>

              <button className="w-full px-4 md:px-6 py-2.5 md:py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm md:text-base font-semibold rounded-lg hover:opacity-90 transition mb-3"
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
              </button>

              <Link
                to="/ebooks"
                className="block text-center text-purple-600 hover:text-purple-700 font-medium"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Cart
