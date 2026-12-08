import { useState, useEffect } from 'react'
import { Search, MessageCircle, Send, ShoppingCart, BookOpen, User, LogOut, Menu, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

const Header = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [cartItemCount, setCartItemCount] = useState(0)

  useEffect(() => {
    // Check current user session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    // Get cart item count from localStorage
    const updateCartCount = () => {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]')
      setCartItemCount(cart.length)
    }

    updateCartCount()

    // Listen for storage changes (cart updates)
    window.addEventListener('storage', updateCartCount)
    // Also listen for custom cart update event
    window.addEventListener('cartUpdated', updateCartCount)

    return () => {
      window.removeEventListener('storage', updateCartCount)
      window.removeEventListener('cartUpdated', updateCartCount)
    }
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setShowProfileMenu(false)
    navigate('/')
  }

  return (
    <header className="bg-gradient-to-r from-blue-50 via-green-50 to-blue-50 py-2 sm:py-4">
      <div className="container mx-auto px-2 sm:px-4">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile Menu Button */}
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="lg:hidden p-2 text-navy hover:bg-blue-100 rounded-lg"
          >
            {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Logo */}
          <Link to="/" className="flex-shrink-0">
            <div className="text-xl sm:text-2xl font-bold text-navy">FSO INSIDER</div>
          </Link>

          {/* Search Bar - Hidden on mobile, shown on tablet+ */}
          <div className="hidden md:flex flex-1 max-w-2xl">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search blogs, courses, updates..."
                className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1 sm:gap-2 md:gap-3 flex-shrink-0">
            {/* WhatsApp Button - Icon only on mobile */}
            <button className="flex items-center gap-2 px-2 sm:px-3 md:px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition">
              <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden lg:inline">WhatsApp</span>
            </button>

            {/* Telegram Button - Icon only on mobile */}
            <button className="flex items-center gap-2 px-2 sm:px-3 md:px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition">
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden lg:inline">Telegram</span>
            </button>

            {user ? (
              <>
                {/* Cart Icon */}
                <Link
                  to="/cart"
                  className="relative p-2 text-gray-700 hover:text-blue-600 transition"
                  title="Cart"
                >
                  <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-bold">
                      {cartItemCount}
                    </span>
                  )}
                </Link>

                {/* My Books Icon - Hidden on small mobile */}
                <Link
                  to="/my-books"
                  className="hidden sm:block p-2 text-gray-700 hover:text-blue-600 transition"
                  title="My Books"
                >
                  <BookOpen className="w-6 h-6" />
                </Link>

                {/* User Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-2 p-2 text-gray-700 hover:text-blue-600 transition"
                    title="Profile"
                  >
                    <User className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-200">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {user.email}
                        </p>
                      </div>
                      <Link
                        to="/my-books"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100"
                      >
                        <BookOpen className="w-4 h-4" />
                        My Books
                      </Link>
                      <Link
                        to="/my-examination-papers"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100"
                      >
                        <BookOpen className="w-4 h-4" />
                        My Papers
                      </Link>
                      <Link
                        to="/cart"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Cart
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full px-4 py-2 text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Register Button - Hidden on small mobile */}
                <button
                  onClick={() => navigate('/register')}
                  className="hidden sm:block px-3 md:px-6 py-2 bg-gradient-to-r from-yellow-400 via-pink-400 to-blue-400 text-white font-medium rounded-lg hover:opacity-90 transition text-sm md:text-base"
                >
                  Register
                </button>

                {/* Login Button */}
                <button
                  onClick={() => navigate('/login')}
                  className="px-3 md:px-6 py-2 bg-navy text-white font-medium rounded-lg hover:bg-navy-dark transition text-sm md:text-base"
                >
                  Log In
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden mt-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Search..."
              className="w-full px-4 py-2 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {showMobileMenu && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setShowMobileMenu(false)}
        />
      )}
    </header>
  )
}

export default Header
