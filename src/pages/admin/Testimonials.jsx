import { useState, useEffect } from 'react'
import { MessageSquare, Plus, X, Edit, Trash2, Star } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const Testimonials = () => {
  const [testimonials, setTestimonials] = useState([])
  const [loading, setLoading] = useState(true)
  const pendingFeedbackCount = testimonials.filter((testimonial) => !testimonial.published).length
  const sortedTestimonials = [...testimonials].sort((a, b) => {
    if (Boolean(a.published) !== Boolean(b.published)) return a.published ? 1 : -1
    return new Date(b.created_at || 0) - new Date(a.created_at || 0)
  })
  const [showModal, setShowModal] = useState(false)
  const [editingTestimonial, setEditingTestimonial] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    content: '',
    rating: 5,
    published: true
  })

  useEffect(() => {
    fetchTestimonials()
  }, [])

  const fetchTestimonials = async () => {
    try {
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setTestimonials(data || [])
      window.dispatchEvent(new CustomEvent('admin:testimonials-updated'))
    } catch (error) {
      console.error('Error fetching testimonials:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      if (editingTestimonial) {
        const { error } = await supabase
          .from('testimonials')
          .update(formData)
          .eq('id', editingTestimonial.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('testimonials')
          .insert([formData])

        if (error) throw error
      }

      setShowModal(false)
      setEditingTestimonial(null)
      setFormData({ name: '', role: '', content: '', rating: 5, published: true })
      fetchTestimonials()
      showToast.success(editingTestimonial ? 'Testimonial updated successfully!' : 'Testimonial added successfully!')
    } catch (error) {
      console.error('Error saving testimonial:', error)
      showToast.error(`Error saving testimonial: ${error.message}`)
    }
  }

  const handleEdit = (testimonial) => {
    setEditingTestimonial(testimonial)
    setFormData({
      name: testimonial.name,
      role: testimonial.role,
      content: testimonial.content,
      rating: testimonial.rating,
      published: testimonial.published !== undefined ? testimonial.published : true
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this testimonial?')) return

    try {
      const { error } = await supabase
        .from('testimonials')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchTestimonials()
      showToast.success('Testimonial deleted successfully!')
    } catch (error) {
      console.error('Error deleting testimonial:', error)
      showToast.error('Error deleting testimonial')
    }
  }

  const handleTogglePublished = async (testimonial) => {
    const nextPublished = !testimonial.published
    try {
      const { error } = await supabase
        .from('testimonials')
        .update({ published: nextPublished })
        .eq('id', testimonial.id)

      if (error) throw error
      await fetchTestimonials()
      showToast.success(nextPublished ? 'Feedback approved and published on the homepage.' : 'Feedback hidden from the homepage.')
    } catch (error) {
      console.error('Error changing testimonial approval:', error)
      showToast.error(`Could not update approval: ${error.message}`)
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Testimonials</h1>
          <p className="text-gray-600">Review feedback submissions and approve the testimonials shown on the homepage.</p>
        </div>
        <button
          onClick={() => {
            setEditingTestimonial(null)
            setFormData({ name: '', role: '', content: '', rating: 5, published: true })
            setShowModal(true)
          }}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Testimonial
        </button>
      </div>

      {!loading && pendingFeedbackCount > 0 && (
        <div role="status" className="mb-6 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 shadow-sm">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <MessageSquare className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-amber-950">New feedback needs your review</p>
            <p className="text-sm text-amber-800">Pending submissions appear first below. Approve them here to show them on the homepage.</p>
          </div>
          <span className="flex h-9 min-w-9 flex-shrink-0 items-center justify-center rounded-full bg-amber-600 px-2 text-sm font-bold text-white" aria-label={`${pendingFeedbackCount} submissions awaiting review`}>
            {pendingFeedbackCount}
          </span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <div className="text-gray-600">Loading testimonials...</div>
        </div>
      ) : testimonials.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No testimonials yet</h3>
          <p className="text-gray-600 mb-4">
            Click "Add Testimonial" to create your first testimonial
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedTestimonials.map((testimonial) => (
            <div key={testimonial.id} className="bg-white rounded-lg shadow hover:shadow-lg transition p-6">
              <div className="flex items-center gap-1 mb-3">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < testimonial.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                    }`}
                  />
                ))}
                <span className={`ml-auto rounded-full px-2.5 py-1 text-xs font-semibold ${testimonial.published ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'}`}>
                  {testimonial.published ? 'Approved · Live' : 'NEW · Pending review'}
                </span>
              </div>
              <p className="text-gray-600 mb-4 line-clamp-3">{testimonial.content}</p>
              <div className="border-t pt-4">
                <p className="font-semibold text-gray-900">{testimonial.name}</p>
                <p className="text-sm text-gray-600">{testimonial.role}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => handleTogglePublished(testimonial)}
                  className={`flex-1 rounded px-3 py-2 text-sm font-semibold transition ${testimonial.published ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-green-600 text-white hover:bg-green-700'}`}
                >
                  {testimonial.published ? 'Unpublish' : 'Approve & Publish'}
                </button>
                <button
                  onClick={() => handleEdit(testimonial)}
                  className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition flex items-center justify-center gap-1"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(testimonial.id)}
                  className="flex-1 px-3 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 transition flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Testimonial Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md m-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingTestimonial ? 'Edit Testimonial' : 'Add Testimonial'}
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
                    Student Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter student name"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Role/Designation *
                  </label>
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    required
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g., FSO Qualified 2024"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Testimonial *
                  </label>
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    required
                    rows="4"
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Enter testimonial text"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Rating *
                  </label>
                  <select
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value={5}>5 Stars</option>
                    <option value={4}>4 Stars</option>
                    <option value={3}>3 Stars</option>
                    <option value={2}>2 Stars</option>
                    <option value={1}>1 Star</option>
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.published}
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                      className="w-4 h-4 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
                    />
                    <span className="text-gray-700 font-medium">Publish this testimonial</span>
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
                  {editingTestimonial ? 'Update' : 'Add Testimonial'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Testimonials
