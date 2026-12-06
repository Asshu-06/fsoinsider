import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'

const Navigation = () => {
  const location = useLocation()
  const [showStudyMaterial, setShowStudyMaterial] = useState(false)

  const isActive = (path) => location.pathname === path

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Study Material', path: null, hasDropdown: true },
    { name: 'Examinations', path: '/examinations' },
    { name: 'Vacancy Updates', path: '/vacancy-alerts' },
    { name: 'FSSAI Updates', path: '/fssai-updates' },
    { name: 'Blogs', path: '/blogs' },
    { name: 'About', path: '/about' },
  ]

  return (
    <nav className="bg-navy text-white">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.name} className="relative">
                {item.hasDropdown ? (
                  <div
                    className="relative"
                    onMouseEnter={() => setShowStudyMaterial(true)}
                    onMouseLeave={() => setShowStudyMaterial(false)}
                  >
                    <button className="px-4 py-4 hover:bg-navy-dark transition flex items-center gap-1">
                      {item.name}
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    {showStudyMaterial && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-lg py-2 min-w-[200px] z-50">
                        <Link
                          to="/ebooks"
                          className="block px-4 py-2 hover:bg-gray-100 transition"
                        >
                          Ebooks
                        </Link>
                        <Link
                          to="/courses"
                          className="block px-4 py-2 hover:bg-gray-100 transition"
                        >
                          Courses
                        </Link>
                        <Link
                          to="/video-previews"
                          className="block px-4 py-2 hover:bg-gray-100 transition"
                        >
                          Video Previews
                        </Link>
                        <Link
                          to="/free-resources"
                          className="block px-4 py-2 hover:bg-gray-100 transition"
                        >
                          Free Resources
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    to={item.path}
                    className={`block px-4 py-4 hover:bg-navy-dark transition ${
                      isActive(item.path) ? 'bg-navy-dark' : ''
                    }`}
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            ))}
          </ul>

          {/* Book 1:1 Session Button */}
          <Link
            to="/book-session"
            className="px-6 py-2 bg-gradient-to-r from-yellow-400 via-pink-400 to-blue-400 text-white font-medium rounded-lg hover:opacity-90 transition my-2"
          >
            Book 1:1 Session
          </Link>
        </div>
      </div>
    </nav>
  )
}

export default Navigation
