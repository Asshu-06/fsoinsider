import React, { useState, useRef } from 'react'
import { Upload, X, File, Image as ImageIcon } from 'lucide-react'

/**
 * Responsive File Upload Component
 * Supports image preview and file information display
 */
const FileUpload = ({
  label,
  accept,
  onChange,
  value,
  error,
  preview = false, // Show image preview
  aspectRatio = '16/9', // For image thumbnails
  disabled = false,
  helperText
}) => {
  const [previewUrl, setPreviewUrl] = useState(value || null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const fileInputRef = useRef(null)

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setFileName(file.name)
    setFileSize((file.size / 1024).toFixed(2) + ' KB')

    if (preview && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreviewUrl(reader.result)
      }
      reader.readAsDataURL(file)
    }

    onChange(file)
  }

  const handleRemove = () => {
    setPreviewUrl(null)
    setFileName('')
    setFileSize('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onChange(null)
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-[#102A3A] font-['DM_Sans'] mb-2">
          {label}
        </label>
      )}

      {previewUrl && preview ? (
        // Image Preview
        <div className="relative">
          <div 
            className="relative w-full rounded-lg overflow-hidden border-2 border-[#E2E8F0]"
            style={{ aspectRatio }}
          >
            <img
              src={previewUrl}
              alt="Preview"
              className="w-full h-full object-cover"
            />
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled}
            className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
          {fileName && (
            <div className="mt-2 text-xs text-[#64748B] font-['DM_Sans']">
              {fileName} ({fileSize})
            </div>
          )}
        </div>
      ) : fileName ? (
        // File Info Display
        <div className="flex items-center justify-between p-4 bg-[#F8FAFC] border-2 border-[#E2E8F0] rounded-lg">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <File className="w-5 h-5 text-[#168C91] flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#102A3A] font-['DM_Sans'] truncate">
                {fileName}
              </p>
              <p className="text-xs text-[#64748B] font-['DM_Sans']">{fileSize}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled}
            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        // Upload Button
        <button
          type="button"
          onClick={handleClick}
          disabled={disabled}
          className="w-full p-6 md:p-8 border-2 border-dashed border-[#E2E8F0] rounded-lg hover:border-[#168C91] hover:bg-[#F8FAFC] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 bg-[#168C91] bg-opacity-10 rounded-full flex items-center justify-center">
              {preview ? (
                <ImageIcon className="w-6 h-6 text-[#168C91]" />
              ) : (
                <Upload className="w-6 h-6 text-[#168C91]" />
              )}
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-[#102A3A] font-['DM_Sans'] mb-1">
                Click to upload
              </p>
              {helperText && (
                <p className="text-xs text-[#64748B] font-['DM_Sans']">{helperText}</p>
              )}
            </div>
          </div>
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        disabled={disabled}
        className="hidden"
      />

      {error && (
        <p className="mt-2 text-sm text-red-500 font-['DM_Sans']">{error}</p>
      )}
    </div>
  )
}

export default FileUpload
