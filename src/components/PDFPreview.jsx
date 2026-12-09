import { useState, useEffect } from 'react'
import UnifiedDocumentViewer from './UnifiedDocumentViewer'

const PDFPreview = ({ pdfUrl, isOpen, onClose, previewMode = 'full', previewPages = 0, previewType = 'pages' }) => {
  if (!isOpen) return null

  return (
    <UnifiedDocumentViewer
      fileUrl={pdfUrl}
      fileType="pdf"
      title={previewMode === 'limited' ? `Preview (Limited to ${previewPages} ${previewType})` : 'PDF Preview'}
      onClose={onClose}
    />
  )
}

export default PDFPreview
