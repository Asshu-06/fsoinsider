import { useState, useEffect } from 'react'
import { Search, MessageCircle, Send, ShoppingCart, BookOpen, User, LogOut, Menu, X, ChevronDown, GraduationCap, FileText } from 'lucide-react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSettings } from '../../context/SettingsContext'

const Header = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { settings } = useSettings()
  const [user, setUser] = useState(null)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [cartItemCount, setCartItemCount] = useState(0)
  const [showStudyMaterial, setShowStudyMaterial] = useState(false)
  const [showExaminations, setShowExaminations] = useState(false)
  const [showUpdates, setShowUpdates] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [searchResults, setSearchResults] = useState({ ebooks: [], courses: [], blogs: [] })
  const [showMobileSearch, setShowMobileSearch] = useState(false)
  const [showDesktopSearch, setShowDesktopSearch] = useState(false)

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
    fetchExamCategories()
  }, [])

  const fetchExamCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_categories')
        .select('id, name')
        .order('name')

      if (error) throw error
      setExamCategories(data || [])
    } catch (error) {
      console.error('Error fetching exam categories:', error)
    }
  }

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

    console.log('Searching for:', searchQuery)

    try {
      const query = searchQuery.trim()

      // Search ebooks (only published)
      const { data: ebooks, error: ebooksError } = await supabase
        .from('ebooks')
        .select('id, title, description')
        .eq('published', true)
        .ilike('title', `%${query}%`)
        .limit(3)

      console.log('Ebooks results:', ebooks, 'Error:', ebooksError)

      // Search courses (only published)
      const { data: courses, error: coursesError } = await supabase
        .from('courses')
        .select('id, title, description')
        .eq('published', true)
        .ilike('title', `%${query}%`)
        .limit(3)

      console.log('Courses results:', courses, 'Error:', coursesError)

      // Search blogs (only published)
      const { data: blogs, error: blogsError } = await supabase
        .from('blogs')
        .select('id, title, content')
        .eq('published', true)
        .ilike('title', `%${query}%`)
        .limit(3)

      console.log('Blogs results:', blogs, 'Error:', blogsError)

      const results = {
        ebooks: ebooks || [],
        courses: courses || [],
        blogs: blogs || []
      }

      console.log('Final search results:', results)

      setSearchResults(results)
      setShowSearchResults(true)
    } catch (error) {
      console.error('Search error:', error)
      setSearchResults({ ebooks: [], courses: [], blogs: [] })
      setShowSearchResults(true)
    }
  }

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

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Study Material', hasDropdown: true, dropdownKey: 'studyMaterial' },
    { name: 'Examinations', hasDropdown: true, dropdownKey: 'examinations' },
    { name: 'Updates', hasDropdown: true, dropdownKey: 'updates' },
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
    { name: 'All Mock Tests', path: '/examinations' },
    { name: 'Free Mocks', path: '/examinations' },
    { name: 'Examination Bundles', path: '/examination-bundles' },
    { name: 'My Papers', path: '/my-examination-papers' },
  ]

  const updatesLinks = [
    { name: 'Vacancy Updates', path: '/vacancy-alerts' },
    { name: 'FSSAI Updates', path: '/fssai-updates' },
  ]

  return (
    <header className="bg-white text-navy sticky top-0 z-50 shadow-sm border-b border-gray-200">
      <div className="container mx-auto px-4">
        {/* Main Header - Single Row */}
        <div className="flex items-center justify-between" style={{height: '70px'}}>
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt="FSO Insider"
                className="h-10 w-auto object-contain"
              />
            ) : (
              <>
                <span className="text-2xl">🧪</span>
                <span className="text-xl font-heading font-bold text-navy hidden sm:inline">FSO INSIDER</span>
                <span className="text-lg font-heading font-bold text-navy sm:hidden">FSO</span>
              </>
            )}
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
                      if (item.dropdownKey === 'updates') setShowUpdates(true)
                    }}
                    onMouseLeave={() => {
                      if (item.dropdownKey === 'studyMaterial') setShowStudyMaterial(false)
                      if (item.dropdownKey === 'examinations') setShowExaminations(false)
                      if (item.dropdownKey === 'updates') setShowUpdates(false)
                    }}
                  >
                    <button className="px-3 py-4 text-sm font-semibold font-body text-[#062C45] hover:text-[#062C45] transition flex items-center gap-1 relative hover:after:absolute hover:after:bottom-0 hover:after:left-0 hover:after:w-full hover:after:h-0.5 hover:after:bg-[#F5C542]">
                      {item.name}
                      <ChevronDown className="w-3 h-3" />
                    </button>
                    
                    {item.dropdownKey === 'studyMaterial' && showStudyMaterial && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50 border-t-2 border-[#F5C542]">
                        {studyMaterialLinks.map(link => (
                          <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 hover:text-navy transition">
                            {link.name}
                          </Link>
                        ))}
                      </div>
                    )}

                    {item.dropdownKey === 'examinations' && showExaminations && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50 border-t-2 border-[#F5C542]">
                        {examinationsLinks.map(link => (
                          <Link key={link.name} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 hover:text-navy transition">
                            {link.name}
                          </Link>
                        ))}
                      </div>
                    )}

                    {item.dropdownKey === 'updates' && showUpdates && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-xl py-2 min-w-[180px] z-50 border-t-2 border-[#F5C542]">
                        {updatesLinks.map(link => (
                          <Link key={link.path} to={link.path} className="block px-4 py-2 text-sm hover:bg-gray-50 hover:text-navy transition">
                            {link.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    to={item.path}
                    className={`block px-3 py-4 text-sm font-semibold font-body text-[#062C45] hover:text-[#062C45] transition relative ${
                      isActive(item.path) ? 'after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-[#F5C542]' : 'hover:after:absolute hover:after:bottom-0 hover:after:left-0 hover:after:w-full hover:after:h-0.5 hover:after:bg-[#F5C542]'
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
                href={settings.whatsapp_link || 'https://wa.me/'}
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 hover:opacity-80 transition"
                title="WhatsApp"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#25D366">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </a>
              <a 
                href={settings.telegram_link || 'https://t.me/'}
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 hover:opacity-80 transition"
                title="Telegram"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="#0088cc">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
              </a>
              <Link 
                to="/book-session" 
                className="px-3 py-1.5 bg-[#F5C542] text-[#062C45] text-sm font-semibold rounded-lg hover:bg-[#e5b532] transition whitespace-nowrap"
              >
                Book 1:1 Session
              </Link>
            </div>

            {/* Search Icon - Desktop & Mobile */}
            <div className="relative">
              <button 
                onClick={() => {
                  if (window.innerWidth < 1024) {
                    setShowMobileSearch(!showMobileSearch)
                  } else {
                    setShowDesktopSearch(!showDesktopSearch)
                  }
                }} 
                className="p-2 text-navy hover:text-navy/70 transition"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Desktop Search Dropdown */}
              {showDesktopSearch && (
                <div className="hidden lg:block absolute right-0 top-full mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
                  <div className="p-3 search-container">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search blogs, courses, updates..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={handleKeyPress}
                        className="w-full px-4 py-2 pr-10 rounded-lg bg-[#F1F5F9] border border-gray-300 focus:border-[#F5C542] focus:outline-none text-navy placeholder-gray-500 text-sm"
                        autoFocus
                      />
                      <button onClick={handleSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-navy transition">
                        <Search className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Search Results */}
                    {showSearchResults && (
                      <div className="mt-2 max-h-96 overflow-y-auto">
                        {/* Ebooks */}
                        {searchResults.ebooks.length > 0 && (
                          <div className="mb-3">
                            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2 px-2">Ebooks</h3>
                            {searchResults.ebooks.map((ebook) => (
                              <button
                                key={ebook.id}
                                onClick={() => { handleSearchResultClick('ebooks', ebook.id); setShowDesktopSearch(false) }}
                                className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                              >
                                <div className="text-sm font-medium text-navy">{ebook.title}</div>
                                <div className="text-xs text-gray-500 line-clamp-1">{ebook.description}</div>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Courses */}
                        {searchResults.courses.length > 0 && (
                          <div className="mb-3">
                            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2 px-2">Courses</h3>
                            {searchResults.courses.map((course) => (
                              <button
                                key={course.id}
                                onClick={() => { handleSearchResultClick('courses', course.id); setShowDesktopSearch(false) }}
                                className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                              >
                                <div className="text-sm font-medium text-navy">{course.title}</div>
                                <div className="text-xs text-gray-500 line-clamp-1">{course.description}</div>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Blogs */}
                        {searchResults.blogs.length > 0 && (
                          <div>
                            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2 px-2">Blogs</h3>
                            {searchResults.blogs.map((blog) => (
                              <button
                                key={blog.id}
                                onClick={() => { handleSearchResultClick('blogs', blog.id); setShowDesktopSearch(false) }}
                                className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                              >
                                <div className="text-sm font-medium text-navy">{blog.title}</div>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* No results */}
                        {searchResults.ebooks.length === 0 && searchResults.courses.length === 0 && searchResults.blogs.length === 0 && (
                          <div className="p-4 text-center text-gray-500 text-sm">
                            No results found for "{searchQuery}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Cart */}
            {user && (
              <Link to="/cart" className="relative p-2 text-navy hover:text-navy/70 transition">
                <ShoppingCart className="w-5 h-5" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#F5C542] text-navy text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Menu */}
            {user ? (
              <div className="relative">
                <button onClick={() => setShowProfileMenu(!showProfileMenu)} className="p-2 text-navy hover:text-navy/70 transition">
                  <User className="w-5 h-5" />
                </button>
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white text-navy rounded-lg shadow-xl py-2 z-50 border border-gray-200">
                    <Link to="/my-ebooks" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                      <BookOpen className="w-4 h-4" />
                      My Ebooks
                    </Link>
                    <Link to="/my-courses" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                      <GraduationCap className="w-4 h-4" />
                      My Courses
                    </Link>
                    <Link to="/my-examination-papers" onClick={() => setShowProfileMenu(false)} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-sm">
                      <FileText className="w-4 h-4" />
                      My Test Series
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
              <button onClick={() => navigate('/login')} className="px-4 py-2 bg-[#F5C542] text-[#062C45] text-sm font-semibold rounded-lg hover:bg-[#e5b532] transition">
                Log In
              </button>
            )}

            {/* Mobile Menu Button */}
            <button onClick={() => setShowMobileMenu(!showMobileMenu)} className="lg:hidden p-2 text-navy hover:text-navy/70 transition">
              {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {showMobileSearch && (
          <div className="lg:hidden pb-3 pt-3 border-t border-gray-200">
            <div className="relative search-container">
              <input
                type="text"
                placeholder="Search blogs, courses, updates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full px-4 py-2 pr-10 rounded-lg bg-[#F1F5F9] border border-gray-300 focus:border-[#F5C542] focus:outline-none text-navy placeholder-gray-500 text-sm"
              />
              <button onClick={handleSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-navy transition">
                <Search className="w-4 h-4" />
              </button>

              {/* Mobile Search Results */}
              {showSearchResults && (
                <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-xl border border-gray-200 max-h-96 overflow-y-auto z-50">
                  <div className="flex items-center justify-between p-3 border-b border-gray-200">
                    <span className="text-sm font-semibold text-navy">Search Results</span>
                    <button onClick={() => setShowSearchResults(false)} className="text-gray-500 hover:text-navy">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {searchResults.ebooks.length > 0 && (
                    <div className="p-3 border-b border-gray-100">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Ebooks</h3>
                      {searchResults.ebooks.map((ebook) => (
                        <button
                          key={ebook.id}
                          onClick={() => { handleSearchResultClick('ebooks', ebook.id); setShowMobileSearch(false) }}
                          className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                        >
                          <div className="text-sm font-medium text-navy">{ebook.title}</div>
                          <div className="text-xs text-gray-500 line-clamp-1">{ebook.description}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.courses.length > 0 && (
                    <div className="p-3 border-b border-gray-100">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Courses</h3>
                      {searchResults.courses.map((course) => (
                        <button
                          key={course.id}
                          onClick={() => { handleSearchResultClick('courses', course.id); setShowMobileSearch(false) }}
                          className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition"
                        >
                          <div className="text-sm font-medium text-navy">{course.title}</div>
                          <div className="text-xs text-gray-500 line-clamp-1">{course.description}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.blogs.length > 0 && (
                    <div className="p-3">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Blogs</h3>
                      {searchResults.blogs.map((blog) => (
                        <button
                          key={blog.id}
                          onClick={() => { handleSearchResultClick('blogs', blog.id); setShowMobileSearch(false) }}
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
              )}
            </div>
          </div>
        )}

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="lg:hidden border-t border-gray-200 pb-4">
            <div className="pt-4 space-y-1">
              {navItems.map((item) => (
                <div key={item.name}>
                  {item.hasDropdown ? (
                    <div>
                      <button
                        onClick={() => {
                          if (item.dropdownKey === 'studyMaterial') setShowStudyMaterial(!showStudyMaterial)
                          if (item.dropdownKey === 'examinations') setShowExaminations(!showExaminations)
                          if (item.dropdownKey === 'updates') setShowUpdates(!showUpdates)
                        }}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition text-sm text-navy"
                      >
                        {item.name}
                        <ChevronDown className={`w-4 h-4 transition-transform ${
                          (item.dropdownKey === 'studyMaterial' && showStudyMaterial) ||
                          (item.dropdownKey === 'examinations' && showExaminations) ||
                          (item.dropdownKey === 'updates' && showUpdates) ? 'rotate-180' : ''
                        }`} />
                      </button>
                      {item.dropdownKey === 'studyMaterial' && showStudyMaterial && (
                        <div className="bg-gray-50 pl-8">
                          {studyMaterialLinks.map(link => (
                            <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 hover:text-[#062C45] text-sm text-[#062C45]/80">
                              {link.name}
                            </Link>
                          ))}
                        </div>
                      )}
                      {item.dropdownKey === 'examinations' && showExaminations && (
                        <div className="bg-gray-50 pl-8">
                          {examinationsLinks.map(link => (
                            <Link key={link.name} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 hover:text-[#062C45] text-sm text-[#062C45]/80">
                              {link.name}
                            </Link>
                          ))}
                        </div>
                      )}
                      {item.dropdownKey === 'updates' && showUpdates && (
                        <div className="bg-gray-50 pl-8">
                          {updatesLinks.map(link => (
                            <Link key={link.path} to={link.path} onClick={() => setShowMobileMenu(false)} className="block px-4 py-2 hover:text-[#062C45] text-sm text-[#062C45]/80">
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
                      className={`block px-4 py-3 hover:bg-gray-50 transition text-sm font-semibold text-[#062C45] ${
                        isActive(item.path) ? 'border-l-4 border-[#F5C542] bg-gray-50' : ''
                      }`}
                    >
                      {item.name}
                    </Link>
                  )}
                </div>
              ))}
              <div className="px-4 py-3 space-y-2">
                <Link to="/book-session" onClick={() => setShowMobileMenu(false)} className="block w-full text-center px-4 py-2 bg-[#F5C542] text-[#062C45] text-sm font-semibold rounded-lg hover:bg-[#e5b532] transition">
                  Book 1:1 Session
                </Link>
                <div className="flex gap-2">
                  <a 
                    href={settings.whatsapp_link || 'https://wa.me/'}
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
                    href={settings.telegram_link || 'https://t.me/'}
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
