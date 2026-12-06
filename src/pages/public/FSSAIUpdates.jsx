import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, ArrowRight, X, ExternalLink, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const FSSAIUpdates = () => {
  const [updates, setUpdates] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUpdate, setSelectedUpdate] = useState(null)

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
                onClick={() => setSelectedUpdate(update)}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition p-6 cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  {update.image_url ? (
                    <div className="flex-shrink-0">
                      <img
                        src={update.image_url}
                        alt={update.title}
                        className="w-24 h-24 object-cover rounded-lg"
                      />
                    </div>
                  ) : (
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  )}

                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {update.title}
                    </h3>

                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(update.update_date).toLocaleDateString()}
                      </div>
                      {update.pdf_url && (
                        <span className="px-2 py-1 bg-red-100 text-red-600 rounded-lg text-xs font-medium">
                          PDF Available
                        </span>
                      )}
                    </div>

                    <p className="text-gray-600 mb-4 line-clamp-3">
                      {update.description}
                    </p>

                    <div className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium">
                      View Details
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Detail Modal */}
      {selectedUpdate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{selectedUpdate.title}</h2>
              <button
                onClick={() => setSelectedUpdate(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              <div className="flex items-center gap-4 text-sm text-gray-500 mb-6">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(selectedUpdate.update_date).toLocaleDateString()}
                </div>
              </div>

              {/* Image */}
              {selectedUpdate.image_url && (
                <div className="mb-6">
                  <img
                    src={selectedUpdate.image_url}
                    alt={selectedUpdate.title}
                    className="w-full rounded-lg shadow-lg"
                  />
                </div>
              )}

              {/* Description */}
              <div className="prose max-w-none mb-6">
                <p className="text-gray-700 text-lg">{selectedUpdate.description}</p>
              </div>

              {/* PDF Preview/Download */}
              {selectedUpdate.pdf_url && (
                <div className="bg-gray-50 rounded-lg p-6 mb-6">
                  <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-600" />
                    PDF Document
                  </h3>
                  <div className="flex gap-3">
                    <a
                      href={selectedUpdate.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open PDF
                    </a>
                    <a
                      href={selectedUpdate.pdf_url}
                      download
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                    >
                      <Download className="w-4 h-4" />
                      Download PDF
                    </a>
                  </div>
                </div>
              )}

              {/* Official Link */}
              {selectedUpdate.official_link && (
                <div>
                  <a
                    href={selectedUpdate.official_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Visit Official Link
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FSSAIUpdates
