import { useState, useEffect } from 'react'
import { Search, ShoppingCart, BookOpen, User, LogOut, Menu, X, ChevronDown, GraduationCap, FileText, Sparkles, ShieldCheck } from 'lucide-react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSettings } from '../../context/SettingsContext'
import { useCart } from '../../context/CartContext'
import EbookCourseTag from './EbookCourseTag'
import { enrichEbooksWithCourses } from '../../utils/ebookCourses'

const Header = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { settings } = useSettings()
  const { getCartCount } = useCart()
  const [user, setUser] = useState(null)
  const [adminUserId, setAdminUserId] = useState(null)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [showStudyMaterial, setShowStudyMaterial] = useState(false)
  const [showMockTests, setShowMockTests] = useState(false)
  const [showUpdates, setShowUpdates] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [searchResults, setSearchResults] = useState({ ebooks: [], courses: [], blogs: [] })
  const [showMobileSearch, setShowMobileSearch] = useState(false)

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
    let active = true
    if (!user) return () => { active = false }

    const checkAdminRole = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()

      if (!active) return
      setAdminUserId(!error && data?.role === 'admin' ? user.id : null)
    }

    checkAdminRole()
    return () => { active = false }
  }, [user])

  const isAdmin = Boolean(user && adminUserId === user.id)

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showSearchResults && !event.target.closest('.search-container')) {
        setShowSearchResults(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showSearchResults])

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfileMenu && !event.target.closest('.profile-menu-container')) {
        setShowProfileMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showProfileMenu])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setShowProfileMenu(false)
    navigate('/')
  }

  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) {
      setShowSearchResults(false)
      return
    }

    try {
      const query = searchQuery.trim()

      const [ebooksRes, coursesRes, blogsRes] = await Promise.all([
        supabase.from('ebooks').select('id, title, description').eq('published', true).ilike('title', `%${query}%`).limit(3),
        supabase.from('courses').select('id, title, description').eq('published', true).ilike('title', `%${query}%`).limit(3),
        supabase.from('blogs').select('id, title, content').eq('published', true).ilike('title', `%${query}%`).limit(3)
      ])

      setSearchResults({
        ebooks: await enrichEbooksWithCourses(ebooksRes.data || []),
        courses: coursesRes.data || [],
        blogs: blogsRes.data || []
      })
      setShowSearchResults(true)
    } catch (error) {
      console.error('Search error:', error)
      setSearchResults({ ebooks: [], courses: [], blogs: [] })
      setShowSearchResults(true)
    }
  }

  // Auto-search with debouncing
  useEffect(() => {
    if (!searchQuery.trim()) {
      const timer = setTimeout(() => setShowSearchResults(false), 0)
      return () => clearTimeout(timer)
    }

    const timer = setTimeout(async () => {
      try {
        const query = searchQuery.trim()

        const [ebooksRes, coursesRes, blogsRes] = await Promise.all([
          supabase.from('ebooks').select('id, title, description').eq('published', true).ilike('title', `%${query}%`).limit(3),
          supabase.from('courses').select('id, title, description').eq('published', true).ilike('title', `%${query}%`).limit(3),
          supabase.from('blogs').select('id, title, content').eq('published', true).ilike('title', `%${query}%`).limit(3)
        ])

        setSearchResults({
          ebooks: await enrichEbooksWithCourses(ebooksRes.data || []),
          courses: coursesRes.data || [],
          blogs: blogsRes.data || []
        })
        setShowSearchResults(true)
      } catch (error) {
        console.error('Search error:', error)
        setSearchResults({ ebooks: [], courses: [], blogs: [] })
        setShowSearchResults(true)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleSearchResultClick = (type, id) => {
    setShowSearchResults(false)
    setSearchQuery('')
    navigate(`/${type}/${id}`)
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const studyMaterialLinks = [
    { name: 'E-books', path: '/ebooks' },
    { name: 'Courses', path: '/courses' },
    { name: 'Free Resources', path: '/free-resources' },
  ]

  const mockTestsLinks = [
    { name: 'Free Mocks', path: '/examinations' },
    { name: 'Test Series', path: '/examination-bundles' },
  ]

  const updatesLinks = [
    { name: 'Vacancy Alerts', path: '/vacancy-alerts' },
    { name: 'FSSAI Updates', path: '/fssai-updates' },
  ]

  return (
    <>
      {/* TOP STRIP: Logo, Search, Social, Auth - Static, Scrolls Naturally */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 text-navy border-b border-gray-200">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between py-3">
            {/* Left: Logo + Search */}
            <div className="flex items-center gap-4 min-w-0 flex-1 md:flex-none">
              {/* Logo */}
              <Link to="/" className="flex items-center gap-2 flex-shrink-0 max-w-[min(36vw,9rem)] sm:max-w-none">
                {settings.logo_url ? (
                  <img
                    src={settings.logo_url}
                    alt="Fsoindia"
                    className="h-14 w-auto max-w-full object-contain"
                  />
                ) : (
                  <>
                    <span className="text-3xl">🧪</span>
                    <span className="text-2xl font-heading font-bold text-navy hidden sm:inline">Fsoindia</span>
                  </>
                )}
              </Link>

              {/* Global Search Bar - Desktop */}
              <div className="hidden md:block relative search-container">
                <input
                  type="text"
                  placeholder="Search courses, e-books, updates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="w-96 lg:w-[600px] xl:w-[700px] px-5 py-3 pr-12 rounded-xl bg-[#F1F5F9] border border-gray-300 focus:border-[#F5C542] focus:outline-none text-navy placeholder-gray-500 text-base font-medium shadow-sm"
                />
                <button onClick={handleSearch} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-navy transition">
                  <Search className="w-5 h-5" />
                </button>

                {/* Search Results Dropdown */}
                {showSearchResults && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 max-h-96 overflow-y-auto z-[100]">
                    <div className="p-3">
                      {searchResults.ebooks.length > 0 && (
                        <div className="mb-3">
                          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">E-books</h3>
                          {searchResults.ebooks.map((ebook) => (
                            <button
                              key={ebook.id}
                              onClick={() => handleSearchResultClick('ebooks', ebook.id)}
                              className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                            >
                              <div className="text-sm font-medium text-navy">{ebook.title}</div>
                              <EbookCourseTag courseNames={ebook.courseNames} className="mt-1" />
                              <div className="text-xs text-gray-500 line-clamp-1">{ebook.description}</div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.courses.length > 0 && (
                        <div className="mb-3">
                          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Courses</h3>
                          {searchResults.courses.map((course) => (
                            <button
                              key={course.id}
                              onClick={() => handleSearchResultClick('courses', course.id)}
                              className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                            >
                              <div className="text-sm font-medium text-navy">{course.title}</div>
                              <div className="text-xs text-gray-500 line-clamp-1">{course.description}</div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.blogs.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Blogs</h3>
                          {searchResults.blogs.map((blog) => (
                            <button
                              key={blog.id}
                              onClick={() => handleSearchResultClick('blogs', blog.id)}
                              className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                            >
                              <div className="text-sm font-medium text-navy">{blog.title}</div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.ebooks.length === 0 && searchResults.courses.length === 0 && searchResults.blogs.length === 0 && (
                        <div className="p-4 text-center text-gray-500 text-sm">
                          No results found for "{searchQuery}"
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Social + Auth */}
            <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">

              {/* Mobile Search Icon */}
              <button 
                onClick={() => setShowMobileSearch(true)}
                className="md:hidden p-2 text-navy hover:text-navy/70 transition"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* WhatsApp Icon */}
              <a 
                href={settings.whatsapp_link || 'https://wa.me/'}
                target="_blank" 
                rel="noopener noreferrer"
                className="hidden md:block p-2 hover:opacity-80 transition"
                title="WhatsApp"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#25D366">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </a>

              {/* Telegram Icon */}
              <a 
                href={settings.telegram_link || 'https://t.me/'}
                target="_blank" 
                rel="noopener noreferrer"
                className="hidden md:block p-2 hover:opacity-80 transition"
                title="Telegram"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#0088cc">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
              </a>

              {/* Cart */}
              {user && (
                <Link to="/cart" className="relative p-2 text-navy hover:text-navy/70 transition">
                  <ShoppingCart className="w-5 h-5" />
                  {getCartCount() > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {getCartCount()}
                    </span>
                  )}
                </Link>
              )}

              {/* User Menu / Login */}
              {user ? (
                <div className="relative z-[60] profile-menu-container">
                  <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="p-2 text-navy hover:text-navy/70 transition">
                    <User className="w-5 h-5" />
                  </button>
                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white text-navy rounded-lg shadow-xl py-2 z-[60] border border-gray-200">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold truncate">{user.user_metadata?.full_name || 'Signed in'}</p>
                        <p className="text-xs text-gray-500 truncate" title={user.email}>{user.email}</p>
                      </div>
                      {isAdmin && (
                        <Link to="/admin" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-purple-50 text-sm font-semibold text-purple-700">
                          <ShieldCheck className="w-4 h-4" />
                          Admin Panel
                        </Link>
                      )}
                      <Link to="/profile" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm font-medium">
                        <User className="w-4 h-4" />
                        My Profile
                      </Link>
                      <Link to="/my-books" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                        <BookOpen className="w-4 h-4" />
                        My E-books
                      </Link>
                      <Link to="/my-courses" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                        <GraduationCap className="w-4 h-4" />
                        My Courses
                      </Link>
                      <Link to="/my-examination-papers" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                        <FileText className="w-4 h-4" />
                        My Test Series
                      </Link>
                      <Link to="/examinations?tab=my-attempts" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                        <FileText className="w-4 h-4" />
                        My Attempts
                      </Link>
                      <Link to="/my-chatbot" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                        <Sparkles className="w-4 h-4" />
                        My Chatbot
                      </Link>
                      <button onClick={handleLogout} className="flex items-center gap-2 w-full px-4 py-2 text-red-600 hover:bg-red-50 text-sm">
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button onClick={() => navigate('/register')} className="hidden sm:block px-4 py-2 bg-[#6246EA] text-white text-sm font-semibold hover:bg-[#5235D8] rounded-lg transition">
                    Register
                  </button>
                  <button onClick={() => navigate('/login')} className="px-2.5 sm:px-4 py-2 bg-[#F9E66B] text-[#172033] text-sm font-semibold rounded-lg hover:bg-[#FDF4B8] transition">
                    Login
                  </button>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button onClick={() => setShowMobileMenu(!showMobileMenu)} className="lg:hidden p-2 text-navy hover:text-navy/70 transition">
                {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM NAVIGATION STRIP - Sticky at Top with Zero Gap */}
      <div className="sticky top-0 z-50 bg-[#1E293B] shadow-md w-full">
        <div className="container mx-auto px-4">
          <nav className="hidden lg:flex items-center justify-center gap-1">
            {/* Home */}
            <Link
              to="/"
              className={`px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition ${
                isActive('/') ? 'bg-white/10' : ''
              }`}
            >
              Home
            </Link>

            {/* Study Material Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShowStudyMaterial(true)}
              onMouseLeave={() => setShowStudyMaterial(false)}
            >
              <button className="px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition flex items-center gap-1">
                Study Material
                <ChevronDown className="w-3 h-3" />
              </button>
              {showStudyMaterial && (
                <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50">
                  {studyMaterialLinks.map(link => (
                    <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 transition">
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Mock Tests Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShowMockTests(true)}
              onMouseLeave={() => setShowMockTests(false)}
            >
              <button className="px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition flex items-center gap-1">
                Mock Tests
                <ChevronDown className="w-3 h-3" />
              </button>
              {showMockTests && (
                <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50">
                  {mockTestsLinks.map(link => (
                    <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 transition">
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Updates Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShowUpdates(true)}
              onMouseLeave={() => setShowUpdates(false)}
            >
              <button className="px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition flex items-center gap-1">
                Updates
                <ChevronDown className="w-3 h-3" />
              </button>
              {showUpdates && (
                <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50">
                  {updatesLinks.map(link => (
                    <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 transition">
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Blogs */}
            <Link
              to="/blogs"
              className={`px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition ${
                isActive('/blogs') ? 'bg-white/10' : ''
              }`}
            >
              Blogs
            </Link>

            {/* About */}
            <Link
              to="/about"
              className={`px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition ${
                isActive('/about') ? 'bg-white/10' : ''
              }`}
            >
              About
            </Link>
          </nav>
        </div>
      </div>

      {/* Mobile Menu */}
      {showMobileMenu && (
        <div className="lg:hidden border-t border-gray-200 bg-white">
          <div className="container mx-auto px-4 py-4 space-y-1">
            <Link
              to="/"
              onClick={() => setShowMobileMenu(false)}
              className={`block px-4 py-3 text-sm font-semibold text-[#172033] hover:bg-gray-50 transition rounded-lg ${
                isActive('/') ? 'bg-gray-50' : ''
              }`}
            >
              Home
            </Link>

            {/* Study Material */}
            <div>
              <button
                onClick={() => setShowStudyMaterial(!showStudyMaterial)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#172033] hover:bg-gray-50 transition rounded-lg"
              >
                Study Material
                <ChevronDown className={`w-4 h-4 transition-transform ${showStudyMaterial ? 'rotate-180' : ''}`} />
              </button>
              {showStudyMaterial && (
                <div className="ml-4 mt-1 space-y-1">
                  {studyMaterialLinks.map(link => (
                    <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 text-sm text-[#172033]/80 hover:bg-gray-50 rounded-lg">
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Mock Tests */}
            <div>
              <button
                onClick={() => setShowMockTests(!showMockTests)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#172033] hover:bg-gray-50 transition rounded-lg"
              >
                Mock Tests
                <ChevronDown className={`w-4 h-4 transition-transform ${showMockTests ? 'rotate-180' : ''}`} />
              </button>
              {showMockTests && (
                <div className="ml-4 mt-1 space-y-1">
                  {mockTestsLinks.map(link => (
                    <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 text-sm text-[#172033]/80 hover:bg-gray-50 rounded-lg">
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Updates */}
            <div>
              <button
                onClick={() => setShowUpdates(!showUpdates)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#172033] hover:bg-gray-50 transition rounded-lg"
              >
                Updates
                <ChevronDown className={`w-4 h-4 transition-transform ${showUpdates ? 'rotate-180' : ''}`} />
              </button>
              {showUpdates && (
                <div className="ml-4 mt-1 space-y-1">
                  {updatesLinks.map(link => (
                    <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 text-sm text-[#172033]/80 hover:bg-gray-50 rounded-lg">
                      {link.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/blogs"
              onClick={() => setShowMobileMenu(false)}
              className={`block px-4 py-3 text-sm font-semibold text-[#172033] hover:bg-gray-50 transition rounded-lg ${
                isActive('/blogs') ? 'bg-gray-50' : ''
              }`}
            >
              Blogs
            </Link>

            <Link
              to="/about"
              onClick={() => setShowMobileMenu(false)}
              className={`block px-4 py-3 text-sm font-semibold text-[#172033] hover:bg-gray-50 transition rounded-lg ${
                isActive('/about') ? 'bg-gray-50' : ''
              }`}
            >
              About
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setShowMobileMenu(false)}
                className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-purple-700 hover:bg-purple-50 transition rounded-lg"
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Panel
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Mobile Search Modal */}
      {showMobileSearch && (
        <div className="fixed inset-0 bg-black/50 z-[70] md:hidden">
          <div className="bg-white h-full overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-navy">Search</h2>
              <button
                onClick={() => {
                  setShowMobileSearch(false)
                  setSearchQuery('')
                  setShowSearchResults(false)
                }}
                className="p-2 text-gray-500 hover:text-navy transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search courses, e-books, updates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="w-full px-4 py-3 pr-10 rounded-lg bg-[#F1F5F9] border border-gray-300 focus:border-[#F5C542] focus:outline-none text-navy placeholder-gray-500"
                  autoFocus
                />
                <button
                  onClick={handleSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-navy transition"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>

              {/* Search Results */}
              {showSearchResults && (
                <div className="mt-4">
                  {searchResults.ebooks.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 px-2">E-books</h3>
                      <div className="space-y-2">
                        {searchResults.ebooks.map((ebook) => (
                          <button
                            key={ebook.id}
                            onClick={() => {
                              handleSearchResultClick('ebooks', ebook.id)
                              setShowMobileSearch(false)
                            }}
                            className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition border border-gray-100"
                          >
                            <div className="text-sm font-medium text-navy mb-1">{ebook.title}</div>
                            <EbookCourseTag courseNames={ebook.courseNames} className="mb-1" />
                            <div className="text-xs text-gray-500 line-clamp-2">{ebook.description}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.courses.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 px-2">Courses</h3>
                      <div className="space-y-2">
                        {searchResults.courses.map((course) => (
                          <button
                            key={course.id}
                            onClick={() => {
                              handleSearchResultClick('courses', course.id)
                              setShowMobileSearch(false)
                            }}
                            className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition border border-gray-100"
                          >
                            <div className="text-sm font-medium text-navy mb-1">{course.title}</div>
                            <div className="text-xs text-gray-500 line-clamp-2">{course.description}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.blogs.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 px-2">Blogs</h3>
                      <div className="space-y-2">
                        {searchResults.blogs.map((blog) => (
                          <button
                            key={blog.id}
                            onClick={() => {
                              handleSearchResultClick('blogs', blog.id)
                              setShowMobileSearch(false)
                            }}
                            className="w-full text-left p-3 hover:bg-gray-50 rounded-lg transition border border-gray-100"
                          >
                            <div className="text-sm font-medium text-navy">{blog.title}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.ebooks.length === 0 && searchResults.courses.length === 0 && searchResults.blogs.length === 0 && (
                    <div className="p-8 text-center text-gray-500">
                      No results found for "{searchQuery}"
                    </div>
                  )}
                </div>
              )}

              {/* Instructions */}
              {!showSearchResults && (
                <div className="mt-8 text-center text-gray-400 text-sm">
                  <p>Search for courses, e-books, and updates</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Header
