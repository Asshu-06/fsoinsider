import { useState, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Upload, Download, ArrowLeft, Save, FileSpreadsheet } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { parseExcelFile, parseCSVFile, generateSampleTemplate, validateFileType, parsePDFFile, parseWordFile } from '../../utils/fileParser'
import { showToast } from '../../utils/toast'

const CreateExamination = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const courseId = location.state?.courseId
  const courseOrderIndex = location.state?.orderIndex ?? 0
  const { id } = useParams()
  const isEditing = !!id

  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [filteredSubCategories, setFilteredSubCategories] = useState([])
  const [importedFiles, setImportedFiles] = useState([])
  const [formData, setFormData] = useState({
    category_id: '',
    subcategory_id: '',
    title: '',
    description: '',
    what_you_learn: '',
    target_audience: '',
    includes: '',
    instructions: '',
    duration_minutes: 60,
    total_marks: 100,
    marks_per_question: 1,
    negative_marks: 0,
    passing_marks: 40,
    max_attempts: 1,
    is_free: !courseId,
    price: 0,
    requires_payment: Boolean(courseId),
    access_duration_days: null,
    published: false
  })

  const [uploadedFile, setUploadedFile] = useState(null)
  const [extractedQuestions, setExtractedQuestions] = useState([])
  const [parseErrors, setParseErrors] = useState([])

  useEffect(() => {
    fetchCategories()
    fetchSubCategories()
    if (isEditing) {
      fetchExamination()
    }
  }, [id])

  useEffect(() => {
    // Filter subcategories when category changes
    if (formData.category_id) {
      const filtered = subCategories.filter(sub => sub.category_id === formData.category_id)
      setFilteredSubCategories(filtered)
    } else {
      setFilteredSubCategories([])
    }
  }, [formData.category_id, subCategories])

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

  const fetchSubCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_subcategories')
        .select('*')
        .order('name')

      if (error) throw error
      setSubCategories(data || [])
    } catch (error) {
      console.error('Error fetching subcategories:', error)
    }
  }

  const fetchExamination = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('examinations')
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

      // Fetch imported files for this examination
      const { data: filesData, error: filesError } = await supabase
        .from('exam_import_files')
        .select('*')
        .eq('examination_id', id)
        .order('created_at', { ascending: false })

      if (!filesError && filesData) {
        setImportedFiles(filesData)
      }
    } catch (error) {
      console.error('Error fetching examination:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!validateFileType(file)) {
      showToast.error('Invalid file type. Please upload Excel (.xlsx, .xls), CSV, PDF, or Word (.doc, .docx) file.')
      return
    }

    setUploading(true)
    setParseErrors([])

    try {
      let result
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()

      if (fileExtension === '.csv') {
        result = await parseCSVFile(file)
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        result = await parseExcelFile(file)
      } else if (fileExtension === '.pdf') {
        result = await parsePDFFile(file)
      } else if (fileExtension === '.doc' || fileExtension === '.docx') {
        result = await parseWordFile(file)
      } else {
        throw new Error('Unsupported file format')
      }

      if (result.success) {
        setExtractedQuestions(result.questions)
        setUploadedFile(file)
        
        // Auto-calculate total marks
        const totalMarks = result.questions.length * formData.marks_per_question
        setFormData(prev => ({ ...prev, total_marks: totalMarks }))

        showToast.success(`Successfully extracted ${result.questions.length} questions from ${file.name}!`)
      } else {
        setParseErrors(result.errors || [result.message])
        showToast.error('Failed to parse file. Please check the format.')
      }
    } catch (error) {
      console.error('Error parsing file:', error)
      setParseErrors([error.message])
      showToast.error(error.message || 'Failed to parse file')
    } finally {
      setUploading(false)
    }
  }

  const togglePublish = async () => {
    if (!id) return

    try {
      setPublishing(true)
      const newPublishedState = !formData.published

      const { error } = await supabase
        .from('examinations')
        .update({ published: newPublishedState })
        .eq('id', id)

      if (error) throw error

      setFormData({ ...formData, published: newPublishedState })
      showToast.success(`Examination ${newPublishedState ? 'published' : 'unpublished'} successfully!`)
    } catch (error) {
      console.error('Error updating publish status:', error)
      showToast.error('Error updating publish status')
    } finally {
      setPublishing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title || !formData.duration_minutes) {
      showToast.warning('Please fill in all required fields')
      return
    }

    if (extractedQuestions.length === 0 && !isEditing) {
      showToast.warning('Please upload a question file with questions')
      return
    }

    try {
      setLoading(true)

      console.log('Saving examination...', formData)

      let examinationId = id

      // Save/update examination
      if (isEditing) {
        // Clean up formData - convert empty strings to null for UUID fields
        const cleanedData = {
          ...formData,
          what_you_learn: formData.what_you_learn.split('\n').map(item => item.trim()).filter(Boolean),
          includes: formData.includes.split('\n').map(item => item.trim()).filter(Boolean),
          subcategory_id: formData.subcategory_id || null,
          category_id: formData.category_id || null
        }
        
        const { error } = await supabase
          .from('examinations')
          .update(cleanedData)
          .eq('id', id)

        if (error) {
          console.error('Error updating examination:', error)
          throw new Error(`Failed to update: ${error.message} (Code: ${error.code})`)
        }
      } else {
        // Get current user (or use development fallback)
        const { data: { user } } = await supabase.auth.getUser()
        
        // In development mode, we may not have a real user
        // So we'll set created_by to null which should be allowed by the schema
        // Also convert empty strings to null for UUID fields
        const examData = {
          ...formData,
          what_you_learn: formData.what_you_learn.split('\n').map(item => item.trim()).filter(Boolean),
          includes: formData.includes.split('\n').map(item => item.trim()).filter(Boolean),
          created_by: user?.id || null,
          subcategory_id: formData.subcategory_id || null,
          category_id: formData.category_id || null
        }

        console.log('Creating examination with data:', examData)

        const { data, error } = await supabase
          .from('examinations')
          .insert([examData])
          .select()
          .single()

        if (error) {
          console.error('Error creating examination:', error)
          throw new Error(`Failed to create: ${error.message} (Code: ${error.code})`)
        }
        
        console.log('Examination created:', data)
        examinationId = data.id

        if (courseId) {
          const { error: courseLinkError } = await supabase
            .from('course_examinations')
            .insert({ course_id: courseId, examination_id: examinationId, order_index: courseOrderIndex })

          if (courseLinkError) {
            throw new Error(`The mock test was created but could not be attached to the course: ${courseLinkError.message}`)
          }
        }
      }

      // If new questions were uploaded, navigate to preview page
      if (extractedQuestions.length > 0) {
        console.log('Navigating to preview with questions:', extractedQuestions.length)
        navigate(`/admin/examinations/${examinationId}/preview`, {
          state: { questions: extractedQuestions, courseId, orderIndex: courseOrderIndex }
        })
      } else {
        showToast.success('Examination saved successfully!')
        navigate('/admin/examinations')
      }
    } catch (error) {
      console.error('Error saving examination:', error)
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
        full: error
      })
      
      let errorMessage = 'Error saving examination'
      if (error.message) {
        errorMessage += ': ' + error.message
      }
      if (error.code) {
        errorMessage += ' (Code: ' + error.code + ')'
      }
      if (error.hint) {
        errorMessage += '\nHint: ' + error.hint
      }
      
      showToast.error(errorMessage)
      console.log('Check console for full details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate(courseId ? `/admin/courses/${courseId}/content` : '/admin/examinations')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          {isEditing ? 'Edit Examination' : 'Create New Examination'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-gray-700 font-medium mb-2">
                Examination Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter examination title"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-gray-700 font-medium mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows="3"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter examination description"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">Benefits / What candidates will learn</label>
              <textarea
                value={formData.what_you_learn}
                onChange={(e) => setFormData({ ...formData, what_you_learn: e.target.value })}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="One benefit or learning outcome per line"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-medium mb-2">Who is this mock test for?</label>
              <textarea
                value={formData.target_audience}
                onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe the intended candidates"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-gray-700 font-medium mb-2">What this mock test includes</label>
              <textarea
                value={formData.includes}
                onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
                rows="3"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="One feature, test topic, or resource per line"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Category *
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => {
                  setFormData({ ...formData, category_id: e.target.value, subcategory_id: '' })
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Sub-Category
              </label>
              <select
                value={formData.subcategory_id}
                onChange={(e) => setFormData({ ...formData, subcategory_id: e.target.value })}
                disabled={!formData.category_id || filteredSubCategories.length === 0}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Select Sub-Category (Optional)</option>
                {filteredSubCategories.map((subCategory) => (
                  <option key={subCategory.id} value={subCategory.id}>
                    {subCategory.name}
                  </option>
                ))}
              </select>
              {formData.category_id && filteredSubCategories.length === 0 && (
                <p className="text-sm text-gray-500 mt-1">No sub-categories available for this category</p>
              )}
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Duration (Minutes) *
              </label>
              <input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                required
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Scoring Configuration */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Scoring Configuration</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Total Marks *
              </label>
              <input
                type="number"
                value={formData.total_marks}
                onChange={(e) => setFormData({ ...formData, total_marks: parseInt(e.target.value) })}
                required
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Marks Per Question *
              </label>
              <input
                type="number"
                value={formData.marks_per_question}
                onChange={(e) => setFormData({ ...formData, marks_per_question: parseFloat(e.target.value) })}
                required
                min="0"
                step="0.5"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Negative Marks (Optional)
              </label>
              <input
                type="number"
                value={formData.negative_marks}
                onChange={(e) => setFormData({ ...formData, negative_marks: parseFloat(e.target.value) })}
                min="0"
                step="0.25"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Passing Marks (Optional)
              </label>
              <input
                type="number"
                value={formData.passing_marks || ''}
                onChange={(e) => setFormData({ ...formData, passing_marks: e.target.value ? parseInt(e.target.value) : null })}
                min="0"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Maximum Attempts *
              </label>
              <input
                type="number"
                value={formData.max_attempts}
                onChange={(e) => setFormData({ ...formData, max_attempts: parseInt(e.target.value) })}
                required
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Access & Pricing */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Access & Pricing</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_free}
                  disabled={Boolean(courseId)}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    is_free: e.target.checked, 
                    requires_payment: !e.target.checked ? formData.requires_payment : false,
                    price: e.target.checked ? 0 : formData.price 
                  })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-gray-700 font-medium">Free Access (No Payment Required)</span>
              </label>
              <p className="text-sm text-gray-500 mt-1 ml-6">
                {courseId ? 'This course-linked mock test is kept paid for users who have not purchased the course.' : 'Free exams are accessible to all users without payment'}
              </p>
            </div>

            {!formData.is_free && (
              <>
                <div className="md:col-span-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.requires_payment}
                      disabled={Boolean(courseId)}
                      onChange={(e) => setFormData({ ...formData, requires_payment: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-gray-700 font-medium">🔒 Locked - Requires Payment</span>
                  </label>
                  <p className="text-sm text-gray-500 mt-1 ml-6">
                    If enabled, users must purchase access to attempt this exam
                  </p>
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                    required={!formData.is_free}
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Access Duration (Days)
                  </label>
                  <input
                    type="number"
                    value={formData.access_duration_days || ''}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      access_duration_days: e.target.value ? parseInt(e.target.value) : null 
                    })}
                    min="1"
                    placeholder="Leave empty for lifetime access"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    How many days user can access after purchase. Leave empty for lifetime access.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Examination Instructions</h2>
          <textarea
            value={formData.instructions}
            onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
            rows="6"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter examination instructions for students..."
          />
        </div>

        {/* Upload Questions */}
        {!isEditing && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Upload Questions</h2>
            
            <div className="mb-4">
              <button
                type="button"
                onClick={generateSampleTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                <Download className="w-5 h-5" />
                Download Sample Template
              </button>
              <p className="text-sm text-gray-500 mt-2">
                Download the Excel template with the required format for uploading questions
              </p>
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Upload Question File (.xlsx, .xls, .csv, .pdf, .doc, .docx)
              </label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.pdf,.doc,.docx"
                onChange={handleFileUpload}
                disabled={uploading}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-sm text-gray-500 mt-1">
                Supports Excel, CSV, PDF, and Word documents. Questions will be automatically extracted.
              </p>
              {uploading && (
                <p className="text-sm text-blue-600 mt-2">Parsing file...</p>
              )}
              {uploadedFile && (
                <p className="text-sm text-green-600 mt-2">
                  ✓ File uploaded: {uploadedFile.name} ({extractedQuestions.length} questions extracted)
                </p>
              )}
              {parseErrors.length > 0 && (
                <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600 font-medium mb-1">Errors found:</p>
                  <ul className="text-sm text-red-600 list-disc list-inside">
                    {parseErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Previously Imported Files (Edit Mode Only) */}
        {isEditing && importedFiles.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Previously Imported Files</h2>
            
            <div className="space-y-3">
              {importedFiles.map((file) => (
                <div key={file.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900">{file.file_name}</h3>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          file.import_status === 'completed' 
                            ? 'bg-green-100 text-green-800'
                            : file.import_status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {file.import_status}
                        </span>
                      </div>
                      
                      <div className="mt-2 text-sm text-gray-600 space-y-1">
                        <p>Type: {file.file_type}</p>
                        <p>Questions Extracted: {file.questions_extracted}</p>
                        <p>Uploaded: {new Date(file.created_at).toLocaleString('en-IN')}</p>
                        {file.error_message && (
                          <p className="text-red-600">Error: {file.error_message}</p>
                        )}
                      </div>
                    </div>
                    
                    {file.file_url && (
                      <a
                        href={file.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-4 flex items-center gap-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition text-sm"
                      >
                        <Upload className="w-4 h-4" />
                        View File
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Submit Buttons */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {loading ? 'Saving...' : extractedQuestions.length > 0 ? 'Save & Preview Questions' : 'Save Examination'}
          </button>
          
          {isEditing && (
            <button
              type="button"
              onClick={togglePublish}
              disabled={publishing}
              className={`flex items-center gap-2 px-6 py-3 rounded-lg transition disabled:opacity-50 ${
                formData.published
                  ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {publishing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {formData.published ? 'Unpublishing...' : 'Publishing...'}
                </>
              ) : (
                <>
                  {formData.published ? 'Unpublish' : 'Publish'}
                </>
              )}
            </button>
          )}
          
          <button
            type="button"
            onClick={() => navigate('/admin/examinations')}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateExamination
