import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Upload, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { showToast } from '../../utils/toast'

const CreateExaminationBundle = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    what_you_learn: '',
    target_audience: '',
    includes: '',
    thumbnail_url: '',
    category_id: '',
    subcategory_id: '',
    price: 0,
    original_price: null,
    validity_days: null,
    status: 'draft',
    free_attempts: 0,
    free_exam_ids: []
  })
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [thumbnailPreview, setThumbnailPreview] = useState('')

  useEffect(() => {
    fetchCategories()
    if (isEditing) {
      fetchBundle()
    }
  }, [id])

  useEffect(() => {
    if (formData.category_id) {
      fetchSubcategories(formData.category_id)
    } else {
      setSubcategories([])
    }
  }, [formData.category_id])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchSubcategories = async (categoryId) => {
    try {
      const { data, error } = await supabase
        .from('exam_subcategories')
        .select('*')
        .eq('category_id', categoryId)
        .order('name')

      if (error) throw error
      setSubcategories(data || [])
    } catch (error) {
      console.error('Error fetching subcategories:', error)
    }
  }

  const fetchBundle = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('exam_bundles')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error

      setFormData({
        ...data,
        what_you_learn: Array.isArray(data.what_you_learn) ? data.what_you_learn.join('\n') : '',
        target_audience: data.target_audience || '',
        includes: Array.isArray(data.includes) ? data.includes.join('\n') : ''
      })
      if (data.thumbnail_url) {
        setThumbnailPreview(data.thumbnail_url)
      }
    } catch (error) {
      console.error('Error fetching bundle:', error)
      showToast.error('Failed to load bundle')
      navigate('/admin/examination-bundles')
    } finally {
      setLoading(false)
    }
  }

  const handleThumbnailChange = (e) => {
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

    setThumbnailFile(file)
    setThumbnailPreview(URL.createObjectURL(file))
  }

  const removeThumbnail = () => {
    setThumbnailFile(null)
    setThumbnailPreview('')
    setFormData({ ...formData, thumbnail_url: '' })
  }

  const uploadThumbnail = async () => {
    if (!thumbnailFile) return formData.thumbnail_url

    try {
      setUploading(true)
      const fileExt = thumbnailFile.name.split('.').pop()
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `bundle-thumbnails/${fileName}`

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('exam-bundles')
        .upload(filePath, thumbnailFile)

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('exam-bundles')
        .getPublicUrl(filePath)

      return publicUrl
    } catch (error) {
      console.error('Error uploading thumbnail:', error)
      showToast.error('Failed to upload thumbnail')
      throw error
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      showToast.warning('Please enter a bundle title')
      return
    }

    if (formData.price < 0) {
      showToast.warning('Price cannot be negative')
      return
    }

    try {
      setLoading(true)

      // Upload thumbnail if new file selected
      let thumbnailUrl = formData.thumbnail_url
      if (thumbnailFile) {
        thumbnailUrl = await uploadThumbnail()
      }

      const bundleData = {
        title: formData.title,
        description: formData.description,
        what_you_learn: formData.what_you_learn.split('\n').map(item => item.trim()).filter(Boolean),
        target_audience: formData.target_audience,
        includes: formData.includes.split('\n').map(item => item.trim()).filter(Boolean),
        thumbnail_url: thumbnailUrl,
        category_id: formData.category_id || null,
        subcategory_id: formData.subcategory_id || null,
        price: parseFloat(formData.price) || 0,
        original_price: formData.original_price ? parseFloat(formData.original_price) : null,
        validity_days: formData.validity_days ? parseInt(formData.validity_days) : null,
        status: formData.status || 'draft',
        free_attempts: parseInt(formData.free_attempts) || 0,
        free_exam_ids: formData.free_exam_ids && formData.free_exam_ids.length > 0 ? formData.free_exam_ids : null
      }

      if (isEditing) {
        // Update existing bundle
        const { error } = await supabase
          .from('exam_bundles')
          .update(bundleData)
          .eq('id', id)

        if (error) throw error

        showToast.success('Bundle updated successfully')
      } else {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser()

        // Create new bundle
        const { data, error } = await supabase
          .from('exam_bundles')
          .insert([{
            ...bundleData,
            created_by: user?.id || null
          }])
          .select()
          .single()

        if (error) throw error

        showToast.success('Bundle created successfully')
        // Navigate to manage exams page
        navigate(`/admin/examination-bundles/${data.id}/manage`)
        return
      }

      navigate('/admin/examination-bundles')
    } catch (error) {
      console.error('Error saving bundle:', error)
      showToast.error('Failed to save bundle')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/admin/examination-bundles')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditing ? 'Edit Bundle' : 'Create New Bundle'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Basic Information</h2>
          
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Bundle Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., FSO Mega Mock Test Series"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe what's included in this bundle..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 font-medium mb-2">Benefits / What learners will gain</label>
                <textarea
                  value={formData.what_you_learn}
                  onChange={(e) => setFormData({ ...formData, what_you_learn: e.target.value })}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="One benefit or learning outcome per line"
                />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">Who is this mock test series for?</label>
                <textarea
                  value={formData.target_audience}
                  onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Describe the intended candidates"
                />
              </div>
            </div>
            <div>
              <label className="block text-gray-700 font-medium mb-2">What the series includes</label>
              <textarea
                value={formData.includes}
                onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
                rows="3"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="One included resource, test type, or feature per line"
              />
            </div>

            {/* Category & Subcategory */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Category
                </label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value, subcategory_id: '' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  e.g., Exam Tests, Subject Tests
                </p>
              </div>

              {/* Subcategory */}
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Subcategory (Optional)
                </label>
                <select
                  value={formData.subcategory_id}
                  onChange={(e) => setFormData({ ...formData, subcategory_id: e.target.value })}
                  disabled={!formData.category_id || subcategories.length === 0}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">Select Subcategory</option>
                  {subcategories.map((subcategory) => (
                    <option key={subcategory.id} value={subcategory.id}>
                      {subcategory.name}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  e.g., Full Length Mocks
                </p>
              </div>
            </div>

            {/* Thumbnail */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Thumbnail Image
              </label>
              {thumbnailPreview ? (
                <div className="relative inline-block">
                  <img
                    src={thumbnailPreview}
                    alt="Thumbnail preview"
                    className="w-64 h-64 object-cover rounded-lg border-2 border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={removeThumbnail}
                    className="absolute -top-2 -right-2 p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <label className="cursor-pointer">
                    <span className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-block">
                      Upload Thumbnail
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-sm text-gray-500 mt-2">
                    PNG, JPG up to 5MB
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Pricing</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Selling Price */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
                min="0"
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="499"
              />
            </div>

            {/* Original Price */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Original Price (₹)
              </label>
              <input
                type="number"
                value={formData.original_price || ''}
                onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
                min="0"
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="999 (optional for showing discount)"
              />
            </div>
          </div>

          {formData.original_price && formData.original_price > formData.price && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                <strong>Discount:</strong> {Math.round(((formData.original_price - formData.price) / formData.original_price) * 100)}% off
              </p>
            </div>
          )}
        </div>

        {/* Access Duration */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Access Duration</h2>
          
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Validity (Days)
            </label>
            <input
              type="number"
              value={formData.validity_days || ''}
              onChange={(e) => setFormData({ ...formData, validity_days: e.target.value })}
              min="1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Leave empty for lifetime access"
            />
            <p className="text-sm text-gray-500 mt-2">
              {formData.validity_days 
                ? `Users will have access for ${formData.validity_days} days after purchase` 
                : 'Users will have lifetime access to this bundle'}
            </p>
          </div>
        </div>

        {/* Free Attempts Configuration */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Free Attempts</h2>
          
          <div className="space-y-4">
            {/* Number of Free Attempts */}
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Number of Free Attempts per Exam
              </label>
              <select
                value={formData.free_attempts}
                onChange={(e) => setFormData({ ...formData, free_attempts: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={0}>No Free Attempts</option>
                <option value={1}>1 Free Attempt</option>
                <option value={2}>2 Free Attempts</option>
              </select>
              <p className="text-sm text-gray-500 mt-2">
                Allow users to attempt selected exams for free before purchasing
              </p>
            </div>

            {/* Free Exams Note */}
            {formData.free_attempts > 0 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> After creating/updating the bundle, go to "Manage Exams" to select which specific mock tests should be free.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Bundle Status</h2>
          
          <div>
            <label className="block text-gray-700 font-medium mb-2">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="unpublished">Unpublished</option>
            </select>
            <p className="text-sm text-gray-500 mt-2">
              {formData.status === 'draft' && 'Bundle is in draft mode and not visible to users'}
              {formData.status === 'published' && 'Bundle is live and available for purchase'}
              {formData.status === 'unpublished' && 'Bundle is hidden from users but not deleted'}
            </p>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={loading || uploading}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {loading || uploading ? 'Saving...' : isEditing ? 'Update Bundle' : 'Create Bundle'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/examination-bundles')}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateExaminationBundle
