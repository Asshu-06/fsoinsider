import { useState } from 'react'
import { showToast } from './toast'

/**
 * Determine file type from filename or extension
 * @param {string} filename - File name or path
 * @returns {string} - File type: 'pdf', 'docx', 'xlsx', or null
 */
export const getFileType = (filename) => {
  if (!filename) return null
  
  const extension = filename.split('.').pop().toLowerCase()
  
  if (extension === 'pdf') return 'pdf'
  if (extension === 'doc' || extension === 'docx') return 'docx'
  if (extension === 'xls' || extension === 'xlsx') return 'xlsx'
  
  return null
}

/**
 * Get signed URL from Supabase Storage
 * @param {object} supabase - Supabase client instance
 * @param {string} bucket - Storage bucket name
 * @param {string} path - File path in bucket
 * @param {number} expiresIn - URL expiry time in seconds (default: 3600)
 * @returns {Promise<string|null>} - Signed URL or null on error
 */
export const getSignedUrl = async (supabase, bucket, path, expiresIn = 3600) => {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresIn)

    if (error) {
      console.error('Error getting signed URL:', error)
      return null
    }

    return data.signedUrl
  } catch (error) {
    console.error('Exception getting signed URL:', error)
    return null
  }
}

/**
 * Open document in unified viewer
 * @param {object} params - Parameters object
 * @param {object} params.supabase - Supabase client instance
 * @param {string} params.bucket - Storage bucket name
 * @param {string} params.path - File path in bucket
 * @param {string} params.title - Document title
 * @param {string} [params.fileType] - Optional file type (auto-detected if not provided)
 * @param {function} params.setViewerState - State setter function
 * @param {number} [params.expiresIn=3600] - URL expiry time in seconds
 * @returns {Promise<boolean>} - True if successful, false otherwise
 */
export const openDocument = async ({
  supabase,
  bucket,
  path,
  title,
  fileType,
  setViewerState,
  expiresIn = 3600
}) => {
  try {
    // Determine file type if not provided
    const detectedFileType = fileType || getFileType(path)
    
    if (!detectedFileType) {
      showToast.error('Unsupported file type')
      return false
    }

    // Get signed URL
    const signedUrl = await getSignedUrl(supabase, bucket, path, expiresIn)
    
    if (!signedUrl) {
      showToast.error('Failed to load document')
      return false
    }

    // Set viewer state
    setViewerState({
      open: true,
      fileUrl: signedUrl,
      fileType: detectedFileType,
      title: title
    })

    return true
  } catch (error) {
    console.error('Error opening document:', error)
    showToast.error('Failed to open document')
    return false
  }
}

/**
 * Open PDF document
 * @param {object} params - Parameters object
 * @returns {Promise<boolean>} - True if successful
 */
export const openPDF = async (params) => {
  return openDocument({ ...params, fileType: 'pdf' })
}

/**
 * Open Word document
 * @param {object} params - Parameters object
 * @returns {Promise<boolean>} - True if successful
 */
export const openWord = async (params) => {
  return openDocument({ ...params, fileType: 'docx' })
}

/**
 * Open Excel document
 * @param {object} params - Parameters object
 * @returns {Promise<boolean>} - True if successful
 */
export const openExcel = async (params) => {
  return openDocument({ ...params, fileType: 'xlsx' })
}

/**
 * Close document viewer
 * @param {function} setViewerState - State setter function
 */
export const closeDocument = (setViewerState) => {
  setViewerState({
    open: false,
    fileUrl: null,
    fileType: null,
    title: null
  })
}

/**
 * Check if file type is supported
 * @param {string} filename - File name or path
 * @returns {boolean} - True if supported
 */
export const isSupportedFileType = (filename) => {
  const fileType = getFileType(filename)
  return fileType !== null
}

/**
 * Get file type icon name (for use with Lucide React icons)
 * @param {string} fileType - File type ('pdf', 'docx', 'xlsx')
 * @returns {string} - Icon name
 */
export const getFileIcon = (fileType) => {
  switch (fileType) {
    case 'pdf':
      return 'FileText'
    case 'docx':
      return 'FileText'
    case 'xlsx':
      return 'Sheet'
    default:
      return 'File'
  }
}

/**
 * Format file size
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted size (e.g., "1.5 MB")
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

/**
 * Example usage hook for React components
 * Returns viewer state and helper functions
 */
export const useDocumentViewer = () => {
  const [viewerState, setViewerState] = useState({
    open: false,
    fileUrl: null,
    fileType: null,
    title: null
  })

  const open = (params) => openDocument({ ...params, setViewerState })
  const close = () => closeDocument(setViewerState)

  return {
    viewerState,
    openDocument: open,
    closeDocument: close,
    isOpen: viewerState.open
  }
}
