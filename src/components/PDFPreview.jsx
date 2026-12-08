import { useState, useEffect, useRef, useCallback } from 'react'
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, ChevronsLeft, ChevronsRight } from 'lucide-react'

// PDF.js will be imported dynamically
let pdfjsLib = null

const PDFPreview = ({ pdfUrl, isOpen, onClose, previewMode = 'full', previewPages = 0, previewType = 'pages' }) => {
  const [pdf, setPdf] = useState(null)
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [maxAllowedPages, setMaxAllowedPages] = useState(0)
  const [scale, setScale] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  // Page rendering cache with LRU eviction
  const [pageCache, setPageCache] = useState({})
  const cacheMaxSize = 10
  const renderTasksRef = useRef(new Map())
  const pageCacheOrderRef = useRef([])

  // Initialize PDF.js worker
  const initializePDFWorker = useCallback(async () => {
    if (!pdfjsLib) {
      const pdfModule = await import('pdfjs-dist')
      pdfjsLib = pdfModule
      
      const pdfjs = pdfModule.default || pdfModule
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
    }
  }, [])

  useEffect(() => {
    if (isOpen && pdfUrl) {
      loadPDF()
    }
    
    // Cleanup on unmount or close
    return () => {
      renderTasksRef.current.forEach(task => {
        if (task && task.cancel) task.cancel()
      })
      renderTasksRef.current.clear()
      setPageCache({})
      pageCacheOrderRef.current = []
    }
  }, [isOpen, pdfUrl])

  const loadPDF = async () => {
    setLoading(true)
    setError(null)
    
    try {
      await initializePDFWorker()
      
      const pdfjs = pdfjsLib.default || pdfjsLib
      const loadingTask = pdfjs.getDocument(pdfUrl)
      const pdfDoc = await loadingTask.promise
      
      setPdf(pdfDoc)
      setTotalPages(pdfDoc.numPages)
      
      // Calculate max allowed pages
      let maxPages = pdfDoc.numPages
      if (previewMode === 'limited') {
        if (previewPages > 0) {
          if (previewType === 'percentage') {
            maxPages = Math.ceil((previewPages / 100) * pdfDoc.numPages)
          } else {
            maxPages = Math.min(previewPages, pdfDoc.numPages)
          }
        } else {
          maxPages = Math.ceil(pdfDoc.numPages * 0.2)
        }
      }
      setMaxAllowedPages(maxPages)
      setCurrentPage(0)
    } catch (err) {
      console.error('Error loading PDF:', err)
      setError(`Failed to load PDF preview: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  // LRU Cache management
  const manageCacheSize = useCallback((newPageNum) => {
    if (!pageCacheOrderRef.current.includes(newPageNum)) {
      pageCacheOrderRef.current.push(newPageNum)
    } else {
      pageCacheOrderRef.current = pageCacheOrderRef.current.filter(p => p !== newPageNum)
      pageCacheOrderRef.current.push(newPageNum)
    }
    
    while (pageCacheOrderRef.current.length > cacheMaxSize) {
      const pageToEvict = pageCacheOrderRef.current.shift()
      setPageCache(prev => {
        const updated = { ...prev }
        delete updated[pageToEvict]
        return updated
      })
      
      if (renderTasksRef.current.has(pageToEvict)) {
        const task = renderTasksRef.current.get(pageToEvict)
        if (task && task.cancel) task.cancel()
        renderTasksRef.current.delete(pageToEvict)
      }
    }
  }, [])

  // Render page with Blob URLs
  const renderPage = useCallback(async (pageNum) => {
    if (!pdf || pageNum < 0 || pageNum >= totalPages) return null

    if (pageCache[pageNum]) return pageCache[pageNum]

    if (renderTasksRef.current.has(pageNum)) {
      const existing = renderTasksRef.current.get(pageNum)
      if (existing && existing.cancel) existing.cancel()
    }

    try {
      const page = await pdf.getPage(pageNum + 1)
      const viewport = page.getViewport({ scale: scale * 1.5 })
      
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { alpha: false })
      canvas.height = viewport.height
      canvas.width = viewport.width

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      }

      const renderTask = page.render(renderContext)
      renderTasksRef.current.set(pageNum, renderTask)
      
      await renderTask.promise
      renderTasksRef.current.delete(pageNum)
      
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92))
      const url = URL.createObjectURL(blob)

      setPageCache(prev => ({ ...prev, [pageNum]: url }))
      manageCacheSize(pageNum)
      
      return url
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') {
        console.error('Error rendering page:', pageNum, err)
      }
      renderTasksRef.current.delete(pageNum)
      return null
    }
  }, [pdf, totalPages, scale, pageCache, manageCacheSize])

  // Preload nearby pages
  useEffect(() => {
    if (pdf && currentPage >= 0) {
      const pagesToPreload = []
      
      for (let i = -1; i <= 1; i++) {
        const pageNum = currentPage + i
        if (pageNum >= 0 && pageNum < totalPages && !pageCache[pageNum]) {
          pagesToPreload.push(pageNum)
        }
      }
      
      pagesToPreload.forEach(pageNum => {
        renderPage(pageNum)
      })
    }
  }, [currentPage, pdf, totalPages, pageCache, renderPage])

  const goToPage = (page) => {
    const maxPage = previewMode === 'limited' ? maxAllowedPages - 1 : totalPages - 1
    if (page >= 0 && page <= maxPage) {
      setCurrentPage(page)
    }
  }

  const nextPage = () => {
    const maxPage = previewMode === 'limited' ? maxAllowedPages - 1 : totalPages - 1
    if (currentPage < maxPage) {
      setCurrentPage(currentPage + 1)
    }
  }

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1)
    }
  }

  const goToFirstPage = () => setCurrentPage(0)
  const goToLastPage = () => {
    const maxPage = previewMode === 'limited' ? maxAllowedPages - 1 : totalPages - 1
    setCurrentPage(maxPage)
  }

  const zoomIn = () => {
    if (scale < 2) {
      const newScale = Math.min(scale + 0.25, 2)
      setScale(newScale)
      setPageCache({})
      pageCacheOrderRef.current = []
    }
  }

  const zoomOut = () => {
    if (scale > 0.5) {
      const newScale = Math.max(scale - 0.25, 0.5)
      setScale(newScale)
      setPageCache({})
      pageCacheOrderRef.current = []
    }
  }

  if (!isOpen) return null

  const displayMaxPages = previewMode === 'limited' ? maxAllowedPages : totalPages

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-amber-50 via-orange-50 to-yellow-50 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl h-[95vh] flex flex-col shadow-2xl border border-amber-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-amber-200 bg-white text-gray-700 rounded-t-lg">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-amber-900">PDF Preview</h3>
            {totalPages > 0 && (
              <span className="text-sm text-gray-600">
                Page {currentPage + 1} of {displayMaxPages}
                {previewMode === 'limited' && (
                  <span className="ml-2 text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded border border-amber-300">
                    Limited: {maxAllowedPages}/{totalPages} pages
                  </span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <button
              onClick={zoomOut}
              disabled={scale <= 0.5}
              className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 text-gray-600"
              title="Zoom Out"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <span className="text-sm min-w-[60px] text-center text-gray-700">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={zoomIn}
              disabled={scale >= 2}
              className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 text-gray-600"
              title="Zoom In"
            >
              <ZoomIn className="w-5 h-5" />
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 hover:bg-amber-100 rounded-lg transition ml-4 text-gray-600"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PDF Display */}
        <div className="flex-1 overflow-auto bg-gradient-to-b from-amber-50 to-orange-50 p-6">
          {loading && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-amber-600 mx-auto mb-4"></div>
                <p className="text-xl text-gray-700">Loading PDF...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center bg-red-50 border border-red-300 rounded-lg p-8 max-w-md">
                <p className="font-semibold mb-2 text-xl text-red-800">Error</p>
                <p className="text-red-600">{error}</p>
              </div>
            </div>
          )}

          {!loading && !error && pdf && (
            <div className="flex justify-center items-center h-full">
              <div className="relative bg-white shadow-xl rounded-lg border border-amber-200" style={{ maxWidth: '95%', maxHeight: '95%' }}>
                {pageCache[currentPage] ? (
                  <div className="relative">
                    <img
                      src={pageCache[currentPage]}
                      alt={`Page ${currentPage + 1}`}
                      className="max-w-full max-h-full object-contain select-none rounded-lg"
                      draggable={false}
                      style={{
                        userSelect: 'none',
                        WebkitUserDrag: 'none',
                        maxHeight: 'calc(95vh - 200px)'
                      }}
                    />
                    <div className="absolute bottom-4 right-4 bg-amber-900/80 text-white px-3 py-1 rounded-full text-xs font-medium shadow-md">
                      {currentPage + 1} / {displayMaxPages}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mb-4"></div>
                    <p className="text-gray-600">Loading page {currentPage + 1}...</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Navigation Footer */}
        {totalPages > 0 && (
          <div className="flex items-center justify-between p-4 border-t border-amber-200 bg-white">
            <div className="flex items-center gap-2">
              <button
                onClick={goToFirstPage}
                disabled={currentPage === 0}
                className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
                title="First Page"
              >
                <ChevronsLeft className="w-5 h-5" />
              </button>
              <button
                onClick={prevPage}
                disabled={currentPage === 0}
                className="flex items-center gap-2 px-4 py-2 bg-amber-100 hover:bg-amber-200 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-700"
              >
                <ChevronLeft className="w-5 h-5" />
                Previous
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max={displayMaxPages}
                value={currentPage + 1}
                onChange={(e) => {
                  const page = parseInt(e.target.value) - 1
                  if (page >= 0 && page < displayMaxPages) {
                    goToPage(page)
                  }
                }}
                className="w-20 px-2 py-1 border border-amber-300 bg-amber-50 rounded text-center focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-500 text-gray-700"
              />
              <span className="text-gray-600">/ {displayMaxPages}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={nextPage}
                disabled={currentPage >= displayMaxPages - 1}
                className="flex items-center gap-2 px-4 py-2 bg-amber-100 hover:bg-amber-200 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-700"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                onClick={goToLastPage}
                disabled={currentPage >= displayMaxPages - 1}
                className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
                title="Last Page"
              >
                <ChevronsRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Watermark/Notice */}
        <div className={`px-4 py-2 border-t text-center ${
          previewMode === 'limited' 
            ? 'bg-orange-50 border-orange-200' 
            : 'bg-amber-50 border-amber-200'
        }`}>
          <p className={`text-sm ${
            previewMode === 'limited' ? 'text-orange-800' : 'text-amber-900'
          }`}>
            {previewMode === 'limited' ? (
              <>
                <strong>Limited Preview:</strong> Showing only {maxAllowedPages} of {totalPages} pages. Purchase to access the full ebook.
              </>
            ) : (
              <>
                <strong>Free Resource:</strong> This is a free resource available for viewing.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

export default PDFPreview
