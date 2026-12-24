import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom'
import { 
  LayoutDashboard, BookOpen, FolderOpen, Briefcase, FileText, 
  Book, Files, Video, MessageSquare, Users, ShoppingCart, 
  Headphones, Calendar, HelpCircle, Rss, Settings, ShieldCheck,
  ChevronDown, ChevronRight, Menu, X, LogOut, Home, Plus, BarChart, Tag, User, Sparkles
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const AdminLayout = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState(['course', 'examinations', 'examination-bundles', 'ebooks'])
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [user, setUser] = useState(null)
  const [pendingFeedbackCount, setPendingFeedbackCount] = useState(0)

  const isActive = (path) => location.pathname === path

  const toggleMenu = (menu) => {
    setExpandedMenus(prev => 
      prev.includes(menu) 
        ? prev.filter(m => m !== menu)
        : [...prev, menu]
    )
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  // Close sidebar when route changes (mobile)
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user ?? null))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) {
      setPendingFeedbackCount(0)
      return undefined
    }

    let isMounted = true
    const refreshPendingFeedbackCount = async () => {
      const { count, error } = await supabase
        .from('testimonials')
        .select('id', { count: 'exact', head: true })
        .eq('published', false)

      if (!error && isMounted) setPendingFeedbackCount(count || 0)
    }

    const handleTestimonialsUpdated = () => refreshPendingFeedbackCount()
    refreshPendingFeedbackCount()
    const refreshInterval = window.setInterval(refreshPendingFeedbackCount, 60000)
    window.addEventListener('focus', refreshPendingFeedbackCount)
    window.addEventListener('admin:testimonials-updated', handleTestimonialsUpdated)

    return () => {
      isMounted = false
      window.clearInterval(refreshInterval)
      window.removeEventListener('focus', refreshPendingFeedbackCount)
      window.removeEventListener('admin:testimonials-updated', handleTestimonialsUpdated)
    }
  }, [user])

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [sidebarOpen])

  const menuItems = [
    { 
      name: 'Dashboard', 
      path: '/admin', 
      icon: LayoutDashboard 
    },
    { 
      name: 'API Settings', 
      path: '/admin/ai-settings', 
      icon: Settings
    },
    {
      name: 'Course',
      icon: BookOpen,
      subItems: [
        { name: 'Course Category', path: '/admin/course-categories', icon: FolderOpen },
        { name: 'Course', path: '/admin/courses', icon: BookOpen },
      ]
    },
    {
      name: 'Examinations',
      icon: FileText,
      subItems: [
        { name: 'All Examinations', path: '/admin/examinations', icon: FileText },
        { name: 'Create Examination', path: '/admin/examinations/create', icon: Plus },
        { name: 'Categories & Sub-Categories', path: '/admin/exam-categories', icon: FolderOpen },
        { name: 'Examination Results', path: '/admin/examinations/results', icon: BarChart },
      ]
    },
    {
      name: 'Examination Bundles',
      icon: BookOpen,
      subItems: [
        { name: 'All Bundles', path: '/admin/examination-bundles', icon: BookOpen },
        { name: 'Bundle Categories', path: '/admin/bundle-categories', icon: FolderOpen },
      ]
    },
    { 
      name: 'Vacancy Alerts', 
      path: '/admin/vacancy-alerts', 
      icon: Briefcase 
    },
    { 
      name: 'FSSAI Updates', 
      path: '/admin/fssai-updates', 
      icon: FileText 
    },
    {
      name: 'Ebooks',
      icon: Book,
      subItems: [
        { name: 'Ebook Categories', path: '/admin/ebook-categories', icon: FolderOpen },
        { name: 'Ebooks List', path: '/admin/ebooks', icon: Book },
      ]
    },
    { 
      name: 'Free Resources', 
      path: '/admin/free-resources', 
      icon: Files 
    },
    { 
      name: 'YouTube Previews', 
      path: '/admin/youtube-previews', 
      icon: Video 
    },
    { 
      name: 'Testimonials', 
      path: '/admin/testimonials', 
      icon: MessageSquare 
    },
    { 
      name: 'Users', 
      path: '/admin/users', 
      icon: Users 
    },
    { 
      name: 'Purchases', 
      path: '/admin/purchases', 
      icon: ShoppingCart 
    },
    {
      name: 'Manual Assignment',
      path: '/admin/manual-assignments',
      icon: ShieldCheck
    },
    { 
      name: 'Coupons', 
      path: '/admin/coupons', 
      icon: Tag 
    },
    { 
      name: 'Support Tickets', 
      path: '/admin/support-tickets', 
      icon: Headphones 
    },
    { 
      name: 'One-to-One Sessions', 
      path: '/admin/sessions', 
      icon: Calendar 
    },
    { 
      name: 'FAQ', 
      path: '/admin/faq', 
      icon: HelpCircle 
    },
    { 
      name: 'Blogs', 
      path: '/admin/blogs', 
      icon: Rss 
    },
    { 
      name: 'Website Settings', 
      path: '/admin/settings', 
      icon: Settings 
    },
  ]

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Mobile/Desktop Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#1E293B] border-b border-[#2A3650] shadow-lg">
        <div className="flex items-center justify-between px-4 h-16">
          {/* Left: Hamburger (mobile) + Logo */}
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-[#2A3650] rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5 text-white" />
            </button>

            {/* Desktop Sidebar Toggle */}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:block p-2 hover:bg-[#2A3650] rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5 text-white" />
            </button>

            {/* Logo */}
            <Link to="/admin" className="text-lg sm:text-xl font-bold text-white font-['Merriweather']">
              FSO INSIDER
            </Link>
          </div>

          {/* Right: Home + Profile */}
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="p-2 hover:bg-[#032235] rounded-lg transition-colors"
              title="Visit Website"
            >
              <Home className="w-5 h-5 text-white" />
            </Link>
            
            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="w-10 h-10 bg-[#F5C542] rounded-full flex items-center justify-center text-[#062C45] font-semibold font-['DM_Sans'] hover:bg-[#e5b532] transition-colors"
              >
                {(user?.user_metadata?.full_name?.trim()?.[0] || user?.email?.[0] || 'A').toUpperCase()}
              </button>
              
              {showProfileMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowProfileMenu(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-xl border border-[#E2E8F0] py-2 z-20">
                    <div className="border-b border-[#E2E8F0] px-4 py-3">
                      <p className="truncate text-sm font-semibold text-[#102A3A]">{user?.user_metadata?.full_name || 'Signed in'}</p>
                      <p className="truncate text-xs text-gray-500" title={user?.email || ''}>{user?.email || 'Account email unavailable'}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setShowProfileMenu(false)}
                      className="w-full px-4 py-2 text-left text-sm font-['DM_Sans'] text-[#102A3A] hover:bg-[#F8FAFC] transition-colors flex items-center gap-2"
                    >
                      <User className="w-4 h-4" />
                      My Profile
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm font-['DM_Sans'] text-[#102A3A] hover:bg-[#F8FAFC] transition-colors flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-16 bottom-0 bg-[#1E293B] z-30 overflow-y-auto transition-all duration-300
          ${sidebarOpen ? 'left-0' : '-left-full'}
          lg:left-0
          ${sidebarCollapsed ? 'lg:w-20' : 'w-80 max-w-[100vw] lg:w-64'}
        `}
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#6246EA #1E293B'
        }}
      >
        {/* Close Button (Mobile Only) */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-[#2A3650]">
          <span className="text-white font-semibold font-['DM_Sans']">Menu</span>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 hover:bg-[#032235] rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <nav className="p-3">
          {menuItems.map((item) => (
            <div key={item.name}>
              {item.subItems ? (
                <div>
                  <button
                    onClick={() => toggleMenu(item.name.toLowerCase())}
                    className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between'} gap-3 px-3 py-3 rounded-lg hover:bg-[#2A3650] transition-colors mb-1`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="w-5 h-5 text-white flex-shrink-0" />
                      {!sidebarCollapsed && (
                        <span className="text-white font-medium font-['DM_Sans']">{item.name}</span>
                      )}
                    </div>
                    {!sidebarCollapsed && (
                      expandedMenus.includes(item.name.toLowerCase()) ? 
                        <ChevronDown className="w-4 h-4 text-white" /> : 
                        <ChevronRight className="w-4 h-4 text-white" />
                    )}
                  </button>
                  {expandedMenus.includes(item.name.toLowerCase()) && !sidebarCollapsed && (
                    <div className="ml-4 space-y-1 mb-1">
                      {item.subItems.map((subItem) => (
                        <Link
                          key={subItem.path}
                          to={subItem.path}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                            isActive(subItem.path)
                              ? 'bg-[#6246EA] text-white'
                              : 'hover:bg-[#2A3650] text-white/90'
                          }`}
                        >
                          <subItem.icon className="w-4 h-4 flex-shrink-0" />
                          <span className="text-sm font-['DM_Sans']">{subItem.name}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to={item.path}
                  className={`relative flex items-center gap-3 px-3 py-3 rounded-lg transition-colors mb-1 ${
                    isActive(item.path)
                      ? 'bg-[#6246EA] text-white'
                      : 'hover:bg-[#2A3650] text-white'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                  title={sidebarCollapsed ? item.name : ''}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  {!sidebarCollapsed && (
                    <span className="font-medium font-['DM_Sans']">{item.name}</span>
                  )}
                  {item.path === '/admin/testimonials' && pendingFeedbackCount > 0 && (
                    <span
                      aria-label={`${pendingFeedbackCount} feedback submissions awaiting review`}
                      title={`${pendingFeedbackCount} pending feedback submissions`}
                      className={`flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-xs font-bold leading-none text-white ${sidebarCollapsed ? 'absolute -right-1 -top-1' : 'ml-auto'}`}
                    >
                      {pendingFeedbackCount > 99 ? '99+' : pendingFeedbackCount}
                    </span>
                  )}
                </Link>
              )}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main
        className={`
          pt-16 min-h-screen transition-all duration-300
          lg:ml-0
          ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'}
        `}
      >
        <div className="p-4 md:p-6 max-w-full">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default AdminLayout
