import { useState } from 'react'
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom'
import { 
  LayoutDashboard, BookOpen, FolderOpen, Briefcase, FileText, 
  Book, Files, Video, MessageSquare, Users, ShoppingCart, 
  Headphones, Calendar, HelpCircle, Rss, Settings, 
  ChevronDown, ChevronRight, Menu, X, Maximize, LogOut, Home, Plus, BarChart
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const AdminLayout = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState(['course', 'examinations', 'ebooks'])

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

  const menuItems = [
    { 
      name: 'Dashboard', 
      path: '/admin', 
      icon: LayoutDashboard 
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
        { name: 'Examination Bundles', path: '/admin/examination-bundles', icon: BookOpen },
        { name: 'Categories & Sub-Categories', path: '/admin/exam-categories', icon: FolderOpen },
        { name: 'Examination Results', path: '/admin/examinations/results', icon: BarChart },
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/30 backdrop-blur-3xl">
      {/* Top Header */}
      <header className="bg-white border-b fixed top-0 left-0 right-0 z-30 shadow-sm">
        <div className="flex items-center justify-between px-2 sm:px-4 h-14 sm:h-16">
          {/* Logo and Sidebar Toggle */}
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition"
            >
              {sidebarCollapsed ? <Menu className="w-5 h-5" /> : <X className="w-5 h-5" />}
            </button>
            <Link to="/admin" className="text-lg sm:text-xl font-bold text-navy truncate">
              FSO INSIDER
            </Link>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1 sm:gap-3">
            <button className="hidden sm:block p-2 hover:bg-gray-100 rounded-lg transition">
              <Maximize className="w-5 h-5 text-gray-600" />
            </button>
            <Link
              to="/"
              className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition"
              title="Visit Website"
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
            </Link>
            <button
              onClick={handleLogout}
              className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
            </button>
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
              A
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-14 sm:top-16 bottom-0 bg-white border-r transition-all duration-300 overflow-y-auto z-20 ${
          sidebarCollapsed ? '-translate-x-full sm:translate-x-0 sm:w-20' : 'w-64'
        }`}
      >
        <nav className="p-2 sm:p-4">
          {menuItems.map((item) => (
            <div key={item.name}>
              {item.subItems ? (
                <div>
                  <button
                    onClick={() => toggleMenu(item.name.toLowerCase())}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 transition mb-1 ${
                      sidebarCollapsed ? 'justify-center' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="w-5 h-5 text-gray-600" />
                      {!sidebarCollapsed && (
                        <span className="text-gray-700 font-medium">{item.name}</span>
                      )}
                    </div>
                    {!sidebarCollapsed && (
                      expandedMenus.includes(item.name.toLowerCase()) ? 
                        <ChevronDown className="w-4 h-4" /> : 
                        <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                  {expandedMenus.includes(item.name.toLowerCase()) && !sidebarCollapsed && (
                    <div className="ml-4 space-y-1">
                      {item.subItems.map((subItem) => (
                        <Link
                          key={subItem.path}
                          to={subItem.path}
                          className={`flex items-center gap-3 px-3 py-2 rounded-lg transition ${
                            isActive(subItem.path)
                              ? 'bg-blue-50 text-blue-600'
                              : 'hover:bg-gray-100 text-gray-700'
                          }`}
                        >
                          <subItem.icon className="w-4 h-4" />
                          <span className="text-sm">{subItem.name}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition mb-1 ${
                    isActive(item.path)
                      ? 'bg-blue-50 text-blue-600'
                      : 'hover:bg-gray-100 text-gray-700'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                  title={sidebarCollapsed ? item.name : ''}
                >
                  <item.icon className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="font-medium">{item.name}</span>
                  )}
                </Link>
              )}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main
        className={`pt-14 sm:pt-16 transition-all duration-300 ${
          sidebarCollapsed ? 'ml-0 sm:ml-20' : 'ml-0 sm:ml-64'
        }`}
      >
        <div className="p-3 sm:p-4 md:p-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Overlay */}
      {!sidebarCollapsed && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-10 sm:hidden"
          onClick={() => setSidebarCollapsed(true)}
        />
      )}
    </div>
  )
}

export default AdminLayout
