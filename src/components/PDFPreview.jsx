import { useState, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'

// Set the worker
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

const PDFPreview = ({ pdfUrl, isOpen, onClose, previewMode = 'full', previewPages = 0, previewType = 'pages' }) => {
  const [pdf, setPdf] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [maxAllowedPages, setMaxAllowedPages] = useState(0)
  const [scale, setScale] = useState(1.5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen && pdfUrl) {
      loadPDF()
    }
  }, [isOpen, pdfUrl])

  const loadPDF = async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log('Loading PDF from URL:', pdfUrl)
      
      // Configure loading task with CORS settings
      const loadingTask = pdfjsLib.getDocument({
        url: pdfUrl,
        httpHeaders: {},
        withCredentials: false
      })
      
      const pdfDoc = await loadingTask.promise
      console.log('PDF loaded successfully, pages:', pdfDoc.numPages)
      
      setPdf(pdfDoc)
      setTotalPages(pdfDoc.numPages)
      
      // Calculate max allowed pages based on preview settings
      let maxPages = pdfDoc.numPages
      if (previewMode === 'limited') {
        if (previewPages > 0) {
          if (previewType === 'percentage') {
            maxPages = Math.ceil((previewPages / 100) * pdfDoc.numPages)
          } else {
            maxPages = Math.min(previewPages, pdfDoc.numPages)
          }
        } else {
          // Default to 20% if no preview settings
          maxPages = Math.ceil(pdfDoc.numPages * 0.2)
        }
      }
      setMaxAllowedPages(maxPages)
      
      setCurrentPage(1)
      renderPage(pdfDoc, 1, scale)
    } catch (err) {
      console.error('Error loading PDF:', err)
      console.error('PDF URL that failed:', pdfUrl)
      setError(`Failed to load PDF preview: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const renderPage = async (pdfDoc, pageNum, renderScale) => {
    try {
      const page = await pdfDoc.getPage(pageNum)
      const viewport = page.getViewport({ scale: renderScale })
      
      const canvas = document.getElementById('pdf-canvas')
      if (!canvas) return
      
      const context = canvas.getContext('2d')
      canvas.height = viewport.height
      canvas.width = viewport.width

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      }
      
      await page.render(renderContext).promise
    } catch (err) {
      console.error('Error rendering page:', err)
    }
  }

  useEffect(() => {
    if (pdf && currentPage) {
      renderPage(pdf, currentPage, scale)
    }
  }, [pdf, currentPage, scale])

  const nextPage = () => {
    const maxPage = previewMode === 'limited' ? maxAllowedPages : totalPages
    if (currentPage < maxPage) {
      setCurrentPage(currentPage + 1)
    }
  }

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const zoomIn = () => {
    if (scale < 3) {
      setScale(scale + 0.25)
    }
  }

  const zoomOut = () => {
    if (scale > 0.5) {
      setScale(scale - 0.25)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-white/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-5xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-gray-900">PDF Preview</h3>
            {totalPages > 0 && (
              <span className="text-sm text-gray-600">
                Page {currentPage} of {previewMode === 'limited' ? maxAllowedPages : totalPages}
                {previewMode === 'limited' && (
                  <span className="ml-2 text-xs text-orange-600">(Preview: {maxAllowedPages}/{totalPages} pages)</span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <button
              onClick={zoomOut}
              disabled={scale <= 0.5}
              className="p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
              title="Zoom Out"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <span className="text-sm text-gray-600 min-w-[60px] text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={zoomIn}
              disabled={scale >= 3}
              className="p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
              title="Zoom In"
            >
              <ZoomIn className="w-5 h-5" />
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition ml-4"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PDF Canvas */}
        <div className="flex-1 overflow-auto bg-gray-100 p-4">
          {loading && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading PDF...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-red-600">
                <p className="font-semibold mb-2">Error</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          {!loading && !error && (
            <div className="flex justify-center">
              <canvas 
                id="pdf-canvas" 
                className="shadow-lg bg-white"
                style={{ maxWidth: '100%', height: 'auto' }}
              />
            </div>
          )}
        </div>

        {/* Navigation Footer */}
        {totalPages > 0 && (
          <div className="flex items-center justify-center gap-4 p-4 border-t bg-white">
            <button
              onClick={prevPage}
              disabled={currentPage === 1}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max={previewMode === 'limited' ? maxAllowedPages : totalPages}
                value={currentPage}
                onChange={(e) => {
                  const page = parseInt(e.target.value)
                  const maxPage = previewMode === 'limited' ? maxAllowedPages : totalPages
                  if (page >= 1 && page <= maxPage) {
                    setCurrentPage(page)
                  }
                }}
                className="w-16 px-2 py-1 border rounded text-center"
              />
              <span className="text-gray-600">/ {previewMode === 'limited' ? maxAllowedPages : totalPages}</span>
            </div>

            <button
              onClick={nextPage}
              disabled={currentPage === (previewMode === 'limited' ? maxAllowedPages : totalPages)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Watermark/Notice */}
        <div className={`px-4 py-2 border-t text-center ${
          previewMode === 'limited' 
            ? 'bg-orange-50 border-orange-200' 
            : 'bg-yellow-50 border-yellow-200'
        }`}>
          <p className={`text-sm ${
            previewMode === 'limited' ? 'text-orange-800' : 'text-yellow-800'
          }`}>
            {previewMode === 'limited' ? (
              <>
                <strong>Limited Preview:</strong> Showing only {maxAllowedPages} of {totalPages} pages. Purchase to access the full ebook.
              </>
            ) : (
              <>
                <strong>Preview Mode:</strong> This is a free resource. No download option available.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

export default PDFPreview
