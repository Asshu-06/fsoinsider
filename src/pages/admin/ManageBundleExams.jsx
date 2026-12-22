import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Upload, Plus, Trash2, Edit, Save, Loader, FileSpreadsheet, CheckCircle, XCircle, X, BookOpen, FileText } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { parseExcelFile, parseCSVFile, parsePDFFile, parseWordFile, generateSampleTemplate } from '../../utils/fileParser'
import { showToast } from '../../utils/toast'

const ManageBundleExams = () => {
  const navigate = useNavigate()
  const { bundleId } = useParams()
  
  const [bundle, setBundle] = useState(null)
  const [exams, setExams] = useState([])
  const [ebooks, setEbooks] = useState([])
  const [availableEbooks, setAvailableEbooks] = useState([])
  const [selectedEbooks, setSelectedEbooks] = useState([]) // NEW: Track selected ebooks
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [activeTab, setActiveTab] = useState('exams')
  
  // Bulk upload state
  const [files, setFiles] = useState([])
  const [uploadResults, setUploadResults] = useState([])
  
  // Global settings for bulk uploaded exams
  const [globalSettings, setGlobalSettings] = useState({
    category_id: '',
    subcategory_id: '',
    duration_minutes: 60,
    marks_per_question: 1,
    negative_marks: 0,
    passing_marks: 40,
    max_attempts: 1,
    published: false,
    is_free: false
  })
  
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  
  // Ebook creation modal state
  const [showEbookModal, setShowEbookModal] = useState(false)
  const [ebookCategories, setEbookCategories] = useState([])
  const [creatingEbook, setCreatingEbook] = useState(false)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [newEbookData, setNewEbookData] = useState({
    category_id: '',
    title: '',
    description: '',
    price: 0,
    is_free: false,
    published: true,
    pdf_url: '',
    pdf_file: null
  })

  useEffect(() => {
    fetchBundle()
    fetchCategories()
    fetchBundleExams()
    fetchBundleEbooks() // NEW
    fetchAvailableEbooks() // NEW
    fetchEbookCategories() // NEW
  }, [bundleId])

  const fetchBundle = async () => {
    try {
      const { data, error } = await supabase
        .from('exam_bundles')
        .select('*')
        .eq('id', bundleId)
        .single()

      if (error) throw error
      setBundle(data)
    } catch (error) {
      console.error('Error fetching bundle:', error)
      showToast.error('Failed to load bundle')
      navigate('/admin/examination-bundles')
    }
  }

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
    if (!categoryId) {
      setSubcategories([])
      return
    }
    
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
      setSubcategories([])
    }
  }

  const fetchBundleExams = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('bundle_exams')
        .select(`
          *,
          examinations (
            id,
            title,
            description,
            duration_minutes,
            total_marks,
            published,
            exam_questions (count)
          )
        `)
        .eq('bundle_id', bundleId)
        .order('display_order')

      if (error) throw error
      setExams(data || [])
    } catch (error) {
      console.error('Error fetching bundle exams:', error)
      showToast.error('Failed to load exams')
    } finally {
      setLoading(false)
    }
  }

  // NEW: Fetch ebooks in bundle
  const fetchBundleEbooks = async () => {
    try {
      const { data, error } = await supabase
        .from('bundle_ebooks')
        .select(`
          *,
          ebooks (
            id,
            title,
            description,
            cover_image_url,
            featured_image_url,
            original_price,
            sale_price,
            is_free
          )
        `)
        .eq('bundle_id', bundleId)
        .order('display_order')

      if (error) {
        console.error('Error fetching bundle ebooks:', error)
        // Check if table doesn't exist
        if (error.code === '42P01' || error.message.includes('does not exist')) {
          console.warn('bundle_ebooks table does not exist - feature disabled')
          setEbooks([])
          return
        }
        throw error
      }
      
      console.log('Fetched bundle ebooks:', data)
      setEbooks(data || [])
    } catch (error) {
      console.error('Error fetching bundle ebooks:', error)
      // Don't show error toast if table doesn't exist - just log it
      if (!error.message?.includes('does not exist')) {
        showToast.error('Failed to load ebooks: ' + error.message)
      }
      setEbooks([])
    }
  }

  // NEW: Fetch all available ebooks for selection
  const fetchAvailableEbooks = async () => {
    try {
      const { data, error } = await supabase
        .from('ebooks')
        .select('id, title, cover_image_url, featured_image_url, original_price, sale_price, is_free')
        .order('title')

      if (error) {
        console.error('Error fetching available ebooks:', error)
        // Check if table doesn't exist
        if (error.code === '42P01' || error.message.includes('does not exist')) {
          console.warn('ebooks table does not exist - feature disabled')
          setAvailableEbooks([])
          return
        }
        throw error
      }
      
      console.log('Fetched available ebooks:', data)
      setAvailableEbooks(data || [])
    } catch (error) {
      console.error('Error fetching available ebooks:', error)
      setAvailableEbooks([])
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
        setFiles(prev => prev.map((f, idx) => 
          idx === index ? { ...f, status: 'processing' } : f
        ))

        const parseResult = await parseFile(fileItem.file)
        
        if (!parseResult.success || parseResult.questions.length === 0) {
          throw new Error('No questions found in file')
        }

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

    // PHASE 2: Save to database
    showToast.info(`Saving ${successfulParses.length} exam(s) to database...`)
    
    const { data: { user } } = await supabase.auth.getUser()

    // Get current max display order
    const { data: maxOrderData } = await supabase
      .from('bundle_exams')
      .select('display_order')
      .eq('bundle_id', bundleId)
      .order('display_order', { ascending: false })
      .limit(1)

    let currentOrder = maxOrderData && maxOrderData.length > 0 ? maxOrderData[0].display_order : 0

    for (const parsedFile of successfulParses) {
      try {
        setFiles(prev => prev.map((f, idx) => 
          idx === parsedFile.index ? { ...f, status: 'saving' } : f
        ))

        const totalMarks = parsedFile.questions.length * globalSettings.marks_per_question

        // Create examination record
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
          is_free: globalSettings.is_free,
          requires_payment: !globalSettings.is_free,
          price: globalSettings.is_free ? 0 : (bundle?.price || 0),
          access_duration_days: globalSettings.is_free ? null : bundle?.validity_days,
          published: globalSettings.published,
          created_by: user?.id || null
        }

        const { data: examRecord, error: examError } = await supabase
          .from('examinations')
          .insert([examData])
          .select()
          .single()

        if (examError) throw examError

        // Link exam to bundle
        currentOrder++
        const { error: linkError } = await supabase
          .from('bundle_exams')
          .insert([{
            bundle_id: bundleId,
            exam_id: examRecord.id,
            display_order: currentOrder
          }])

        if (linkError) throw linkError

        // If the exam is marked as free, add it to bundle's free_exam_ids array
        if (globalSettings.is_free) {
          const currentFreeIds = bundle?.free_exam_ids || []
          if (!currentFreeIds.includes(examRecord.id)) {
            const updatedFreeIds = [...currentFreeIds, examRecord.id]
            
            const { error: updateBundleError } = await supabase
              .from('exam_bundles')
              .update({ free_exam_ids: updatedFreeIds })
              .eq('id', bundleId)
            
            if (updateBundleError) {
              console.error('Error updating bundle free_exam_ids:', updateBundleError)
              // Don't throw - this is not critical, exam is still free via is_free flag
            } else {
              // Update local bundle state
              setBundle(prev => ({ ...prev, free_exam_ids: updatedFreeIds }))
            }
          }
        }

        // Insert questions
        const questionsData = parsedFile.questions.map((q, idx) => ({
          examination_id: examRecord.id,
          question_number: idx + 1,
          question_text: q.questionText,
          explanation: q.explanation || null,
          marks: globalSettings.marks_per_question,
          display_order: idx + 1
        }))

        const { data: insertedQuestions, error: questionsError } = await supabase
          .from('exam_questions')
          .insert(questionsData)
          .select()

        if (questionsError) throw questionsError

        // Bulk insert options and answer keys
        const allOptions = []
        const allAnswerKeys = []

        insertedQuestions.forEach((question, j) => {
          const originalQuestion = parsedFile.questions[j]

          allOptions.push(
            { question_id: question.id, option_key: 'A', option_text: originalQuestion.optionA, display_order: 1 },
            { question_id: question.id, option_key: 'B', option_text: originalQuestion.optionB, display_order: 2 },
            { question_id: question.id, option_key: 'C', option_text: originalQuestion.optionC, display_order: 3 },
            { question_id: question.id, option_key: 'D', option_text: originalQuestion.optionD, display_order: 4 }
          )

          allAnswerKeys.push({
            question_id: question.id,
            correct_option: originalQuestion.correctAnswer
          })
        })

        const { error: optionsError } = await supabase
          .from('exam_question_options')
          .insert(allOptions)

        if (optionsError) throw optionsError

        const { error: answerError } = await supabase
          .from('exam_answer_keys')
          .insert(allAnswerKeys)

        if (answerError) throw answerError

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
      // Clear files and refresh exams list
      setFiles([])
      fetchBundleExams()
    }
    if (errorCount > 0) {
      showToast.error(`${errorCount} exam(s) failed to upload`)
    }
  }

  const removeExamFromBundle = async (bundleExamId, examTitle) => {
    if (!confirm(`Remove "${examTitle}" from this bundle?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('bundle_exams')
        .delete()
        .eq('id', bundleExamId)

      if (error) throw error

      showToast.success('Exam removed from bundle')
      fetchBundleExams()
    } catch (error) {
      console.error('Error removing exam:', error)
      showToast.error('Failed to remove exam')
    }
  }

  // Toggle exam as free/paid
  const toggleFreeExam = async (examId) => {
    try {
      const currentFreeExams = bundle.free_exam_ids || []
      let updatedFreeExams

      if (currentFreeExams.includes(examId)) {
        // Remove from free exams
        updatedFreeExams = currentFreeExams.filter(id => id !== examId)
      } else {
        // Add to free exams
        updatedFreeExams = [...currentFreeExams, examId]
      }

      const { error } = await supabase
        .from('exam_bundles')
        .update({ free_exam_ids: updatedFreeExams })
        .eq('id', bundleId)

      if (error) throw error

      setBundle({ ...bundle, free_exam_ids: updatedFreeExams })
      showToast.success('Free exam status updated')
    } catch (error) {
      console.error('Error updating free exam:', error)
      showToast.error('Failed to update free exam status')
    }
  }

  const isExamFree = (examId) => {
    return bundle?.free_exam_ids?.includes(examId) || false
  }

  // NEW: Add ebook to bundle
  const addEbookToBundle = async (ebookId) => {
    try {
      // Get current max display order across both exams and ebooks
      const { data: maxExamOrder } = await supabase
        .from('bundle_exams')
        .select('display_order')
        .eq('bundle_id', bundleId)
        .order('display_order', { ascending: false })
        .limit(1)

      const { data: maxEbookOrder } = await supabase
        .from('bundle_ebooks')
        .select('display_order')
        .eq('bundle_id', bundleId)
        .order('display_order', { ascending: false })
        .limit(1)

      const examOrder = maxExamOrder?.[0]?.display_order || 0
      const ebookOrder = maxEbookOrder?.[0]?.display_order || 0
      const nextOrder = Math.max(examOrder, ebookOrder) + 1

      const { error } = await supabase
        .from('bundle_ebooks')
        .insert([{
          bundle_id: bundleId,
          ebook_id: ebookId,
          display_order: nextOrder
        }])

      if (error) {
        if (error.code === '23505') { // Unique constraint violation
          showToast.warning('This ebook is already in the bundle')
          return
        }
        throw error
      }

      showToast.success('Ebook added to bundle')
      fetchBundleEbooks()
    } catch (error) {
      console.error('Error adding ebook:', error)
      showToast.error('Failed to add ebook')
    }
  }

  // NEW: Add multiple ebooks to bundle
  const addMultipleEbooksToBundle = async () => {
    if (selectedEbooks.length === 0) {
      showToast.warning('Please select at least one ebook')
      return
    }

    try {
      setLoading(true)

      // Get current max display order
      const { data: maxExamOrder } = await supabase
        .from('bundle_exams')
        .select('display_order')
        .eq('bundle_id', bundleId)
        .order('display_order', { ascending: false })
        .limit(1)

      const { data: maxEbookOrder } = await supabase
        .from('bundle_ebooks')
        .select('display_order')
        .eq('bundle_id', bundleId)
        .order('display_order', { ascending: false })
        .limit(1)

      const examOrder = maxExamOrder?.[0]?.display_order || 0
      const ebookOrder = maxEbookOrder?.[0]?.display_order || 0
      let nextOrder = Math.max(examOrder, ebookOrder)

      // Prepare batch insert
      const ebooksToAdd = selectedEbooks.map(ebookId => {
        nextOrder++
        return {
          bundle_id: bundleId,
          ebook_id: ebookId,
          display_order: nextOrder
        }
      })

      const { error } = await supabase
        .from('bundle_ebooks')
        .insert(ebooksToAdd)

      if (error) {
        if (error.code === '23505') {
          showToast.warning('Some ebooks are already in the bundle')
        } else {
          throw error
        }
      } else {
        showToast.success(`${selectedEbooks.length} ebook(s) added to bundle`)
      }

      // Clear selection and refresh
      setSelectedEbooks([])
      fetchBundleEbooks()
    } catch (error) {
      console.error('Error adding ebooks:', error)
      showToast.error('Failed to add ebooks')
    } finally {
      setLoading(false)
    }
  }

  // NEW: Toggle ebook selection
  const toggleEbookSelection = (ebookId) => {
    setSelectedEbooks(prev => {
      if (prev.includes(ebookId)) {
        return prev.filter(id => id !== ebookId)
      } else {
        return [...prev, ebookId]
      }
    })
  }

  // NEW: Select all available ebooks
  const selectAllEbooks = () => {
    const availableIds = availableEbooks
      .filter(ebook => !ebooks.some(e => e.ebook_id === ebook.id))
      .map(ebook => ebook.id)
    setSelectedEbooks(availableIds)
  }

  // NEW: Deselect all ebooks
  const deselectAllEbooks = () => {
    setSelectedEbooks([])
  }

  // NEW: Fetch ebook categories
  const fetchEbookCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('ebook_categories')
        .select('*')
        .order('name')

      if (error) throw error
      setEbookCategories(data || [])
    } catch (error) {
      console.error('Error fetching ebook categories:', error)
    }
  }

  // NEW: Create new ebook
  const handleCreateEbook = async () => {
    if (!newEbookData.title || !newEbookData.category_id) {
      showToast.warning('Please fill in title and category')
      return
    }

    if (!newEbookData.pdf_url) {
      showToast.warning('Please upload a PDF file')
      return
    }

    try {
      setCreatingEbook(true)

      const { data: { user } } = await supabase.auth.getUser()

      const ebookData = {
        category_id: newEbookData.category_id,
        title: newEbookData.title,
        description: newEbookData.description || '',
        short_description: newEbookData.description?.substring(0, 150) || '',
        original_price: newEbookData.is_free ? 0 : parseFloat(newEbookData.price) || 0,
        sale_price: newEbookData.is_free ? 0 : parseFloat(newEbookData.price) || 0,
        pdf_url: newEbookData.pdf_url,
        pdf_urls: [{
          url: newEbookData.pdf_url,
          bucket: 'ebook-pdfs',
          name: newEbookData.pdf_file?.name || 'PDF File',
        }],
        is_free: newEbookData.is_free,
        published: newEbookData.published,
        language: 'English',
        access_permission: 'read_download',
        preview_type: 'pages',
        preview_pages: '10',
        file_size: '0 MB', // Default file size
        pages: 0 // Default pages
      }

      console.log('Creating ebook with data:', ebookData)

      const { data: ebook, error } = await supabase
        .from('ebooks')
        .insert([ebookData])
        .select()
        .single()

      if (error) {
        console.error('Supabase error:', error)
        throw new Error(error.message || 'Failed to create ebook')
      }

      console.log('Ebook created:', ebook)

      // Automatically add the new ebook to the bundle
      const { data: maxExamOrder } = await supabase
        .from('bundle_exams')
        .select('display_order')
        .eq('bundle_id', bundleId)
        .order('display_order', { ascending: false })
        .limit(1)

      const { data: maxEbookOrder } = await supabase
        .from('bundle_ebooks')
        .select('display_order')
        .eq('bundle_id', bundleId)
        .order('display_order', { ascending: false })
        .limit(1)

      const examOrder = maxExamOrder?.[0]?.display_order || 0
      const ebookOrder = maxEbookOrder?.[0]?.display_order || 0
      const nextOrder = Math.max(examOrder, ebookOrder) + 1

      const { error: linkError } = await supabase
        .from('bundle_ebooks')
        .insert([{
          bundle_id: bundleId,
          ebook_id: ebook.id,
          display_order: nextOrder
        }])

      if (linkError) {
        console.error('Error linking ebook to bundle:', linkError)
        showToast.warning('Ebook created but not added to bundle. Please add it manually.')
      } else {
        showToast.success('Ebook created and added to bundle!')
      }
      
      // Reset form
      setNewEbookData({
        category_id: '',
        title: '',
        description: '',
        price: 0,
        is_free: false,
        published: true,
        pdf_url: '',
        pdf_file: null
      })
      setShowEbookModal(false)

      // Refresh both lists
      fetchAvailableEbooks()
      fetchBundleEbooks()
    } catch (error) {
      console.error('Error creating ebook:', error)
      showToast.error('Failed to create ebook: ' + (error.message || 'Unknown error'))
    } finally {
      setCreatingEbook(false)
    }
  }

  // NEW: Handle PDF upload
  const handlePdfUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validate file type
    if (file.type !== 'application/pdf') {
      showToast.error('Please select a PDF file')
      return
    }

    // Keep uploads within the protected PDF processing limit.
    if (file.size > 40 * 1024 * 1024) {
      showToast.error('PDF size should be less than 40MB')
      return
    }

    setUploadingPdf(true)
    try {
      const fileExt = 'pdf'
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `pdfs/${fileName}`

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('ebook-pdfs')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) throw uploadError

      setNewEbookData({ ...newEbookData, pdf_url: uploadData.path, pdf_file: file })
      showToast.success('PDF uploaded successfully!')
    } catch (error) {
      console.error('Error uploading PDF:', error)
      showToast.error('Error uploading PDF: ' + (error.message || 'Unknown error'))
    } finally {
      setUploadingPdf(false)
    }
  }

  // NEW: Remove ebook from bundle
  const removeEbookFromBundle = async (bundleEbookId, ebookTitle) => {
    if (!confirm(`Remove "${ebookTitle}" from this bundle?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('bundle_ebooks')
        .delete()
        .eq('id', bundleEbookId)

      if (error) throw error

      showToast.success('Ebook removed from bundle')
      fetchBundleEbooks()
    } catch (error) {
      console.error('Error removing ebook:', error)
      showToast.error('Failed to remove ebook')
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Upload className="w-5 h-5 text-gray-400" />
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

  if (!bundle) {
    return (
      <div className="text-center py-12">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manage Bundle Contents - {bundle.title}
          </h1>
          <p className="text-gray-600 mt-1">
            Add exams and ebooks to this bundle
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="flex border-b overflow-x-auto">
          <button
            onClick={() => setActiveTab('exams')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition whitespace-nowrap ${
              activeTab === 'exams'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-5 h-5" />
            Exams ({exams.length})
          </button>
          <button
            onClick={() => setActiveTab('ebooks')}
            className={`flex items-center gap-2 px-6 py-4 font-medium transition whitespace-nowrap ${
              activeTab === 'ebooks'
                ? 'text-purple-600 border-b-2 border-purple-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            Ebooks ({ebooks.length})
          </button>
        </div>
      </div>

      {/* Ebooks Tab Content */}
      {activeTab === 'ebooks' && (
        <>
          {/* Current Ebooks */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Current Ebooks ({ebooks.length})
            </h2>

            {loading ? (
              <div className="text-center py-8">
                <Loader className="w-8 h-8 animate-spin text-purple-600 mx-auto" />
              </div>
            ) : ebooks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No ebooks added yet. Add ebooks from your library below.
              </div>
            ) : (
              <div className="space-y-3">
                {ebooks.map((ebook, index) => (
                  <div key={ebook.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-4 flex-1">
                      {(ebook.ebooks.featured_image_url || ebook.ebooks.cover_image_url) && (
                        <img
                          src={ebook.ebooks.featured_image_url || ebook.ebooks.cover_image_url}
                          alt={ebook.ebooks.title}
                          className="w-16 h-16 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-gray-500">#{index + 1}</span>
                          <h3 className="font-medium text-gray-900">{ebook.ebooks.title}</h3>
                          {ebook.ebooks.is_free && (
                            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                              Free
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {ebook.ebooks.description || 'No description'}
                        </p>
                        {(ebook.ebooks.sale_price > 0 || ebook.ebooks.original_price > 0) && (
                          <p className="text-sm text-purple-600 mt-1 font-medium">
                            ₹{ebook.ebooks.sale_price || ebook.ebooks.original_price}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => removeEbookFromBundle(ebook.id, ebook.ebooks.title)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Ebooks Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Add Ebooks to Bundle</h2>
              <div className="flex items-center gap-2">
                {selectedEbooks.length > 0 && (
                  <>
                    <span className="text-sm text-gray-600">
                      {selectedEbooks.length} selected
                    </span>
                    <button
                      onClick={deselectAllEbooks}
                      className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
                    >
                      Clear Selection
                    </button>
                    <button
                      onClick={addMultipleEbooksToBundle}
                      disabled={loading}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      Add Selected ({selectedEbooks.length})
                    </button>
                  </>
                )}
                <button
                  onClick={() => setShowEbookModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  <Plus className="w-4 h-4" />
                  Create New Ebook
                </button>
              </div>
            </div>
            
            {availableEbooks.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No ebooks available in your library.</p>
                <button
                  onClick={() => setShowEbookModal(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  <Plus className="w-5 h-5" />
                  Create Your First Ebook
                </button>
              </div>
            ) : (
              <>
                {/* Select All / Deselect All */}
                <div className="mb-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    {availableEbooks.filter(ebook => !ebooks.some(e => e.ebook_id === ebook.id)).length} ebook(s) available to add
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={selectAllEbooks}
                      className="px-3 py-1.5 text-sm text-purple-600 hover:bg-purple-50 rounded-lg transition"
                    >
                      Select All
                    </button>
                    <button
                      onClick={deselectAllEbooks}
                      className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {availableEbooks.map((ebook) => {
                    const isAlreadyAdded = ebooks.some(e => e.ebook_id === ebook.id)
                    const isSelected = selectedEbooks.includes(ebook.id)
                    
                    return (
                      <div
                        key={ebook.id}
                        onClick={() => !isAlreadyAdded && toggleEbookSelection(ebook.id)}
                        className={`border rounded-lg p-4 transition cursor-pointer ${
                          isAlreadyAdded 
                            ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed' 
                            : isSelected
                            ? 'border-purple-500 bg-purple-50 shadow-md ring-2 ring-purple-200'
                            : 'border-gray-300 hover:border-purple-400 hover:shadow-md'
                        }`}
                      >
                        {/* Checkbox */}
                        {!isAlreadyAdded && (
                          <div className="flex items-center justify-between mb-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                e.stopPropagation()
                                toggleEbookSelection(ebook.id)
                              }}
                              className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-2 focus:ring-purple-500 cursor-pointer"
                            />
                            {isSelected && (
                              <span className="text-xs font-medium text-purple-600">Selected</span>
                            )}
                          </div>
                        )}

                        {ebook.thumbnail_url && (
                          <img
                            src={ebook.thumbnail_url}
                            alt={ebook.title}
                            className="w-full h-32 object-cover rounded mb-3"
                          />
                        )}
                        <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">{ebook.title}</h3>
                        {ebook.price > 0 && (
                          <p className="text-sm text-purple-600 font-medium mb-3">
                            ₹{ebook.price}
                          </p>
                        )}
                        
                        {isAlreadyAdded && (
                          <div className="w-full px-4 py-2 bg-gray-300 text-gray-600 rounded-lg text-center text-sm font-medium">
                            Already Added
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Bottom Add Button (for mobile convenience) */}
                {selectedEbooks.length > 0 && (
                  <div className="mt-6 flex justify-center">
                    <button
                      onClick={addMultipleEbooksToBundle}
                      disabled={loading}
                      className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 shadow-lg"
                    >
                      <Plus className="w-5 h-5" />
                      Add {selectedEbooks.length} Selected Ebook{selectedEbooks.length > 1 ? 's' : ''} to Bundle
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* Exams Tab Content */}
      {activeTab === 'exams' && (
        <>
          {/* Current Exams */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            Current Exams ({exams.length})
          </h2>
          {bundle?.free_attempts > 0 && (
            <div className="px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg">
              <span className="text-sm text-blue-800 font-medium">
                {bundle.free_attempts} Free {bundle.free_attempts === 1 ? 'Attempt' : 'Attempts'} Enabled
              </span>
            </div>
          )}
        </div>

        {bundle?.free_attempts > 0 && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800">
              💡 <strong>Tip:</strong> Check the boxes below to mark exams as free. Users can try these exams before purchasing the bundle.
            </p>
          </div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
          </div>
        ) : exams.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No exams added yet. Use bulk upload below to add exam papers.
          </div>
        ) : (
          <div className="space-y-3">
            {exams.map((exam, index) => {
              const isFree = isExamFree(exam.examinations.id)
              
              return (
                <div 
                  key={exam.id} 
                  className={`flex items-center justify-between p-4 border-2 rounded-lg transition ${
                    isFree 
                      ? 'border-green-300 bg-green-50/50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-4 flex-1">
                    {/* Free Exam Checkbox */}
                    {bundle?.free_attempts > 0 && (
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={isFree}
                          onChange={() => toggleFreeExam(exam.examinations.id)}
                          className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-2 focus:ring-green-500 cursor-pointer"
                          title="Mark as free exam"
                        />
                      </div>
                    )}

                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-500">#{index + 1}</span>
                        <h3 className="font-medium text-gray-900">{exam.examinations.title}</h3>
                        {exam.examinations.published && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                            Published
                          </span>
                        )}
                        {isFree && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full font-medium">
                            ✓ Free
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {exam.examinations.exam_questions?.[0]?.count || 0} questions • {exam.examinations.duration_minutes} min
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/admin/examinations/edit/${exam.examinations.id}`)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Edit exam"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeExamFromBundle(exam.id, exam.examinations.title)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Remove from bundle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bulk Upload Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Bulk Upload Exam Papers</h2>

        {/* Global Settings */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-gray-900 mb-3">Global Settings (Apply to All)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2 text-sm">Category *</label>
              <select
                value={globalSettings.category_id}
                onChange={(e) => {
                  const categoryId = e.target.value
                  setGlobalSettings({ ...globalSettings, category_id: categoryId, subcategory_id: '' })
                  fetchSubcategories(categoryId)
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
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
              <label className="block text-gray-700 font-medium mb-2 text-sm">Sub-Category</label>
              <select
                value={globalSettings.subcategory_id}
                onChange={(e) => setGlobalSettings({ ...globalSettings, subcategory_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                disabled={!globalSettings.category_id}
              >
                <option value="">Select Sub-Category (Optional)</option>
                {subcategories.map((subcategory) => (
                  <option key={subcategory.id} value={subcategory.id}>
                    {subcategory.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2 text-sm">Duration (Minutes)</label>
              <input
                type="number"
                value={globalSettings.duration_minutes}
                onChange={(e) => setGlobalSettings({ ...globalSettings, duration_minutes: parseInt(e.target.value) })}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2 text-sm">Marks Per Question</label>
              <input
                type="number"
                value={globalSettings.marks_per_question}
                onChange={(e) => setGlobalSettings({ ...globalSettings, marks_per_question: parseFloat(e.target.value) })}
                min="0"
                step="0.5"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            <div className="flex items-center">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={globalSettings.is_free}
                  onChange={(e) => setGlobalSettings({ ...globalSettings, is_free: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="ml-2 text-gray-700 font-medium text-sm">Mark as Free (No Payment Required)</span>
              </label>
            </div>
          </div>
        </div>

        {/* File Upload */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-4">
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
            PDF, DOC, DOCX, XLSX, XLS, CSV • Each file = 1 exam paper
          </p>
        </div>

        {/* Files List */}
        {files.length > 0 && (
          <div className="space-y-2 mb-4">
            <h3 className="font-medium text-gray-900">
              Selected Files ({files.length})
            </h3>
            {files.map((fileItem, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-3 border rounded-lg ${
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
                    <p className="font-medium text-gray-900 text-sm">{fileItem.file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(fileItem.file.size / 1024).toFixed(2)} KB
                      {fileItem.questions > 0 && ` • ${fileItem.questions} questions`}
                    </p>
                    {fileItem.error && (
                      <p className="text-xs text-red-600 mt-1">Error: {fileItem.error}</p>
                    )}
                  </div>
                </div>
                {fileItem.status === 'pending' && (
                  <button
                    onClick={() => removeFile(index)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                    disabled={uploading}
                  >
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Upload Button */}
        {files.length > 0 && (
          <div className="flex gap-3">
            <button
              onClick={uploadAllExams}
              disabled={uploading}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Upload All ({files.length})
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
        </>
      )}

      {/* Video Courses Tab Content */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">Video Courses</h3>
            <p className="text-gray-600">
              Video course management coming soon. This will allow you to add video courses to bundles.
            </p>
          </div>
        </div>
      )}

      {/* Free Resources Tab Content */}
      {activeTab === 'resources' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">Free Resources</h3>
            <p className="text-gray-600">
              Free resource management coming soon. This will allow you to add free study materials to bundles.
            </p>
          </div>
        </div>
      )}

      {/* Create Ebook Modal */}
      {showEbookModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-2xl font-bold text-gray-900">Create New Ebook</h2>
              <button
                onClick={() => setShowEbookModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ebook Title *
                </label>
                <input
                  type="text"
                  value={newEbookData.title}
                  onChange={(e) => setNewEbookData({ ...newEbookData, title: e.target.value })}
                  placeholder="Enter ebook title"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  value={newEbookData.category_id}
                  onChange={(e) => setNewEbookData({ ...newEbookData, category_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">Select Category</option>
                  {ebookCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newEbookData.description}
                  onChange={(e) => setNewEbookData({ ...newEbookData, description: e.target.value })}
                  placeholder="Enter ebook description"
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              {/* PDF Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload PDF File *
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                  {newEbookData.pdf_url ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                          <Upload className="w-6 h-6 text-red-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">PDF Uploaded</p>
                          <p className="text-sm text-gray-500">
                            {newEbookData.pdf_file?.name || 'PDF file'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setNewEbookData({ ...newEbookData, pdf_url: '', pdf_file: null })}
                        className="p-2 hover:bg-gray-100 rounded-lg transition"
                      >
                        <X className="w-5 h-5 text-gray-500" />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block text-center">
                      <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <span className="block text-sm font-medium text-gray-900 mb-1">
                        {uploadingPdf ? 'Uploading PDF...' : 'Click to upload PDF'}
                      </span>
                      <span className="block text-xs text-gray-500">
                        PDF files only (max 50MB)
                      </span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handlePdfUpload}
                        disabled={uploadingPdf}
                        className="hidden"
                      />
                      {uploadingPdf && (
                        <div className="mt-3">
                          <Loader className="w-6 h-6 animate-spin text-purple-600 mx-auto" />
                        </div>
                      )}
                    </label>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newEbookData.is_free}
                    onChange={(e) => setNewEbookData({ ...newEbookData, is_free: e.target.checked, price: e.target.checked ? 0 : newEbookData.price })}
                    className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-2 focus:ring-green-500"
                  />
                  <span className="ml-2 text-sm font-medium text-gray-700">Free Ebook</span>
                </label>
              </div>

              {!newEbookData.is_free && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    value={newEbookData.price}
                    onChange={(e) => setNewEbookData({ ...newEbookData, price: e.target.value })}
                    placeholder="Enter price"
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              )}

              <div className="flex items-center gap-4">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newEbookData.published}
                    onChange={(e) => setNewEbookData({ ...newEbookData, published: e.target.checked })}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm font-medium text-gray-700">Publish immediately</span>
                </label>
              </div>

              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  ✓ <strong>Complete Setup:</strong> Upload your PDF file here and the ebook will be automatically added to this bundle when you create it!
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex items-center justify-end gap-3 sticky bottom-0 bg-white">
              <button
                onClick={() => setShowEbookModal(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateEbook}
                disabled={creatingEbook || !newEbookData.title || !newEbookData.category_id || !newEbookData.pdf_url}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
              >
                {creatingEbook ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Create & Add to Bundle
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageBundleExams
