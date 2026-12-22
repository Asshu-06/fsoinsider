import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Eye, EyeOff, X, BookOpen } from 'lucide-react'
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
  const [formData, setFormData] = useState({
    category_id: '',
    title: '',
    description: '',
    price: '',
    image_url: '',
    published: false,
    students_count: '0',
    duration_hours: '0',
    last_updated_date: new Date().toISOString().slice(0, 10),
    about_course: '',
    what_you_learn: '',
    requirements: '',
    course_includes: ''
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

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const courseData = {
        ...formData,
        price: parseFloat(formData.price) || 0,
        category_id: formData.category_id || null,
        students_count: parseInt(formData.students_count, 10) || 0,
        duration_hours: parseFloat(formData.duration_hours) || 0,
        last_updated_date: formData.last_updated_date || new Date().toISOString().slice(0, 10),
        what_you_learn: formData.what_you_learn.split('\n').map(item => item.trim()).filter(Boolean),
        requirements: formData.requirements.split('\n').map(item => item.trim()).filter(Boolean),
        course_includes: formData.course_includes.split('\n').map(item => item.trim()).filter(Boolean)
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
        students_count: '0',
        duration_hours: '0',
        last_updated_date: new Date().toISOString().slice(0, 10),
        about_course: '',
        what_you_learn: '',
        requirements: '',
        course_includes: ''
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
      students_count: course.students_count?.toString() || '0',
      duration_hours: course.duration_hours?.toString() || '0',
      last_updated_date: course.last_updated_date || new Date().toISOString().slice(0, 10),
      about_course: course.about_course || '',
      what_you_learn: Array.isArray(course.what_you_learn) ? course.what_you_learn.join('\n') : '',
      requirements: Array.isArray(course.requirements) ? course.requirements.join('\n') : '',
      course_includes: Array.isArray(course.course_includes) ? course.course_includes.join('\n') : ''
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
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
              published: false,
              students_count: '0',
              duration_hours: '0',
              last_updated_date: new Date().toISOString().slice(0, 10),
              about_course: '',
              what_you_learn: '',
              requirements: '',
              course_includes: ''
            })
            setShowModal(true)
          }}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          Add New Course
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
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
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <Search className="w-5 h-5" />
            Search
          </button>
        </div>
      </div>

      {/* Courses Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[760px]">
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
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[calc(100dvh-2rem)] flex flex-col">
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
            <div className="overflow-y-auto flex-1 min-h-0 px-5 py-4">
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

                  <div className="border-t pt-3 space-y-3">
                    <h3 className="text-sm font-semibold text-gray-800">Student-facing course details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Number of Students</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={formData.students_count}
                          onChange={(e) => setFormData({ ...formData, students_count: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="e.g. 125"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Total Hours</label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={formData.duration_hours}
                          onChange={(e) => setFormData({ ...formData, duration_hours: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                          placeholder="e.g. 12"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Last Updated</label>
                        <input
                          type="date"
                          value={formData.last_updated_date}
                          onChange={(e) => setFormData({ ...formData, last_updated_date: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">About This Course</label>
                      <textarea
                        value={formData.about_course}
                        onChange={(e) => setFormData({ ...formData, about_course: e.target.value })}
                        rows="3"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="Describe the course for students"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">What You’ll Learn</label>
                      <textarea
                        value={formData.what_you_learn}
                        onChange={(e) => setFormData({ ...formData, what_you_learn: e.target.value })}
                        rows="3"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="Enter one learning outcome per line"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Requirements</label>
                      <textarea
                        value={formData.requirements}
                        onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                        rows="2"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="Enter one requirement per line"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">This Course Includes</label>
                      <textarea
                        value={formData.course_includes}
                        onChange={(e) => setFormData({ ...formData, course_includes: e.target.value })}
                        rows="2"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="Enter one included item per line"
                      />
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
