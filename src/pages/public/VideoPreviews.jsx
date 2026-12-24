import { useState, useEffect, useCallback } from 'react'
import { Video, PlayCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const VideoPreviews = () => {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const fetchVideos = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_previews')
        .select('id, title, video_url, description, published, created_at')
        .eq('published', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setVideos(data || [])
    } catch (error) {
      console.error('Error fetching videos:', error)
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchVideos, 0)
    return () => window.clearTimeout(timer)
  }, [fetchVideos])

  const getVideoId = (url) => {
    // Extract video ID from various YouTube URL formats
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    return (match && match[2].length === 11) ? match[2] : null
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Video className="w-12 h-12" />
            <h1 className="text-4xl md:text-5xl font-bold">Video Previews</h1>
          </div>
          <p className="text-xl text-center text-purple-100 max-w-3xl mx-auto">
            Watch free course previews and get a glimpse of our comprehensive FSO exam preparation content
          </p>
        </div>
      </div>

      {/* Videos Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-600 text-lg">Loading videos...</p>
            </div>
          </div>
        ) : loadError ? (
          <div className="text-center py-20">
            <Video className="w-24 h-24 text-gray-400 mx-auto mb-6" />
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">Video previews are temporarily unavailable</h3>
            <p className="text-gray-600">Please try again later.</p>
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-20">
            <Video className="w-24 h-24 text-gray-400 mx-auto mb-6" />
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">No Videos Available</h3>
            <p className="text-gray-600 text-lg">
              Check back soon for new video previews!
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {videos.map((video) => {
              const videoId = getVideoId(video.video_url)
              return (
                <div 
                  key={video.id} 
                  className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group"
                >
                  {/* Video Thumbnail with Play Button Overlay */}
                  <div className="relative aspect-video bg-gray-900">
                    {videoId ? (
                      <>
                        <iframe
                          src={`https://www.youtube.com/embed/${videoId}`}
                          className="w-full h-full"
                          allowFullScreen
                          title={video.title}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                          <PlayCircle className="w-16 h-16 text-white" />
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Video className="w-16 h-16 text-gray-600" />
                      </div>
                    )}
                  </div>

                  {/* Video Info */}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-purple-600 transition-colors">
                      {video.title}
                    </h3>
                    {video.description && (
                      <p className="text-gray-600 line-clamp-3 mb-4">
                        {video.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-4 border-t">
                      <span className="text-sm text-gray-500">
                        {new Date(video.created_at).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                      <a
                        href={video.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition text-sm font-medium"
                      >
                        <PlayCircle className="w-4 h-4" />
                        Watch on YouTube
                      </a>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Call to Action */}
      {videos.length > 0 && (
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-16 mt-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Start Your FSO Journey?
            </h2>
            <p className="text-xl text-purple-100 mb-8">
              Explore our complete courses and study materials designed to help you succeed
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/courses"
                className="px-8 py-3 bg-white text-purple-600 rounded-lg hover:bg-gray-100 transition font-semibold text-lg"
              >
                Browse Courses
              </a>
              <a
                href="/examinations"
                className="px-8 py-3 border-2 border-white text-white rounded-lg hover:bg-white hover:text-purple-600 transition font-semibold text-lg"
              >
                Take Mock Tests
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default VideoPreviews
