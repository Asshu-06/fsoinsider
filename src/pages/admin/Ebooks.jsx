import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Upload, Eye, EyeOff, ExternalLink, X, Image as ImageIcon } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { confirmDelete, alertDialog, alertSuccess } from '../../utils/modal'
import { showToast } from '../../utils/toast'

const Ebooks = () => {
  const [ebooks, setEbooks] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingEbook, setEditingEbook] = useState(null)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingFeatured, setUploadingFeatured] = useState(false)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [formData, setFormData] = useState({
    category_id: '',
    title: '',
    description: '',
    short_description: '',
    original_price: '',
    sale_price: '',
    cover_image_url: '',
    featured_image_url: '',
    pdf_urls: [],
    gallery: [],
    file_size: '',
    pages: '',
    language: 'English',
    meta_title: '',
    meta_keywords: '',
    meta_description: '',
    faq: [],
    published: false,
    preview_pages: '',
    preview_type: 'pages',
    access_permission: 'read_download',
    is_free: false
  })
  const [faqInput, setFaqInput] = useState({ title: '', description: '' })

  useEffect(() => {
    fetchCategories()
    fetchEbooks()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('ebook_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchEbooks = async () => {
    try {
      let query = supabase
        .from('ebooks')
        .select(`
          *,
          category:ebook_categories(id, name),
          bundle_ebooks(
            bundle:exam_bundles(id, title)
          )
        `)
        .order('created_at', { ascending: false })

      // Apply filters
      if (categoryFilter) {
        query = query.eq('category_id', categoryFilter)
      }
      if (statusFilter) {
        query = query.eq('published', statusFilter === 'published')
      }

      const { data, error } = await query

      if (error) throw error
      setEbooks(data || [])
    } catch (error) {
      console.error('Error fetching ebooks:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchEbooks()
      return
    }

    try {
      let query = supabase
        .from('ebooks')
        .select(`
          *,
          category:ebook_categories(id, name),
          bundle_ebooks(
            bundle:exam_bundles(id, title)
          )
        `)
        .ilike('title', `%${searchQuery}%`)
        .order('created_at', { ascending: false })

      // Apply filters
      if (categoryFilter) {
        query = query.eq('category_id', categoryFilter)
      }
      if (statusFilter) {
        query = query.eq('published', statusFilter === 'published')
      }

      const { data, error } = await query

      if (error) throw error
      setEbooks(data || [])
    } catch (error) {
      console.error('Error searching ebooks:', error)
    }
  }

  const handleFilterChange = () => {
    fetchEbooks()
  }

  const handleCoverUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showToast.error('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast.error('Image size should be less than 5MB')
      return
    }

    setUploadingCover(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `cover_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `${fileName}`

      console.log('Uploading cover image:', fileName)

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('ebooks')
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
        .from('ebooks')
        .getPublicUrl(filePath)

      console.log('Public URL:', publicUrl)

      setFormData({ ...formData, cover_image_url: publicUrl })
      showToast.success('Cover image uploaded successfully!')
    } catch (error) {
      console.error('Error uploading cover:', error)
      showToast.error('Error uploading cover image: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingCover(false)
    }
  }

  const handleFeaturedUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showToast.error('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showToast.error('Image size should be less than 5MB')
      return
    }

    setUploadingFeatured(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `featured_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `${fileName}`

      console.log('Uploading featured image:', fileName)

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('ebooks')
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
        .from('ebooks')
        .getPublicUrl(filePath)

      console.log('Public URL:', publicUrl)

      setFormData({ ...formData, featured_image_url: publicUrl })
      showToast.success('Featured image uploaded successfully!')
    } catch (error) {
      console.error('Error uploading featured image:', error)
      showToast.error('Error uploading featured image: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingFeatured(false)
    }
  }

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    // Validate file types
    const invalidFiles = files.filter(f => !f.type.startsWith('image/'))
    if (invalidFiles.length > 0) {
      showToast.error('Please select only image files')
      return
    }

    // Validate file sizes
    const largeFiles = files.filter(f => f.size > 5 * 1024 * 1024)
    if (largeFiles.length > 0) {
      showToast.error('Each image should be less than 5MB')
      return
    }

    setUploadingGallery(true)
    try {
      const uploadPromises = files.map(async (file) => {
        const fileExt = file.name.split('.').pop()
        const fileName = `gallery_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `${fileName}`

        console.log('Uploading gallery image:', fileName)

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('ebooks')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true
          })

        if (uploadError) {
          console.error('Upload error:', uploadError)
          throw uploadError
        }

        const { data: { publicUrl } } = supabase.storage
          .from('ebooks')
          .getPublicUrl(filePath)

        return publicUrl
      })

      const uploadedUrls = await Promise.all(uploadPromises)
      setFormData({ 
        ...formData, 
        gallery: [...formData.gallery, ...uploadedUrls]
      })
      showToast.success(`${uploadedUrls.length} gallery image(s) uploaded successfully!`)
    } catch (error) {
      console.error('Error uploading gallery:', error)
      showToast.error('Error uploading gallery images: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingGallery(false)
    }
  }

  const removeGalleryImage = (index) => {
    const newGallery = formData.gallery.filter((_, i) => i !== index)
    setFormData({ ...formData, gallery: newGallery })
  }

  const handlePdfUpload = async (e) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingPdf(true)
    const uploadedPdfs = []

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i]

        // Validate file type
        if (file.type !== 'application/pdf') {
          showToast.error(`${file.name} is not a PDF file`)
          continue
        }

        // Validate file size (max 50MB)
        if (file.size > 50 * 1024 * 1024) {
          showToast.error(`${file.name} is too large (max 50MB)`)
          continue
        }

        const fileExt = file.name.split('.').pop()
        const fileName = `pdf_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `${fileName}`

        console.log('Uploading PDF:', fileName)

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('ebooks')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true
          })

        if (uploadError) {
          console.error('Upload error:', uploadError)
          showToast.error(`Failed to upload ${file.name}`)
          continue
        }

        console.log('Upload successful:', uploadData)

        const { data: { publicUrl } } = supabase.storage
          .from('ebooks')
          .getPublicUrl(filePath)

        console.log('Public URL:', publicUrl)

        uploadedPdfs.push({
          url: publicUrl,
          name: file.name,
          size: (file.size / (1024 * 1024)).toFixed(2) + ' MB'
        })
      }

      if (uploadedPdfs.length > 0) {
        setFormData({ ...formData, pdf_urls: [...formData.pdf_urls, ...uploadedPdfs] })
        showToast.success(`${uploadedPdfs.length} PDF(s) uploaded successfully!`)
      }
    } catch (error) {
      console.error('Error uploading PDFs:', error)
      showToast.error('Error uploading PDFs: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingPdf(false)
    }
  }

  const removePdf = (index) => {
    const newPdfs = formData.pdf_urls.filter((_, i) => i !== index)
    setFormData({ ...formData, pdf_urls: newPdfs })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const ebookData = {
        ...formData,
        original_price: parseFloat(formData.original_price) || 0,
        sale_price: parseFloat(formData.sale_price) || 0,
        pages: parseInt(formData.pages) || null,
        category_id: formData.category_id || null,
        preview_pages: parseInt(formData.preview_pages) || 0,
        preview_type: formData.preview_type || 'pages'
      }

      if (editingEbook) {
        const { error } = await supabase
          .from('ebooks')
          .update(ebookData)
          .eq('id', editingEbook.id)

        if (error) throw error
        await alertSuccess('Ebook updated successfully!')
      } else {
        const { error } = await supabase
          .from('ebooks')
          .insert([ebookData])

        if (error) throw error
        await alertSuccess('Ebook created successfully!')
      }

      setShowModal(false)
      setEditingEbook(null)
      resetForm()
      fetchEbooks()
    } catch (error) {
      console.error('Error saving ebook:', error)
      showToast.error('Error saving ebook: ' + error.message)
    }
  }

  const resetForm = () => {
    setFormData({
      category_id: '',
      title: '',
      description: '',
      short_description: '',
      original_price: '',
      sale_price: '',
      cover_image_url: '',
      featured_image_url: '',
      pdf_urls: [],
      gallery: [],
      file_size: '',
      pages: '',
      language: 'English',
      meta_title: '',
      meta_keywords: '',
      meta_description: '',
      faq: [],
      published: false,
      preview_pages: '',
      preview_type: 'pages',
      access_permission: 'read_download',
      is_free: false
    })
    setFaqInput({ title: '', description: '' })
  }

  const handleEdit = (ebook) => {
    setEditingEbook(ebook)
    setFormData({
      category_id: ebook.category_id || '',
      title: ebook.title,
      description: ebook.description || '',
      short_description: ebook.short_description || '',
      original_price: ebook.original_price?.toString() || '',
      sale_price: ebook.sale_price?.toString() || ebook.price?.toString() || '',
      cover_image_url: ebook.cover_image_url || '',
      featured_image_url: ebook.featured_image_url || '',
      pdf_urls: ebook.pdf_urls || (ebook.pdf_url ? [{ url: ebook.pdf_url, name: 'PDF File', size: '' }] : []),
      gallery: ebook.gallery || [],
      file_size: ebook.file_size || '',
      pages: ebook.pages?.toString() || '',
      language: ebook.language || 'English',
      meta_title: ebook.meta_title || '',
      meta_keywords: ebook.meta_keywords || '',
      meta_description: ebook.meta_description || '',
      faq: ebook.faq || [],
      published: ebook.published,
      preview_pages: ebook.preview_pages?.toString() || '',
      preview_type: ebook.preview_type || 'pages',
      access_permission: ebook.access_permission || 'read_download',
      is_free: ebook.is_free || false
    })
    setShowModal(true)
  }

  const addFaq = () => {
    if (!faqInput.title.trim() || !faqInput.description.trim()) {
      showToast.warning('Please enter both FAQ title and description')
      return
    }
    setFormData({
      ...formData,
      faq: [...formData.faq, { ...faqInput }]
    })
    setFaqInput({ title: '', description: '' })
  }

  const removeFaq = (index) => {
    const newFaq = formData.faq.filter((_, i) => i !== index)
    setFormData({ ...formData, faq: newFaq })
  }

  const handleDelete = async (id) => {
    const confirmed = await confirmDelete(
      'Are you sure you want to delete this ebook? This action cannot be undone.',
      'Delete Ebook'
    )
    
    if (!confirmed) return

    try {
      const { error } = await supabase
        .from('ebooks')
        .delete()
        .eq('id', id)

      if (error) throw error
      showToast.success('Ebook deleted successfully')
      fetchEbooks()
    } catch (error) {
      console.error('Error deleting ebook:', error)
      showToast.error('Error deleting ebook')
    }
  }

  const togglePublish = async (ebook) => {
    try {
      const { error } = await supabase
        .from('ebooks')
        .update({ published: !ebook.published })
        .eq('id', ebook.id)

      if (error) throw error
      fetchEbooks()
    } catch (error) {
      console.error('Error updating ebook:', error)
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ebooks</h1>
          <p className="text-gray-600 text-sm mt-1">Manage your ebooks</p>
        </div>
        <button
          onClick={() => {
            setEditingEbook(null)
            resetForm()
            setShowModal(true)
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus className="w-5 h-5" />
          Add New Ebook
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <h3 className="font-semibold text-gray-900 mb-3">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setTimeout(handleFilterChange, 100)
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setTimeout(handleFilterChange, 100)
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
        
        {/* Search Bar */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search ebooks..."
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

      {/* Ebooks Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <h3 className="font-semibold text-gray-900 p-4 border-b">Manage Ebooks</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ebook Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ebook Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bundle
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cover Image
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ebook Status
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
              ) : ebooks.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                    No ebooks found
                  </td>
                </tr>
              ) : (
                ebooks.map((ebook, index) => (
                  <tr key={ebook.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {index + 1}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {ebook.category?.name || 'Uncategorized'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{ebook.title}</div>
                      <div className="text-sm text-gray-500 line-clamp-1">
                        {ebook.short_description || ebook.description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {ebook.bundle_ebooks && ebook.bundle_ebooks.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {ebook.bundle_ebooks.map((bundleEbook, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                            >
                              {bundleEbook.bundle?.title || 'Bundle'}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {ebook.cover_image_url ? (
                        <img
                          src={ebook.cover_image_url}
                          alt={ebook.title}
                          className="w-16 h-20 object-cover rounded"
                        />
                      ) : (
                        <div className="w-16 h-20 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                          No Image
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => togglePublish(ebook)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                          ebook.published
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {ebook.published ? (
                          <>
                            <Eye className="w-4 h-4" />
                            Active
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-4 h-4" />
                            Inactive
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => handleEdit(ebook)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                        title="Edit"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(ebook.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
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
          <div className="bg-white rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col">

            {/* Fixed Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b flex-shrink-0">
              <h2 className="text-base font-bold text-gray-900">
                {editingEbook ? 'Edit Ebook' : 'Create Ebook'}
              </h2>
              <button type="button" onClick={() => { setShowModal(false); setEditingEbook(null) }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded"><X className="w-4 h-4" /></button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto flex-1 px-5 py-4">
              <form onSubmit={handleSubmit} id="ebook-form">
                <div className="space-y-4">

                  {/* Category + Title */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Ebook Category *</label>
                      <select value={formData.category_id}
                        onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                        required className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="">Select Category</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Ebook Title *</label>
                      <input type="text" value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        required placeholder="Enter ebook title"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>

                  {/* Cover Image */}
                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Cover Image *</label>
                    <input type="file" accept="image/*" onChange={handleCoverUpload} disabled={uploadingCover}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700" />
                    {uploadingCover && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                    {formData.cover_image_url && <img src={formData.cover_image_url} alt="Cover" className="mt-1 w-20 h-24 object-cover rounded" />}
                  </div>

                  {/* Gallery */}
                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Ebook Gallery (Multiple Images)</label>
                    <input type="file" accept="image/*" multiple onChange={handleGalleryUpload} disabled={uploadingGallery}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700" />
                    <p className="text-xs text-gray-400 mt-1">You can select multiple images</p>
                    {uploadingGallery && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                    {formData.gallery.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {formData.gallery.map((url, index) => (
                          <div key={index} className="relative">
                            <img src={url} alt={`Gallery ${index + 1}`} className="w-16 h-16 object-cover rounded" />
                            <button type="button" onClick={() => removeGalleryImage(index)}
                              className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-0.5 hover:bg-red-700">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* PDF Upload */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-3">
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Ebook PDF Files *</label>
                      <input type="file" accept=".pdf" multiple onChange={handlePdfUpload} disabled={uploadingPdf}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700" />
                      <p className="text-xs text-gray-400 mt-1">You can select multiple PDF files (Max 50MB each)</p>
                      {uploadingPdf && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
                      
                      {/* Display uploaded PDFs */}
                      {formData.pdf_urls.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {formData.pdf_urls.map((pdf, index) => (
                            <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
                              <ExternalLink className="w-4 h-4 text-blue-600" />
                              <div className="flex-1">
                                <a href={pdf.url} target="_blank" rel="noopener noreferrer"
                                  className="text-xs text-blue-600 hover:underline font-medium">
                                  {pdf.name}
                                </a>
                                {pdf.size && <span className="text-xs text-gray-500 ml-2">({pdf.size})</span>}
                              </div>
                              <button
                                type="button"
                                onClick={() => removePdf(index)}
                                className="text-red-600 hover:text-red-800"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* File Size + Pages */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">File Size *</label>
                      <input type="text" value={formData.file_size}
                        onChange={(e) => setFormData({ ...formData, file_size: e.target.value })}
                        required placeholder="e.g., 15 MB"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Pages *</label>
                      <input type="number" value={formData.pages}
                        onChange={(e) => setFormData({ ...formData, pages: e.target.value })}
                        required min="1" placeholder="e.g., 250"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>

                  {/* Language + Pricing */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Language *</label>
                      <select value={formData.language}
                        onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="English">English</option>
                        <option value="Hindi">Hindi</option>
                        <option value="Bilingual">Bilingual</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Original Price (â‚¹) *</label>
                      <input type="number" value={formData.original_price}
                        onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
                        required={!formData.is_free} min="0" step="0.01" placeholder="999"
                        disabled={formData.is_free}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed" />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-medium mb-1 text-sm">Sale Price (â‚¹) *</label>
                      <input type="number" value={formData.sale_price}
                        onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                        required={!formData.is_free} min="0" step="0.01" placeholder="499"
                        disabled={formData.is_free}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed" />
                    </div>
                  </div>

                  {/* Free Ebook Checkbox */}
                  <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        id="is_free" 
                        checked={formData.is_free}
                        onChange={(e) => {
                          const isFree = e.target.checked
                          setFormData({ 
                            ...formData, 
                            is_free: isFree,
                            // Clear prices when marking as free
                            original_price: isFree ? '0' : formData.original_price,
                            sale_price: isFree ? '0' : formData.sale_price
                          })
                        }}
                        className="w-5 h-5 text-green-600 rounded" 
                      />
                      <label htmlFor="is_free" className="flex-1 cursor-pointer">
                        <div className="font-semibold text-green-900 text-sm">🎁 Make this eBook FREE</div>
                        <div className="text-xs text-green-700">
                          When enabled, users can access this eBook without purchasing. Pricing fields will be ignored.
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Preview Settings */}
                  <div className="border-t pt-3">
                    <h3 className="font-semibold text-gray-800 mb-2 text-sm">ðŸ“– Preview Settings</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">Preview Type</label>
                        <select value={formData.preview_type}
                          onChange={(e) => setFormData({ ...formData, preview_type: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                          <option value="pages">Number of Pages</option>
                          <option value="percentage">Percentage of Pages</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-gray-700 font-medium mb-1 text-sm">
                          {formData.preview_type === 'pages' ? 'Preview Pages' : 'Preview %'}
                        </label>
                        <input type="number" value={formData.preview_pages}
                          onChange={(e) => setFormData({ ...formData, preview_pages: e.target.value })}
                          min="0" max={formData.preview_type === 'percentage' ? '100' : undefined}
                          placeholder={formData.preview_type === 'pages' ? 'e.g., 10' : 'e.g., 20'}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        <p className="text-xs text-gray-400 mt-1">Set 0 to disable preview</p>
                      </div>
                    </div>
                  </div>

                  {/* Access Permissions */}
                  <div className="border-t pt-3">
                    <h3 className="font-semibold text-gray-800 mb-2 text-sm">🔐 Access Permissions</h3>
                    <p className="text-xs text-gray-500 mb-3">Control what users can do with this eBook after purchase</p>
                    <div className="space-y-2">
                      <label className="flex items-start gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition"
                        style={{ borderColor: formData.access_permission === 'read_download' ? '#3b82f6' : '#e5e7eb' }}>
                        <input
                          type="radio"
                          name="access_permission"
                          value="read_download"
                          checked={formData.access_permission === 'read_download'}
                          onChange={(e) => setFormData({ ...formData, access_permission: e.target.value })}
                          className="mt-0.5 w-4 h-4 text-blue-600"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 text-sm">Read & Download</div>
                          <div className="text-xs text-gray-500">Users can read online and download the eBook PDF</div>
                        </div>
                      </label>
                      
                      <label className="flex items-start gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition"
                        style={{ borderColor: formData.access_permission === 'read_only' ? '#3b82f6' : '#e5e7eb' }}>
                        <input
                          type="radio"
                          name="access_permission"
                          value="read_only"
                          checked={formData.access_permission === 'read_only'}
                          onChange={(e) => setFormData({ ...formData, access_permission: e.target.value })}
                          className="mt-0.5 w-4 h-4 text-blue-600"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 text-sm">Read Only</div>
                          <div className="text-xs text-gray-500">Users can only read online, download is disabled</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Descriptions */}
                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Short Description *</label>
                    <textarea value={formData.short_description}
                      onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                      required rows="2" placeholder="Brief description (1-2 lines)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-medium mb-1 text-sm">Full Description</label>
                    <textarea value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows="3" placeholder="Detailed description of the ebook"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>

                  {/* SEO */}
                  <div className="border-t pt-3">
                    <h3 className="font-semibold text-gray-800 mb-2 text-sm">SEO Meta</h3>
                    <div className="space-y-2">
                      <input type="text" value={formData.meta_title}
                        onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })}
                        placeholder="Meta Title"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <input type="text" value={formData.meta_keywords}
                        onChange={(e) => setFormData({ ...formData, meta_keywords: e.target.value })}
                        placeholder="Meta Keywords (comma separated)"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <textarea value={formData.meta_description}
                        onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                        rows="2" placeholder="Meta Description"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>

                  {/* FAQ */}
                  <div className="border-t pt-3">
                    <h3 className="font-semibold text-gray-800 mb-2 text-sm">FAQ</h3>
                    <div className="space-y-2">
                      {formData.faq.map((faq, index) => (
                        <div key={index} className="bg-gray-50 p-2 rounded-lg flex justify-between items-start text-sm">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{faq.title}</p>
                            <p className="text-gray-600 text-xs">{faq.description}</p>
                          </div>
                          <button type="button" onClick={() => removeFaq(index)} className="text-red-600 hover:text-red-900 ml-2">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <input type="text" value={faqInput.title}
                        onChange={(e) => setFaqInput({ ...faqInput, title: e.target.value })}
                        placeholder="FAQ Title"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <textarea value={faqInput.description}
                        onChange={(e) => setFaqInput({ ...faqInput, description: e.target.value })}
                        rows="2" placeholder="FAQ Description"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <button type="button" onClick={addFaq}
                        className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm">
                        + Add FAQ
                      </button>
                    </div>
                  </div>

                  {/* Publish */}
                  <div className="flex items-center gap-2 border-t pt-3">
                    <input type="checkbox" id="published" checked={formData.published}
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded" />
                    <label htmlFor="published" className="text-gray-700 font-medium text-sm">Publish this ebook</label>
                  </div>
                </div>
              </form>
            </div>

            {/* Fixed Footer */}
            <div className="flex gap-3 px-5 py-3 border-t flex-shrink-0">
              <button type="button" onClick={() => { setShowModal(false); setEditingEbook(null) }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm">
                Cancel
              </button>
              <button type="submit" form="ebook-form"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm">
                {editingEbook ? 'Update Ebook' : 'Create Ebook'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Ebooks

