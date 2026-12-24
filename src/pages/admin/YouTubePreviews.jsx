import { useState, useEffect, useCallback } from 'react'
import { Video, Plus, X, Edit, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const YouTubePreviews = () => {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingVideo, setEditingVideo] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    video_url: '',
    description: '',
    published: true
  })

  const fetchVideos = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('youtube_previews')
        .select('id, title, video_url, description, published, created_at')
        .order('created_at', { ascending: false })

      if (error) throw error
      setVideos(data || [])
    } catch (error) {
      console.error('Error fetching videos:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchVideos, 0)
    return () => window.clearTimeout(timer)
  }, [fetchVideos])

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      if (editingVideo) {
        const { error } = await supabase
          .from('youtube_previews')
          .update(formData)
          .eq('id', editingVideo.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('youtube_previews')
          .insert([formData])

        if (error) throw error
      }

      setShowModal(false)
      setEditingVideo(null)
      setFormData({ title: '', video_url: '', description: '', published: true })
      fetchVideos()
      showToast.success(editingVideo ? 'Video updated successfully!' : 'Video added successfully!')
    } catch (error) {
      console.error('Error saving video:', error)
      showToast.error(`Error saving video: ${error.message}`)
    }
  }

  const handleEdit = (video) => {
    setEditingVideo(video)
    setFormData({
      title: video.title,
      video_url: video.video_url,
      description: video.description || '',
      published: video.published !== undefined ? video.published : true
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this video?')) return

    try {
      const { error } = await supabase
        .from('youtube_previews')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchVideos()
      showToast.success('Video deleted successfully!')
    } catch (error) {
      console.error('Error deleting video:', error)
      showToast.error('Error deleting video')
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">YouTube Previews</h1>
          <p className="text-gray-600">Manage YouTube video previews for courses</p>
        </div>
        <button
          onClick={() => {
            setEditingVideo(null)
            setFormData({ title: '', video_url: '', description: '', published: true })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          Add Video
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <div className="text-gray-600">Loading videos...</div>
        </div>
      ) : videos.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No videos yet</h3>
          <p className="text-gray-600 mb-4">
            Click "Add Video" to create your first YouTube preview
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <div key={video.id} className="bg-white rounded-lg shadow hover:shadow-lg transition overflow-hidden">
              <div className="aspect-video bg-gray-200">
                <iframe
                  src={`https://www.youtube.com/embed/${video.video_url.split('v=')[1]?.split('&')[0] || video.video_url.split('/').pop()}`}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
              <div className="p-4">
                <h3 className="font-bold text-gray-900 mb-2 line-clamp-1">{video.title}</h3>
                {video.description && (
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{video.description}</p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(video)}
                    className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition flex items-center justify-center gap-1"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(video.id)}
                    className="flex-1 px-3 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 transition flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Video Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingVideo ? 'Edit Video' : 'Add YouTube Video'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Video Title *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter video title"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    YouTube URL *
                  </label>
                  <input
                    type="url"
                    value={formData.video_url}
                    onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter description"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.published}
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                      className="w-4 h-4 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
                    />
                    <span className="text-gray-700 font-medium">Publish this video</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  {editingVideo ? 'Update' : 'Add Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default YouTubePreviews
