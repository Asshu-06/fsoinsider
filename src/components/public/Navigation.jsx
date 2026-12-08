import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, Menu, X } from 'lucide-react'

const Navigation = () => {
  const location = useLocation()
  const [showStudyMaterial, setShowStudyMaterial] = useState(false)
  const [showExaminations, setShowExaminations] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)

  const isActive = (path) => location.pathname === path

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Study Material', path: null, hasDropdown: true, dropdownKey: 'studyMaterial' },
    { name: 'Examinations', path: null, hasDropdown: true, dropdownKey: 'examinations' },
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
    <nav className="bg-navy text-white sticky top-0 z-30">
      <div className="container mx-auto px-2 sm:px-4">
        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center justify-between">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.name} className="relative">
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
                    <button className="px-4 py-4 hover:bg-navy-dark transition flex items-center gap-1">
                      {item.name}
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    
                    {/* Study Material Dropdown */}
                    {item.dropdownKey === 'studyMaterial' && showStudyMaterial && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-lg py-2 min-w-[200px] z-50">
                        {studyMaterialLinks.map(link => (
                          <Link
                            key={link.path}
                            to={link.path}
                            className="block px-4 py-2 hover:bg-gray-100 transition"
                          >
                            {link.name}
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Examinations Dropdown */}
                    {item.dropdownKey === 'examinations' && showExaminations && (
                      <div className="absolute top-full left-0 bg-white text-navy rounded-lg shadow-lg py-2 min-w-[200px] z-50">
                        {examinationsLinks.map(link => (
                          <Link
                            key={link.path}
                            to={link.path}
                            className="block px-4 py-2 hover:bg-gray-100 transition"
                          >
                            {link.name}
                          </Link>
                        ))}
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

        {/* Mobile Navigation */}
        <div className="lg:hidden">
          <div className="flex items-center justify-between py-3">
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="p-2 hover:bg-navy-dark rounded-lg transition"
            >
              {showMobileMenu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <Link
              to="/book-session"
              className="px-4 py-2 bg-gradient-to-r from-yellow-400 via-pink-400 to-blue-400 text-white text-sm font-medium rounded-lg hover:opacity-90 transition"
            >
              Book Session
            </Link>
          </div>

          {/* Mobile Menu */}
          {showMobileMenu && (
            <div className="pb-4">
              <ul className="space-y-1">
                {navItems.map((item) => (
                  <li key={item.name}>
                    {item.hasDropdown ? (
                      <div>
                        <button
                          onClick={() => {
                            if (item.dropdownKey === 'studyMaterial') {
                              setShowStudyMaterial(!showStudyMaterial)
                            }
                            if (item.dropdownKey === 'examinations') {
                              setShowExaminations(!showExaminations)
                            }
                          }}
                          className="w-full flex items-center justify-between px-4 py-3 hover:bg-navy-dark transition"
                        >
                          {item.name}
                          <ChevronDown className={`w-4 h-4 transition-transform ${
                            (item.dropdownKey === 'studyMaterial' && showStudyMaterial) ||
                            (item.dropdownKey === 'examinations' && showExaminations)
                              ? 'rotate-180'
                              : ''
                          }`} />
                        </button>
                        {item.dropdownKey === 'studyMaterial' && showStudyMaterial && (
                          <div className="bg-navy-dark pl-8">
                            {studyMaterialLinks.map(link => (
                              <Link
                                key={link.path}
                                to={link.path}
                                onClick={() => setShowMobileMenu(false)}
                                className="block px-4 py-2 hover:bg-opacity-70 transition"
                              >
                                {link.name}
                              </Link>
                            ))}
                          </div>
                        )}
                        {item.dropdownKey === 'examinations' && showExaminations && (
                          <div className="bg-navy-dark pl-8">
                            {examinationsLinks.map(link => (
                              <Link
                                key={link.path}
                                to={link.path}
                                onClick={() => setShowMobileMenu(false)}
                                className="block px-4 py-2 hover:bg-opacity-70 transition"
                              >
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
                        className={`block px-4 py-3 hover:bg-navy-dark transition ${
                          isActive(item.path) ? 'bg-navy-dark' : ''
                        }`}
                      >
                        {item.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navigation
