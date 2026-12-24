import EbookBookPreview from './EbookBookPreview'

const PDFPreview = ({ 
  pdfUrl, 
  isOpen, 
  onClose, 
  previewMode = 'full', 
  previewPages = 0, 
  previewType = 'pages', 
  originalPageCount,
  fileName = 'document.pdf' 
}) => {
  if (!isOpen) return null

  return (
    <EbookBookPreview
      pdfUrl={pdfUrl}
      title={fileName.replace(/\.pdf$/i, '') || 'Ebook preview'}
      onClose={onClose}
      previewMode={previewMode}
      previewPages={previewPages}
      previewType={previewType}
      originalPageCount={originalPageCount}
    />
  )
}

export default PDFPreview
