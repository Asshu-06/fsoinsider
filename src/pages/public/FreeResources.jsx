import { useState, useEffect } from 'react'
import { Search, FileText, Eye, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import PDFPreview from '../../components/PDFPreview'

const FreeResources = () => {
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedResource, setSelectedResource] = useState(null)
  const [showPDFPreview, setShowPDFPreview] = useState(false)

  useEffect(() => {
    fetchResources()
  }, [])

  const fetchResources = async () => {
    try {
      const { data, error } = await supabase
        .from('free_resources')
        .select('*')
        .eq('visible', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setResources(data || [])
    } catch (error) {
      console.error('Error fetching resources:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchResources()
      return
    }

    try {
      const { data, error } = await supabase
        .from('free_resources')
        .select('*')
        .eq('visible', true)
        .ilike('title', `%${searchQuery}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      setResources(data || [])
    } catch (error) {
      console.error('Error searching resources:', error)
    }
  }

  const handleViewResource = (resource) => {
    setSelectedResource(resource)
    setShowPDFPreview(true)
  }

  const handleDownloadResource = async (resource) => {
    try {
      const response = await fetch(resource.file_url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = resource.title || 'resource.pdf'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading resource:', error)
      alert('Failed to download resource. Please try again.')
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl font-bold mb-4">Free Resources</h1>
          <p className="text-xl text-purple-100">
            Access our collection of free study materials and resources
          </p>
        </div>
      </section>

      {/* Search Bar */}
      <section className="container mx-auto px-4 -mt-6">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search free resources..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition flex items-center gap-2"
            >
              <Search className="w-5 h-5" />
              Search
            </button>
          </div>
        </div>
      </section>

      {/* Resources Grid */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center text-gray-600">Loading resources...</div>
        ) : resources.length === 0 ? (
          <div className="text-center text-gray-600">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-xl">No resources found</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resources.map((resource) => (
              <div
                key={resource.id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
              >
                {/* Thumbnail Image */}
                {resource.thumbnail_url && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={resource.thumbnail_url}
                      alt={resource.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {resource.title}
                      </h3>
                      {resource.description && (
                        <p className="text-gray-600 text-sm line-clamp-3">
                          {resource.description}
                        </p>
                      )}
                    </div>
                    <span className="ml-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                      {resource.resource_type.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t gap-2">
                    <span className="text-sm text-gray-500">
                      {formatDate(resource.created_at)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleViewResource(resource)}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                      <button
                        onClick={() => handleDownloadResource(resource)}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Download</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PDF Preview Modal */}
      {selectedResource && selectedResource.file_url && (
        <PDFPreview
          pdfUrl={selectedResource.file_url}
          isOpen={showPDFPreview}
          onClose={() => {
            setShowPDFPreview(false)
            setSelectedResource(null)
          }}
          previewMode="full"
          allowDownload={true}
          fileName={selectedResource.title || 'resource.pdf'}
        />
      )}
    </div>
  )
}

export default FreeResources
