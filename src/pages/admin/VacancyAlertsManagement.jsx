import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Upload, Eye, EyeOff, ExternalLink } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { preparePublicPdfUpload } from '../../utils/publicPdfUpload'

const VacancyAlertsManagement = () => {
  const [vacancies, setVacancies] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingVacancy, setEditingVacancy] = useState(null)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    organization: '',
    location: '',
    qualification: '',
    last_date: '',
    notification_pdf_url: '',
    application_link: '',
    published: false
  })

  useEffect(() => {
    fetchVacancies()
  }, [])

  const fetchVacancies = async () => {
    try {
      const { data, error } = await supabase
        .from('vacancy_alerts')
        .select('*')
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
        .or(`title.ilike.%${searchQuery}%,organization.ilike.%${searchQuery}%,location.ilike.%${searchQuery}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      setVacancies(data || [])
    } catch (error) {
      console.error('Error searching vacancies:', error)
    }
  }

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setUploadingPdf(true)
    try {
      const normalizedFile = await preparePublicPdfUpload(file)
      const fileExt = normalizedFile.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('vacancy_alerts')
        .upload(filePath, normalizedFile, { contentType: 'application/pdf' })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('vacancy_alerts')
        .getPublicUrl(filePath)

      setFormData({ ...formData, notification_pdf_url: publicUrl })
    } catch (error) {
      console.error('Error uploading PDF:', error)
      alert(`Error uploading PDF: ${error.message}`)
    } finally {
      setUploadingPdf(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      if (editingVacancy) {
        const { error } = await supabase
          .from('vacancy_alerts')
          .update(formData)
          .eq('id', editingVacancy.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('vacancy_alerts')
          .insert([formData])

        if (error) throw error
      }

      setShowModal(false)
      setEditingVacancy(null)
      setFormData({
        title: '',
        description: '',
        organization: '',
        location: '',
        qualification: '',
        last_date: '',
        notification_pdf_url: '',
        application_link: '',
        published: false
      })
      fetchVacancies()
    } catch (error) {
      console.error('Error saving vacancy:', error)
      alert('Error saving vacancy')
    }
  }

  const handleEdit = (vacancy) => {
    setEditingVacancy(vacancy)
    setFormData({
      title: vacancy.title,
      description: vacancy.description || '',
      organization: vacancy.organization,
      location: vacancy.location,
      qualification: vacancy.qualification,
      last_date: vacancy.last_date,
      notification_pdf_url: vacancy.notification_pdf_url || '',
      application_link: vacancy.application_link || '',
      published: vacancy.published
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this vacancy?')) return

    try {
      const { error } = await supabase
        .from('vacancy_alerts')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchVacancies()
    } catch (error) {
      console.error('Error deleting vacancy:', error)
      alert('Error deleting vacancy')
    }
  }

  const togglePublish = async (vacancy) => {
    try {
      const { error } = await supabase
        .from('vacancy_alerts')
        .update({ published: !vacancy.published })
        .eq('id', vacancy.id)

      if (error) throw error
      fetchVacancies()
    } catch (error) {
      console.error('Error updating vacancy:', error)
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
        <h1 className="text-2xl font-bold text-gray-900">Vacancy Alerts</h1>
        <button
          onClick={() => {
            setEditingVacancy(null)
            setFormData({
              title: '',
              description: '',
              organization: '',
              location: '',
              qualification: '',
              last_date: '',
              notification_pdf_url: '',
              application_link: '',
              published: false
            })
            setShowModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Add New Vacancy
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search vacancies..."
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

      {/* Vacancies Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Organization
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Location
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : vacancies.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                  No vacancies found
                </td>
              </tr>
            ) : (
              vacancies.map((vacancy) => (
                <tr key={vacancy.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{vacancy.title}</div>
                    <div className="text-sm text-gray-500 line-clamp-1">
                      {vacancy.description}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {vacancy.organization}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {vacancy.location}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {formatDate(vacancy.last_date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => togglePublish(vacancy)}
                      className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                        vacancy.published
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {vacancy.published ? (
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
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => handleEdit(vacancy)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(vacancy.id)}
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
        <div className="fixed inset-0 bg-white/40 backdrop-blur-md flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl m-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              {editingVacancy ? 'Edit Vacancy' : 'Add New Vacancy'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Vacancy Title *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter vacancy title"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Organization *
                  </label>
                  <input
                    type="text"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter organization name"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Location *
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter location"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Qualification *
                  </label>
                  <input
                    type="text"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter qualification"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Last Date to Apply *
                  </label>
                  <input
                    type="date"
                    value={formData.last_date}
                    onChange={(e) => setFormData({ ...formData, last_date: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="4"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter vacancy description"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Notification PDF
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handlePdfUpload}
                      disabled={uploadingPdf}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {uploadingPdf && (
                      <div className="px-4 py-2 text-gray-500">Uploading...</div>
                    )}
                  </div>
                  {formData.notification_pdf_url && (
                    <a
                      href={formData.notification_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-blue-600 hover:underline text-sm"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View PDF
                    </a>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Application Link
                  </label>
                  <input
                    type="url"
                    value={formData.application_link}
                    onChange={(e) => setFormData({ ...formData, application_link: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://example.com/apply"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="published"
                    checked={formData.published}
                    onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <label htmlFor="published" className="text-gray-700 font-medium">
                    Publish this vacancy
                  </label>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingVacancy(null)
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  {editingVacancy ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default VacancyAlertsManagement
