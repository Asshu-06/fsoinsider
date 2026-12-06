import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, ArrowRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const FSSAIUpdates = () => {
  const [updates, setUpdates] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUpdates()
  }, [])

  const fetchUpdates = async () => {
    try {
      const { data, error } = await supabase
        .from('fssai_updates')
        .select('*')
        .eq('published', true)
        .order('update_date', { ascending: false })

      if (error) throw error
      setUpdates(data || [])
    } catch (error) {
      console.error('Error fetching FSSAI updates:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              FSSAI Updates
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">FSSAI UPDATES</span>
            </p>
          </div>
        </div>
      </section>

      {/* Updates List */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading updates...</div>
          </div>
        ) : updates.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600">No FSSAI updates available</div>
          </div>
        ) : (
          <div className="grid gap-6 max-w-4xl mx-auto">
            {updates.map((update) => (
              <div
                key={update.id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                  </div>

                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {update.title}
                    </h3>

                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(update.update_date).toLocaleDateString()}
                      </div>
                      {update.category && (
                        <span className="px-2 py-1 bg-purple-100 text-purple-600 rounded-lg text-xs font-medium">
                          {update.category}
                        </span>
                      )}
                    </div>

                    <p className="text-gray-600 mb-4 line-clamp-3">
                      {update.description}
                    </p>

                    {update.official_link && (
                      <a
                        href={update.official_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium"
                      >
                        Read More
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default FSSAIUpdates
