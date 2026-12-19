import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Upload, Eye, EyeOff, X, Video, BookOpen } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

const Courses = () => {
  const navigate = useNavigate()
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [uploadingVideoThumbnail, setUploadingVideoThumbnail] = useState(false)
  const [formData, setFormData] = useState({
    category_id: '',
    title: '',
    description: '',
    price: '',
    image_url: '',
    published: false,
    video_url: '',
    video_duration: '',
    video_thumbnail_url: '',
    is_paid: true,
    preview_video_url: ''
  })

  useEffect(() => {
    fetchCourses()
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('course_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchCourses = async () => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select(`
          *,
          course_categories(name)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setCourses(data || [])
    } catch (error) {
      console.error('Error fetching courses:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchCourses()
      return
    }

    try {
      const { data, error } = await supabase
        .from('courses')
        .select(`
          *,
          course_categories(name)
        `)
        .ilike('title', `%${searchQuery}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      setCourses(data || [])
    } catch (error) {
      console.error('Error searching courses:', error)
    }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setUploadingImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `courses/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('courses')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('courses')
        .getPublicUrl(filePath)

      setFormData({ ...formData, image_url: publicUrl })
    } catch (error) {
      console.error('Error uploading image:', error)
      alert('Error uploading image')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('video/')) {
      alert('Please select a video file')
      return
    }

    // Check file size (warn if > 50MB on free tier)
    const fileSizeMB = file.size / (1024 * 1024)
    if (fileSizeMB > 50) {
      const proceed = confirm(
        `Video size is ${fileSizeMB.toFixed(2)}MB. Large files may fail on free tier (50MB limit). ` +
        `Consider upgrading to Supabase Pro or compress the video. Continue anyway?`
      )
      if (!proceed) {
        e.target.value = '' // Reset file input
        return
      }
    }

    setUploadingVideo(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `video_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `courses/${fileName}`

      // Use resumable upload for better reliability with large files
      const { data, error: uploadError } = await supabase.storage
        .from('courses')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          duplex: 'half' // Required for streaming
        })

      if (uploadError) {
        // Provide more specific error messages
        if (uploadError.message?.includes('The object exceeded the maximum allowed size')) {
          throw new Error('Video file is too large. Maximum size is 50MB on free tier. Please compress your video or upgrade to Supabase Pro.')
        } else if (uploadError.message?.includes('Bucket not found')) {
          throw new Error('Storage bucket "courses" does not exist. Please create it in Supabase Dashboard -> Storage.')
        }
        throw uploadError
      }

      const { data: { publicUrl } } = supabase.storage
        .from('courses')
        .getPublicUrl(filePath)

      setFormData({ ...formData, video_url: publicUrl })
      alert('Video uploaded successfully!')
    } catch (error) {
      console.error('Error uploading video:', error)
      alert('Error uploading video: ' + (error.message || 'Unknown error'))
      e.target.value = '' // Reset file input on error
    } finally {
      setUploadingVideo(false)
    }
  }

  const handleVideoThumbnailUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }

    setUploadingVideoThumbnail(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `thumbnail_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `courses/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('courses')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('courses')
        .getPublicUrl(filePath)

      setFormData({ ...formData, video_thumbnail_url: publicUrl })
      alert('Thumbnail uploaded successfully!')
    } catch (error) {
      console.error('Error uploading thumbnail:', error)
      alert('Error uploading thumbnail: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingVideoThumbnail(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const courseData = {
        ...formData,
        price: parseFloat(formData.price) || 0,
        category_id: formData.category_id || null,
        video_duration: parseInt(formData.video_duration) || null,
        is_paid: formData.is_paid
      }

      if (editingCourse) {
        const { error } = await supabase
          .from('courses')
          .update(courseData)
          .eq('id', editingCourse.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('courses')
          .insert([courseData])

        if (error) throw error
      }

      setShowModal(false)
      setEditingCourse(null)
      setFormData({
        category_id: '',
        title: '',
        description: '',
        price: '',
        image_url: '',
        published: false,
        video_url: '',
        video_duration: '',
        video_thumbnail_url: '',
        is_paid: true,
        preview_video_url: ''
      })
      fetchCourses()
    } catch (error) {
      console.error('Error saving course:', error)
      alert('Error saving course')
    }
  }

  const handleEdit = (course) => {
    setEditingCourse(course)
    setFormData({
      category_id: course.category_id || '',
      title: course.title,
      description: course.description || '',
      price: course.price.toString(),
      image_url: course.image_url || '',
      published: course.published,
      video_url: course.video_url || '',
      video_duration: course.video_duration?.toString() || '',
      video_thumbnail_url: course.video_thumbnail_url || '',
      is_paid: course.is_paid !== undefined ? course.is_paid : true,
      preview_video_url: course.preview_video_url || ''
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this course?')) return

    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchCourses()
    } catch (error) {
      console.error('Error deleting course:', error)
      alert('Error deleting course')
    }
  }

  const togglePublish = async (course) => {
    try {
      const { error } = await supabase
        .from('courses')
        .update({ published: !course.published })
        .eq('id', course.id)

      if (error) throw error
      fetchCourses()
    } catch (error) {
      console.error('Error updating course:', error)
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
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Courses</h1>
        <button
          onClick={() => {
            setEditingCourse(null)
            setFormData({
              category_id: '',
              title: '',
              description: '',
              price: '',
              image_url: '',
              published: false
            })
            setShowModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Add New Course
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
          >
            <Search className="w-5 h-5" />
            Search
          </button>
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Image
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Created
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : courses.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  No courses found
                </td>
              </tr>
            ) : (
              courses.map((course) => (
                <tr key={course.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    {course.image_url ? (
                      <img
                        src={course.image_url}
                        alt={course.title}
                        className="w-16 h-16 object-cover rounded"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center text-gray-400">
                        No Image
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{course.title}</div>
                    <div className="text-sm text-gray-500 line-clamp-1">
                      {course.description}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {course.course_categories?.name || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-900 font-medium">
                    ₹{course.price.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => togglePublish(course)}
                      className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                        course.published
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {course.published ? (
                        <>
                          <Eye className="w-4 h-4" />
                          Published
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4" />
                          Draft
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {formatDate(course.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => navigate(`/admin/courses/${course.id}/content`)}
                      className="text-green-600 hover:text-green-900 mr-3"
                      title="Manage Course Content"
                    >
                      <BookOpen className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => navigate(`/admin/courses/${course.id}/videos`)}
                      className="text-purple-600 hover:text-purple-900 mr-3"
                      title="Manage Videos"
                    >
                      <Video className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleEdit(course)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(course.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b flex-shrink-0">
              <h2 className="text-base font-bold text-gray-900">
                {editingCourse ? 'Edit Course' : 'Add New Course'}
              </h2>
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditingCourse(null) }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1 px-5 py-4">
              <form onSubmit={handleSubmit} id="course-form">
                <div className="space-y-3">
                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Course Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Enter course title"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Category</label>
                    <select
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    >
                      <option value="">Select Category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Enter course description"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Price (₹) *</label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      required
                      min="0"
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Enter price"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Course Image</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                    />
                    {uploadingImage && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                    {formData.image_url && (
                      <img src={formData.image_url} alt="Preview" className="mt-2 w-20 h-20 object-cover rounded" />
                    )}
                  </div>

                  {/* Video Section */}
                  <div className="border-t pt-3">
                    <h3 className="font-semibold text-gray-800 mb-2 text-sm">🎥 Course Video</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Course Video</label>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleVideoUpload}
                          disabled={uploadingVideo}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                        />
                        {uploadingVideo && <p className="text-xs text-gray-500 mt-1">Uploading video...</p>}
                        {formData.video_url && <p className="text-xs text-green-600 mt-1">✓ Video uploaded</p>}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-gray-700 font-medium mb-1 text-sm">Duration (seconds)</label>
                          <input
                            type="number"
                            value={formData.video_duration}
                            onChange={(e) => setFormData({ ...formData, video_duration: e.target.value })}
                            min="0"
                            placeholder="e.g., 1800"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                          />
                        </div>
                        <div className="flex items-center gap-2 mt-5">
                          <input
                            type="checkbox"
                            id="is_paid"
                            checked={formData.is_paid}
                            onChange={(e) => setFormData({ ...formData, is_paid: e.target.checked })}
                            className="w-4 h-4 text-blue-600 rounded"
                          />
                          <label htmlFor="is_paid" className="text-gray-700 text-sm">Paid Video</label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Video Thumbnail</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleVideoThumbnailUpload}
                          disabled={uploadingVideoThumbnail}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                        />
                        {uploadingVideoThumbnail && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                        {formData.video_thumbnail_url && (
                          <img src={formData.video_thumbnail_url} alt="Thumbnail" className="mt-2 w-24 h-14 object-cover rounded" />
                        )}
                      </div>

                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Preview Video URL (Optional)</label>
                        <input
                          type="url"
                          value={formData.preview_video_url}
                          onChange={(e) => setFormData({ ...formData, preview_video_url: e.target.value })}
                          placeholder="https://youtube.com/watch?v=..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t pt-3">
                    <input
                      type="checkbox"
                      id="published"
                      checked={formData.published}
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <label htmlFor="published" className="text-gray-700 text-sm font-medium">Publish this course</label>
                  </div>
                </div>
              </form>
            </div>

            {/* Fixed Footer */}
            <div className="flex gap-3 px-5 py-3 border-t flex-shrink-0">
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditingCourse(null) }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="course-form"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
              >
                {editingCourse ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Courses
