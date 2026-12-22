import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, X, FileText, CheckCircle, XCircle, ArrowLeft, Loader, FileSpreadsheet } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { parseExcelFile, parseCSVFile, parsePDFFile, parseWordFile, generateSampleTemplate } from '../../utils/fileParser'
import { showToast } from '../../utils/toast'

const BulkUploadExams = () => {
  const navigate = useNavigate()
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadResults, setUploadResults] = useState([])
  
  // Global settings for all exams
  const [globalSettings, setGlobalSettings] = useState({
    category_id: '',
    subcategory_id: '',
    duration_minutes: 60,
    marks_per_question: 1,
    negative_marks: 0,
    passing_marks: 40,
    max_attempts: 1,
    price: 299,
    access_duration_days: 90,
    published: true
  })

  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [filteredSubCategories, setFilteredSubCategories] = useState([])

  useEffect(() => {
    fetchCategories()
    fetchSubCategories()
  }, [])

  useEffect(() => {
    // Filter subcategories when category changes
    if (globalSettings.category_id) {
      const filtered = subCategories.filter(sub => sub.category_id === globalSettings.category_id)
      setFilteredSubCategories(filtered)
    } else {
      setFilteredSubCategories([])
    }
  }, [globalSettings.category_id, subCategories])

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

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files)
    const validExtensions = ['.pdf', '.doc', '.docx', '.xlsx', '.xls', '.csv']
    
    const validFiles = selectedFiles.filter(file => {
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
      return validExtensions.includes(ext)
    })

    if (validFiles.length !== selectedFiles.length) {
      showToast.warning('Some files were skipped. Only PDF, DOC, DOCX, XLSX, XLS, CSV files are allowed.')
    }

    setFiles(prev => [...prev, ...validFiles.map(file => ({
      file,
      status: 'pending',
      questions: 0,
      error: null
    }))])
  }

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const parseFile = async (file) => {
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()

    try {
      let result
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

      return result
    } catch (error) {
      throw error
    }
  }

  const uploadAllExams = async () => {
    if (files.length === 0) {
      showToast.warning('Please select at least one file')
      return
    }

    if (!globalSettings.category_id) {
      showToast.warning('Please select a category')
      return
    }

    setUploading(true)
    const results = []

    // PHASE 1: Parse all files in parallel (FAST)
    showToast.info(`Extracting questions from ${files.length} file(s)...`)
    
    const parsePromises = files.map(async (fileItem, index) => {
      try {
        // Update status to processing
        setFiles(prev => prev.map((f, idx) => 
          idx === index ? { ...f, status: 'processing' } : f
        ))

        // Parse the file (this is fast, happens in parallel)
        const parseResult = await parseFile(fileItem.file)
        
        if (!parseResult.success || parseResult.questions.length === 0) {
          throw new Error('No questions found in file')
        }

        // Filter out questions with null or empty values
        const validQuestions = parseResult.questions.filter(q => 
          q.questionText && q.questionText.trim() !== '' &&
          q.optionA && q.optionA.trim() !== '' &&
          q.optionB && q.optionB.trim() !== '' &&
          q.optionC && q.optionC.trim() !== '' &&
          q.optionD && q.optionD.trim() !== '' &&
          q.correctAnswer && ['A', 'B', 'C', 'D'].includes(q.correctAnswer)
        )

        if (validQuestions.length === 0) {
          throw new Error('No valid questions found. Please check the file format.')
        }

        // Update file status with question count
        setFiles(prev => prev.map((f, idx) => 
          idx === index ? { ...f, status: 'parsed', questions: validQuestions.length } : f
        ))

        return {
          success: true,
          index,
          filename: fileItem.file.name,
          title: fileItem.file.name.replace(/\.[^/.]+$/, ''),
          questions: validQuestions
        }
      } catch (error) {
        console.error(`Error parsing ${fileItem.file.name}:`, error)
        
        // Update file status to error
        setFiles(prev => prev.map((f, idx) => 
          idx === index ? { ...f, status: 'error', error: error.message } : f
        ))

        return {
          success: false,
          index,
          filename: fileItem.file.name,
          error: error.message
        }
      }
    })

    const parsedResults = await Promise.all(parsePromises)
    
    // Count successful parses
    const successfulParses = parsedResults.filter(r => r.success)
    const failedParses = parsedResults.filter(r => !r.success)

    if (failedParses.length > 0) {
      showToast.warning(`${failedParses.length} file(s) failed to parse`)
    }

    if (successfulParses.length === 0) {
      showToast.error('No files could be parsed successfully')
      setUploading(false)
      return
    }

    // PHASE 2: Save to database (one by one, but parsing is already done)
    showToast.info(`Saving ${successfulParses.length} exam(s) to database...`)
    
    const { data: { user } } = await supabase.auth.getUser()

    for (const parsedFile of successfulParses) {
      try {
        // Update status to saving
        setFiles(prev => prev.map((f, idx) => 
          idx === parsedFile.index ? { ...f, status: 'saving' } : f
        ))

        // Calculate total marks
        const totalMarks = parsedFile.questions.length * globalSettings.marks_per_question

        // Create examination record (LOCKED by default)
        const examData = {
          category_id: globalSettings.category_id,
          subcategory_id: globalSettings.subcategory_id || null,
          title: parsedFile.title,
          description: `Auto-generated from ${parsedFile.filename}`,
          duration_minutes: globalSettings.duration_minutes,
          total_marks: totalMarks,
          marks_per_question: globalSettings.marks_per_question,
          negative_marks: globalSettings.negative_marks,
          passing_marks: globalSettings.passing_marks,
          max_attempts: globalSettings.max_attempts,
          is_free: false, // Always paid
          requires_payment: true, // Always locked
          price: globalSettings.price,
          access_duration_days: globalSettings.access_duration_days,
          published: globalSettings.published,
          created_by: user?.id || null
        }

        const { data: examRecord, error: examError } = await supabase
          .from('examinations')
          .insert([examData])
          .select()
          .single()

        if (examError) throw examError

        // Insert questions
        const questionsData = parsedFile.questions.map((q, idx) => ({
          examination_id: examRecord.id,
          question_number: idx + 1,
          question_text: q.questionText,
          explanation: q.explanation || null,
          subject: q.subject || 'General',
          marks: globalSettings.marks_per_question,
          display_order: idx + 1
        }))

        const { data: insertedQuestions, error: questionsError } = await supabase
          .from('exam_questions')
          .insert(questionsData)
          .select()

        if (questionsError) throw questionsError

        // Prepare all options and answer keys for bulk insert
        const allOptions = []
        const allAnswerKeys = []

        insertedQuestions.forEach((question, j) => {
          const originalQuestion = parsedFile.questions[j]

          // Add options
          allOptions.push(
            { question_id: question.id, option_key: 'A', option_text: originalQuestion.optionA, display_order: 1 },
            { question_id: question.id, option_key: 'B', option_text: originalQuestion.optionB, display_order: 2 },
            { question_id: question.id, option_key: 'C', option_text: originalQuestion.optionC, display_order: 3 },
            { question_id: question.id, option_key: 'D', option_text: originalQuestion.optionD, display_order: 4 }
          )

          // Add answer key
          allAnswerKeys.push({
            question_id: question.id,
            correct_option: originalQuestion.correctAnswer
          })
        })

        // Bulk insert options
        const { error: optionsError } = await supabase
          .from('exam_question_options')
          .insert(allOptions)

        if (optionsError) throw optionsError

        // Bulk insert answer keys
        const { error: answerError } = await supabase
          .from('exam_answer_keys')
          .insert(allAnswerKeys)

        if (answerError) throw answerError

        // Update file status to success
        setFiles(prev => prev.map((f, idx) => 
          idx === parsedFile.index ? { ...f, status: 'success' } : f
        ))

        results.push({
          filename: parsedFile.filename,
          status: 'success',
          examId: examRecord.id,
          questions: parsedFile.questions.length
        })

      } catch (error) {
        console.error(`Error saving ${parsedFile.filename}:`, error)
        
        // Update file status to error
        setFiles(prev => prev.map((f, idx) => 
          idx === parsedFile.index ? { ...f, status: 'error', error: error.message } : f
        ))

        results.push({
          filename: parsedFile.filename,
          status: 'error',
          error: error.message
        })
      }
    }

    setUploadResults(results)
    setUploading(false)

    const successCount = results.filter(r => r.status === 'success').length
    const errorCount = results.filter(r => r.status === 'error').length

    if (successCount > 0) {
      showToast.success(`${successCount} exam(s) uploaded successfully!`)
    }
    if (errorCount > 0) {
      showToast.error(`${errorCount} exam(s) failed to upload`)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <FileText className="w-5 h-5 text-gray-400" />
      case 'processing':
        return <Loader className="w-5 h-5 text-blue-600 animate-spin" />
      case 'parsed':
        return <CheckCircle className="w-5 h-5 text-blue-600" />
      case 'saving':
        return <Loader className="w-5 h-5 text-green-600 animate-spin" />
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-600" />
      default:
        return null
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/admin/examinations')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">
          Bulk Upload Mock Tests
        </h1>
      </div>

      {/* Global Settings */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Global Settings (Apply to All)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-gray-700 font-medium mb-2">Category *</label>
            <select
              value={globalSettings.category_id}
              onChange={(e) => setGlobalSettings({ ...globalSettings, category_id: e.target.value, subcategory_id: '' })}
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
            <label className="block text-gray-700 font-medium mb-2">Sub-Category</label>
            <select
              value={globalSettings.subcategory_id}
              onChange={(e) => setGlobalSettings({ ...globalSettings, subcategory_id: e.target.value })}
              disabled={!globalSettings.category_id || filteredSubCategories.length === 0}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">Select Sub-Category (Optional)</option>
              {filteredSubCategories.map((subCategory) => (
                <option key={subCategory.id} value={subCategory.id}>
                  {subCategory.name}
                </option>
              ))}
            </select>
            {globalSettings.category_id && filteredSubCategories.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">No sub-categories available for this category</p>
            )}
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Duration (Minutes)</label>
            <input
              type="number"
              value={globalSettings.duration_minutes}
              onChange={(e) => setGlobalSettings({ ...globalSettings, duration_minutes: parseInt(e.target.value) })}
              min="1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Marks Per Question</label>
            <input
              type="number"
              value={globalSettings.marks_per_question}
              onChange={(e) => setGlobalSettings({ ...globalSettings, marks_per_question: parseFloat(e.target.value) })}
              min="0"
              step="0.5"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Price (₹)</label>
            <input
              type="number"
              value={globalSettings.price}
              onChange={(e) => setGlobalSettings({ ...globalSettings, price: parseFloat(e.target.value) })}
              min="0"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Access Duration (Days)</label>
            <input
              type="number"
              value={globalSettings.access_duration_days || ''}
              onChange={(e) => setGlobalSettings({ 
                ...globalSettings, 
                access_duration_days: e.target.value ? parseInt(e.target.value) : null 
              })}
              min="1"
              placeholder="Leave empty for lifetime"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">Publish Immediately</label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={globalSettings.published}
                onChange={(e) => setGlobalSettings({ ...globalSettings, published: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-700">Yes</span>
            </label>
          </div>
        </div>

        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> All uploaded exams will be automatically set as <strong>LOCKED (Requires Payment)</strong>
          </p>
        </div>

        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800 mb-2">
            <strong>📋 File Format Requirements:</strong>
          </p>
          <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
            <li><strong>Excel/CSV:</strong> Include Question Number, Question Text, Option A, Option B, Option C, Option D, Correct Answer, Explanation, and Subject columns. Subject is assigned per question (for example, Food Safety, FSSAI Rules, or General).</li>
            <li><strong>PDF:</strong> Must have clear question numbers and options (A), (B), (C), (D) with answer key</li>
            <li><strong>Word:</strong> Similar format to PDF with numbered questions and options</li>
            <li>Download sample template for Excel format below</li>
          </ul>
        </div>
      </div>

      {/* File Upload Area */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Upload Files</h2>
          <button
            type="button"
            onClick={generateSampleTemplate}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Excel Template
          </button>
        </div>
        
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <label className="cursor-pointer">
            <span className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-block">
              Select Multiple Files
            </span>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xlsx,.xls,.csv"
              onChange={handleFileSelect}
              className="hidden"
              disabled={uploading}
            />
          </label>
          <p className="text-sm text-gray-500 mt-2">
            Supports PDF, DOC, DOCX, XLSX, XLS, CSV
          </p>
        </div>

        {/* Files List */}
        {files.length > 0 && (
          <div className="mt-6 space-y-2">
            <h3 className="font-medium text-gray-900 mb-3">
              Selected Files ({files.length})
            </h3>
            {files.map((fileItem, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-4 border rounded-lg ${
                  fileItem.status === 'error' ? 'border-red-200 bg-red-50' :
                  fileItem.status === 'success' ? 'border-green-200 bg-green-50' :
                  fileItem.status === 'saving' ? 'border-green-200 bg-green-50' :
                  fileItem.status === 'parsed' ? 'border-blue-200 bg-blue-50' :
                  fileItem.status === 'processing' ? 'border-blue-200 bg-blue-50' :
                  'border-gray-200'
                }`}
              >
                <div className="flex items-center gap-3 flex-1">
                  {getStatusIcon(fileItem.status)}
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{fileItem.file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(fileItem.file.size / 1024).toFixed(2)} KB
                      {fileItem.questions > 0 && ` • ${fileItem.questions} questions`}
                    </p>
                    {fileItem.error && (
                      <p className="text-sm text-red-600 mt-1">Error: {fileItem.error}</p>
                    )}
                  </div>
                </div>
                {fileItem.status === 'pending' && (
                  <button
                    onClick={() => removeFile(index)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                    disabled={uploading}
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Upload Button */}
        {files.length > 0 && (
          <div className="mt-6 flex gap-4">
            <button
              onClick={uploadAllExams}
              disabled={uploading}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Upload All Exams ({files.length})
                </>
              )}
            </button>

            {!uploading && (
              <button
                onClick={() => setFiles([])}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                Clear All
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default BulkUploadExams
