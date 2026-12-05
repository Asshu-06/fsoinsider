import { Search, MessageCircle, Send } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

const Header = () => {
  const navigate = useNavigate()

  return (
    <header className="bg-gradient-to-r from-blue-50 via-green-50 to-blue-50 py-4">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0">
            <div className="text-2xl font-bold text-navy">FSO INSIDER</div>
          </Link>

          {/* Search Bar */}
          <div className="flex-1 max-w-2xl">
            <div className="relative">
              <input
                type="text"
                placeholder="Search blogs, courses, updates..."
                className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {/* WhatsApp Button */}
            <button className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition">
              <MessageCircle className="w-5 h-5" />
              <span className="hidden md:inline">WhatsApp</span>
            </button>

            {/* Telegram Button */}
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition">
              <Send className="w-5 h-5" />
              <span className="hidden md:inline">Telegram</span>
            </button>

            {/* Register Button */}
            <button
              onClick={() => navigate('/register')}
              className="px-6 py-2 bg-gradient-to-r from-yellow-400 via-pink-400 to-blue-400 text-white font-medium rounded-lg hover:opacity-90 transition"
            >
              Register
            </button>

            {/* Login Button */}
            <button
              onClick={() => navigate('/login')}
              className="px-6 py-2 bg-navy text-white font-medium rounded-lg hover:bg-navy-dark transition"
            >
              Log In
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
