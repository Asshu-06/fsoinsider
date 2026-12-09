import { useState, useEffect } from 'react'
import { Search, MessageCircle, Send, ShoppingCart, BookOpen, User, LogOut, Menu, X, ChevronDown } from 'lucide-react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

const Header = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState(null)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [cartItemCount, setCartItemCount] = useState(0)
  const [showStudyMaterial, setShowStudyMaterial] = useState(false)
  const [showExaminations, setShowExaminations] = useState(false)

  const isActive = (path) => location.pathname === path

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const updateCartCount = () => {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]')
      setCartItemCount(cart.length)
    }

    updateCartCount()
    window.addEventListener('storage', updateCartCount)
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

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Study Material', hasDropdown: true, dropdownKey: 'studyMaterial' },
    { name: 'Examinations', hasDropdown: true, dropdownKey: 'examinations' },
    { name: 'Vacancy Updates', path: '/vacancy-alerts' },
    { name: 'FSSAI Updates', path: '/fssai-updates' },
    { name: 'Blogs', path: '/blogs' },
    { name: 'About', path: '/about' },
  ]

  const studyMaterialLinks = [
    { name: 'Ebooks', path: '/ebooks' },
    { name: 'Courses', path: '/courses' },
    { name: 'Video Previews', path: '/video-previews' },
    { name: 'Free Resources', path: '/free-resources' },
  ]

  const examinationsLinks = [
    { name: 'Free Mock Tests', path: '/examinations' },
    { name: 'Examination Bundles', path: '/examination-bundles' },
    { name: 'My Papers', path: '/my-examination-papers' },
  ]

  return (
    <header className="bg-navy text-white sticky top-0 z-50 shadow-md">
      <div className="container mx-auto px-4">
        {/* Main Header */}
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-2xl">🧪</span>
            <span className="text-xl font-heading font-bold hidden sm:inline">FSO INSIDER</span>
            <span className="text-lg font-heading font-bold sm:hidden">FSO</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 flex-1 mx-8">
            {navItems.map((item) => (
              <div key={item.name} className="relative">
                {item.hasDropdown ? (
                  <div
                    className="relative"
                    onMouseEnter={() => {
                      if (item.dropdownKey === 'studyMaterial') setShowStudyMaterial(true)
                      if (item.dropdownKey === 'examinations') setShowExaminations(true)
                    }}
                    onMouseLeave={() => {
                      if (item.dropdownKey === 'studyMaterial') setShowStudyMaterial(false)
                      if (item.dropdownKey === 'examinations') setShowExaminations(false)
                    }}
                  >
                    <button className="px-3 py-4 text-sm font-body hover:text-golden transition flex items-center gap-1">
                      {item.name}
                      <ChevronDown className="w-3 h-3" />
                    </button>
                    
                    {item.dropdownKey === 'studyMaterial' && showStudyMaterial && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50 border-t-2 border-golden">
                        {studyMaterialLinks.map(link => (
                          <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 hover:text-teal transition">
                            {link.name}
                          </Link>
                        ))}
                      </div>
                    )}

                    {item.dropdownKey === 'examinations' && showExaminations && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50 border-t-2 border-golden">
                        {examinationsLinks.map(link => (
                          <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 hover:text-teal transition">
                            {link.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    to={item.path}
                    className={`block px-3 py-4 text-sm font-body hover:text-golden transition relative ${
                      isActive(item.path) ? 'text-golden after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-golden' : ''
                    }`}
                  >
                    {item.name}
                  </Link>
                )}
              </div>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Desktop Quick Links */}
            <div className="hidden lg:flex items-center gap-2 mr-2">
              <a 
                href="https://wa.me/YOUR_WHATSAPP_NUMBER" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 hover:text-green-400 transition"
                title="WhatsApp"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
              <a 
                href="https://t.me/YOUR_TELEGRAM" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 hover:text-blue-400 transition"
                title="Telegram"
              >
                <Send className="w-5 h-5" />
              </a>
              <Link 
                to="/book-session" 
                className="px-3 py-1.5 bg-golden text-navy text-sm font-semibold rounded-lg hover:bg-golden-light transition whitespace-nowrap"
              >
                Book 1:1 Session
              </Link>
            </div>

            {/* Search Icon - Mobile */}
            <button className="lg:hidden p-2 hover:text-golden transition">
              <Search className="w-5 h-5" />
            </button>

            {/* Cart */}
            {user && (
              <Link to="/cart" className="relative p-2 hover:text-golden transition">
                <ShoppingCart className="w-5 h-5" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-golden text-navy text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Menu */}
            {user ? (
              <div className="relative">
                <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="p-2 hover:text-golden transition">
                  <User className="w-5 h-5" />
                </button>
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white text-navy rounded-lg shadow-xl py-2 z-50">
                    <Link to="/my-books" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                      <BookOpen className="w-4 h-4" />
                      My Books
                    </Link>
                    <Link to="/my-examination-papers" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                      <BookOpen className="w-4 h-4" />
                      My Papers
                    </Link>
                    <button onClick={handleLogout} className="flex items-center gap-2 w-full px-4 py-2 text-red-600 hover:bg-red-50 text-sm">
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => navigate('/login')} className="px-4 py-2 bg-golden text-navy text-sm font-semibold rounded-lg hover:bg-golden-light transition">
                Log In
              </button>
            )}

            {/* Mobile Menu Button */}
            <button onClick={() => setShowMobileMenu(!showMobileMenu)} className="lg:hidden p-2 hover:text-golden transition">
              {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Desktop Search Bar */}
        <div className="hidden lg:block pb-3">
          <div className="relative max-w-2xl">
            <input
              type="text"
              placeholder="Search blogs, courses, updates..."
              className="w-full px-4 py-2 pr-10 rounded-lg bg-navy-deep border border-navy-deep focus:border-golden focus:outline-none text-white placeholder-gray-400 text-sm"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          </div>
        </div>

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="lg:hidden border-t border-navy-deep pb-4">
            <div className="pt-4 space-y-1">
              {navItems.map((item) => (
                <div key={item.name}>
                  {item.hasDropdown ? (
                    <div>
                      <button
                        onClick={() => {
                          if (item.dropdownKey === 'studyMaterial') setShowStudyMaterial(!showStudyMaterial)
                          if (item.dropdownKey === 'examinations') setShowExaminations(!showExaminations)
                        }}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-navy-deep transition text-sm"
                      >
                        {item.name}
                        <ChevronDown className={`w-4 h-4 transition-transform ${
                          (item.dropdownKey === 'studyMaterial' && showStudyMaterial) ||
                          (item.dropdownKey === 'examinations' && showExaminations) ? 'rotate-180' : ''
                        }`} />
                      </button>
                      {item.dropdownKey === 'studyMaterial' && showStudyMaterial && (
                        <div className="bg-navy-deep pl-8">
                          {studyMaterialLinks.map(link => (
                            <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 hover:text-golden transition text-sm">
                              {link.name}
                            </Link>
                          ))}
                        </div>
                      )}
                      {item.dropdownKey === 'examinations' && showExaminations && (
                        <div className="bg-navy-deep pl-8">
                          {examinationsLinks.map(link => (
                            <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 hover:text-golden transition text-sm">
                              {link.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      to={item.path}
                      onClick={() => setShowMobileMenu(false)}
                      className={`block px-4 py-3 hover:bg-navy-deep transition text-sm ${
                        isActive(item.path) ? 'text-golden border-l-4 border-golden bg-navy-deep' : ''
                      }`}
                    >
                      {item.name}
                    </Link>
                  )}
                </div>
              ))}
              <div className="px-4 py-3 space-y-2">
                <Link to="/book-session" onClick={() => setShowMobileMenu(false)} className="block w-full text-center px-4 py-2 bg-golden text-navy text-sm font-semibold rounded-lg hover:bg-golden-light transition">
                  Book 1:1 Session
                </Link>
                <div className="flex gap-2">
                  <a 
                    href="https://wa.me/YOUR_WHATSAPP_NUMBER" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex-1 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                  <a 
                    href="https://t.me/YOUR_TELEGRAM" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Send className="w-4 h-4" />
                    Telegram
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
