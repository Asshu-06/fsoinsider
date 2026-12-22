import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Eye, EyeOff, ExternalLink, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const FreeResources = () => {
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingResource, setEditingResource] = useState(null)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    resource_type: 'pdf',
    file_url: '',
    thumbnail_url: '',
    visible: true
  })

  useEffect(() => {
    fetchResources()
  }, [])

  const fetchResources = async () => {
    try {
      const { data, error } = await supabase
        .from('free_resources')
        .select('*')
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
        .ilike('title', `%${searchQuery}%`)
        .order('created_at', { ascending: false })

      if (error) throw error
      setResources(data || [])
    } catch (error) {
      console.error('Error searching resources:', error)
    }
  }

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file for thumbnail')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Thumbnail image should be less than 5MB')
      return
    }

    setUploadingThumbnail(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `thumbnail_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `${fileName}`

      console.log('Uploading thumbnail to resources bucket:', fileName)

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('resources')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        throw uploadError
      }

      console.log('Thumbnail upload successful:', uploadData)

      const { data: { publicUrl } } = supabase.storage
        .from('resources')
        .getPublicUrl(filePath)

      console.log('Thumbnail Public URL:', publicUrl)

      setFormData({ ...formData, thumbnail_url: publicUrl })
      alert('Thumbnail uploaded successfully!')
    } catch (error) {
      console.error('Error uploading thumbnail:', error)
      alert('Error uploading thumbnail: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingThumbnail(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file size (max 100MB for resources)
    if (file.size > 100 * 1024 * 1024) {
      alert('File size should be less than 100MB')
      return
    }

    setUploadingFile(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `${fileName}`

      console.log('Uploading file to resources bucket:', fileName)

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('resources')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadError) {
        console.error('Upload error:', uploadError)
        throw uploadError
      }

      console.log('Upload successful:', uploadData)

      const { data: { publicUrl } } = supabase.storage
        .from('resources')
        .getPublicUrl(filePath)

      console.log('Public URL:', publicUrl)

      setFormData({ ...formData, file_url: publicUrl })
      alert('File uploaded successfully!')
    } catch (error) {
      console.error('Error uploading file:', error)
      alert('Error uploading file: ' + (error.message || 'Unknown error. Make sure the "resources" bucket exists in Supabase Storage.'))
    } finally {
      setUploadingFile(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      if (editingResource) {
        const { error } = await supabase
          .from('free_resources')
          .update(formData)
          .eq('id', editingResource.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('free_resources')
          .insert([formData])

        if (error) throw error
      }

      setShowModal(false)
      setEditingResource(null)
      setFormData({
        title: '',
        description: '',
        resource_type: 'pdf',
        file_url: '',
        thumbnail_url: '',
        visible: true
      })
      fetchResources()
    } catch (error) {
      console.error('Error saving resource:', error)
      alert('Error saving resource')
    }
  }

  const handleEdit = (resource) => {
    setEditingResource(resource)
    setFormData({
      title: resource.title,
      description: resource.description || '',
      resource_type: resource.resource_type,
      file_url: resource.file_url,
      thumbnail_url: resource.thumbnail_url || '',
      visible: resource.visible
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this resource?')) return

    try {
      const { error } = await supabase
        .from('free_resources')
        .delete()
        .eq('id', id)

      if (error) throw error
      fetchResources()
    } catch (error) {
      console.error('Error deleting resource:', error)
      alert('Error deleting resource')
    }
  }

  const toggleVisible = async (resource) => {
    try {
      const { error } = await supabase
        .from('free_resources')
        .update({ visible: !resource.visible })
        .eq('id', resource.id)

      if (error) throw error
      fetchResources()
    } catch (error) {
      console.error('Error updating resource:', error)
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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Free Resources</h1>
        <button
          onClick={() => {
            setEditingResource(null)
            setFormData({
              title: '',
              description: '',
              resource_type: 'pdf',
              file_url: '',
              thumbnail_url: '',
              visible: true
            })
            setShowModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Add New Resource
        </button>
      </div>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search resources..."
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

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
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
                <td colSpan="5" className="px-6 py-4 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : resources.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-4 text-center text-gray-500">
                  No resources found
                </td>
              </tr>
            ) : (
              resources.map((resource) => (
                <tr key={resource.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{resource.title}</div>
                    <div className="text-sm text-gray-500 line-clamp-1">
                      {resource.description}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                      {resource.resource_type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => toggleVisible(resource)}
                      className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                        resource.visible
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {resource.visible ? (
                        <>
                          <Eye className="w-4 h-4" />
                          Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4" />
                          Hidden
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {formatDate(resource.created_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => handleEdit(resource)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(resource.id)}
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

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-lg max-h-[90vh] flex flex-col">
            {/* Fixed Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b flex-shrink-0">
              <h2 className="text-base font-bold text-gray-900">
                {editingResource ? 'Edit Resource' : 'Add New Resource'}
              </h2>
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditingResource(null) }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
                ✕
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1 px-5 py-4">
              <form onSubmit={handleSubmit} id="resource-form">
                <div className="space-y-3">
                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Resource Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Enter resource title"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Resource Type *</label>
                    <select
                      value={formData.resource_type}
                      onChange={(e) => setFormData({ ...formData, resource_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    >
                      <option value="pdf">PDF</option>
                      <option value="document">Document</option>
                      <option value="image">Image</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows="2"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Enter description"
                    />
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Resource File *</label>
                    <input
                      type="file"
                      onChange={handleFileUpload}
                      disabled={uploadingFile}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    />
                    {uploadingFile && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                    {formData.file_url && (
                      <a href={formData.file_url} target="_blank" rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-blue-600 hover:underline text-xs">
                        <ExternalLink className="w-3 h-3" /> View File
                      </a>
                    )}
                  </div>

                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Thumbnail Image *</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailUpload}
                      disabled={uploadingThumbnail}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700"
                    />
                    <p className="text-xs text-gray-400 mt-1">Preview image for this resource (max 5MB)</p>
                    {uploadingThumbnail && <p className="text-xs text-gray-500 mt-1">Uploading thumbnail...</p>}
                    {formData.thumbnail_url && (
                      <img src={formData.thumbnail_url} alt="Thumbnail" className="mt-2 w-24 h-24 object-cover rounded border" />
                    )}
                  </div>

                  <div className="flex items-center gap-2 border-t pt-3">
                    <input
                      type="checkbox"
                      id="visible"
                      checked={formData.visible}
                      onChange={(e) => setFormData({ ...formData, visible: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <label htmlFor="visible" className="text-gray-700 font-medium text-sm">
                      Make this resource visible
                    </label>
                  </div>
                </div>
              </form>
            </div>

            {/* Fixed Footer */}
            <div className="flex gap-3 px-5 py-3 border-t flex-shrink-0">
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditingResource(null) }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="resource-form"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
              >
                {editingResource ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FreeResources
