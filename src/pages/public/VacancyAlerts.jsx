import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Calendar, MapPin, Building2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const VacancyAlerts = () => {
  const [vacancies, setVacancies] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchVacancies()
  }, [])

  const fetchVacancies = async () => {
    try {
      const { data, error } = await supabase
        .from('vacancy_alerts')
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setVacancies(data || [])
    } catch (error) {
      console.error('Error fetching vacancies:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchVacancies()
      return
    }

    try {
      const { data, error } = await supabase
        .from('vacancy_alerts')
        .select('*')
        .eq('published', true)
        .or(`title.ilike.%${searchQuery}%,organization.ilike.%${searchQuery}%,location.ilike.%${searchQuery}%,qualification.ilike.%${searchQuery}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      setVacancies(data || [])
    } catch (error) {
      console.error('Error searching vacancies:', error)
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16 relative overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-purple-200 rounded-full opacity-50 -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-40 h-40 bg-blue-200 rounded-full opacity-50 translate-x-1/2 translate-y-1/2"></div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Vacancy Alerts
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">VACANCY ALERTS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search Section */}
      <section className="container mx-auto px-4 -mt-8 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search vacancy title, organization, location, or qualification..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full px-4 py-3 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
            <button
              onClick={handleSearch}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center gap-2"
            >
              <Search className="w-5 h-5" />
              Search
            </button>
          </div>
        </div>
      </section>

      {/* Vacancy Cards */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading vacancies...</div>
          </div>
        ) : vacancies.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">No vacancies found</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {vacancies.map((vacancy) => (
              <div
                key={vacancy.id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition p-6"
              >
                {/* Title */}
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {vacancy.title}
                </h3>

                {/* Description */}
                <p className="text-gray-600 mb-4 line-clamp-2">
                  {vacancy.description}
                </p>

                {/* Info Boxes */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-lg">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <span className="text-sm text-gray-700">{vacancy.organization}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-lg">
                    <MapPin className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-gray-700">{vacancy.location}</span>
                  </div>
                </div>

                {/* Last Date */}
                <div className="flex items-center gap-2 text-red-600 mb-4">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm font-medium">
                    Last Date: {formatDate(vacancy.last_date)}
                  </span>
                </div>

                {/* View Details Button */}
                <Link
                  to={`/vacancy-alerts/${vacancy.id}`}
                  className="block w-full text-center px-6 py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition"
                >
                  View Details
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default VacancyAlerts
