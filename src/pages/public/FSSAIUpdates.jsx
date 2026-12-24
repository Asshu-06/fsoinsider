import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, ArrowRight, X, ExternalLink, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import SafeHtml from '../../components/SafeHtml'

const getImageUrl = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== 'string') return ''
  const value = imageUrl.trim()
  if (/^https?:\/\//i.test(value)) return value

  const storagePath = value.replace(/^\/+/, '').match(/^(?:storage\/v1\/object\/public\/)?fssai\/(.+)$/i)
  if (storagePath) {
    return supabase.storage.from('fssai').getPublicUrl(storagePath[1]).data.publicUrl
  }

  return `/${value.replace(/^\/+/, '')}`
}

const FSSAIUpdates = () => {
  const [updates, setUpdates] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUpdate, setSelectedUpdate] = useState(null)

  const fetchUpdates = useCallback(async () => {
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
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchUpdates, 0)
    return () => window.clearTimeout(timer)
  }, [fetchUpdates])

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <section className="bg-navy py-8 md:py-12">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="text-center">
            <h1 className="text-[24px] md:text-[28px] lg:text-[32px] font-heading font-bold text-white mb-2">
              FSSAI Updates
            </h1>
            <p className="text-[13px] md:text-[14px] text-gray-300 font-body">
              <Link to="/" className="hover:text-golden transition">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-golden font-medium">FSSAI UPDATES</span>
            </p>
          </div>
        </div>
      </section>

      {/* Updates List */}
      <section className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px] py-6 md:py-10">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">Loading updates...</div>
          </div>
        ) : updates.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">No FSSAI updates available</div>
          </div>
        ) : (
          <div className="grid gap-4 md:gap-5 max-w-4xl mx-auto">
            {updates.map((update) => (
              <div
                key={update.id}
                onClick={() => setSelectedUpdate(update)}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition p-4 md:p-5 cursor-pointer border border-[#E2E8F0]"
              >
                <div className="flex items-start gap-3 md:gap-4">
                  {update.image_url ? (
                    <div className="flex-shrink-0">
                      <div className="relative aspect-video w-20 md:w-24 overflow-hidden rounded-lg bg-gray-100">
                        <img
                          src={getImageUrl(update.image_url)}
                          alt={update.title}
                          className="w-full h-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none'
                            event.currentTarget.nextElementSibling?.classList.remove('hidden')
                          }}
                        />
                        <div className="hidden absolute inset-0 items-center justify-center bg-gray-100">
                          <FileText className="w-6 h-6 text-gray-400" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 md:w-12 md:h-12 bg-teal rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 md:w-6 md:h-6 text-white" />
                      </div>
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-2 leading-tight">
                      {update.title}
                    </h3>

                    <div className="flex items-center gap-3 md:gap-4 text-[12px] md:text-[13px] text-gray-500 mb-2 font-body">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 md:w-4 md:h-4" />
                        {new Date(update.update_date).toLocaleDateString()}
                      </div>
                      {update.pdf_url && (
                        <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded text-[11px] md:text-[12px] font-semibold">
                          PDF Available
                        </span>
                      )}
                    </div>

                    <SafeHtml
                      content={update.description}
                      className="text-[13px] md:text-[14px] text-gray-600 font-body mb-3 line-clamp-2 md:line-clamp-3 leading-snug [&_p]:m-0"
                    />

                    <div className="inline-flex items-center gap-2 text-teal hover:text-teal/90 font-semibold text-[13px] md:text-[14px] font-body">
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
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-[#E2E8F0] px-4 md:px-6 py-4 flex items-center justify-between rounded-t-xl">
              <h2 className="text-[18px] md:text-[20px] lg:text-[22px] font-heading font-bold text-navy pr-8">{selectedUpdate.title}</h2>
              <button
                onClick={() => setSelectedUpdate(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition flex-shrink-0"
              >
                <X className="w-5 h-5 md:w-6 md:h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 md:p-6">
              <div className="flex items-center gap-4 text-[12px] md:text-[13px] text-gray-500 mb-4 md:mb-6 font-body">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(selectedUpdate.update_date).toLocaleDateString()}
                </div>
              </div>

              {/* Image */}
              {selectedUpdate.image_url && (
                <div className="mb-4 md:mb-6">
                  <div className="relative aspect-video overflow-hidden rounded-lg shadow-lg bg-gray-100">
                    <img
                      src={getImageUrl(selectedUpdate.image_url)}
                      alt={selectedUpdate.title}
                      className="w-full h-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                        event.currentTarget.nextElementSibling?.classList.remove('hidden')
                      }}
                    />
                    <div className="hidden absolute inset-0 items-center justify-center bg-gray-100">
                      <FileText className="w-12 h-12 text-gray-400" />
                    </div>
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="mb-4 md:mb-6">
                <SafeHtml
                  content={selectedUpdate.description}
                  className="text-[14px] md:text-[15px] lg:text-[16px] text-gray-700 font-body leading-relaxed"
                />
              </div>

              {/* PDF Preview/Download */}
              {selectedUpdate.pdf_url && (
                <div className="bg-[#F8FAFC] rounded-lg p-4 md:p-6 mb-4 md:mb-6 border border-[#E2E8F0]">
                  <h3 className="font-heading font-bold text-navy mb-3 md:mb-4 flex items-center gap-2 text-[15px] md:text-[16px]">
                    <FileText className="w-5 h-5 text-red-600" />
                    PDF Document
                  </h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href={selectedUpdate.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold text-[13px] md:text-[14px] font-body"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open PDF
                    </a>
                    <a
                      href={selectedUpdate.pdf_url}
                      download
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold text-[13px] md:text-[14px] font-body"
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
                    className="inline-flex items-center gap-2 text-teal hover:text-teal/90 font-semibold text-[13px] md:text-[14px] font-body"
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
