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
                className="p-2 hover:opacity-80 transition"
                title="WhatsApp"
              >
                <svg className="w-7 h-7" viewBox="0 0 24 24" fill="#25D366">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </a>
              <a 
                href="https://t.me/YOUR_TELEGRAM" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 hover:opacity-80 transition"
                title="Telegram"
              >
                <svg className="w-7 h-7" viewBox="0 0 24 24" fill="#0088cc">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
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
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    WhatsApp
                  </a>
                  <a 
                    href="https://t.me/YOUR_TELEGRAM" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm flex items-center justify-center gap-2 transition"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                    </svg>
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
