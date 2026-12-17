import { useState, useEffect, useRef, useCallback } from 'react'
import { X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Loader2, FileText, Grid, Columns, Download } from 'lucide-react'
import * as XLSX from 'xlsx'
import mammoth from 'mammoth'

// PDF.js will be imported dynamically
let pdfjsLib = null

const UnifiedDocumentViewer = ({ 
  fileUrl, 
  fileType, // 'pdf', 'doc', 'docx', 'xls', 'xlsx'
  title,
  onClose,
  allowDownload = false,
  fileName = 'document',
  previewMode = 'full', // 'full' or 'limited'
  previewPages = 0, // Number of pages or percentage
  previewType = 'pages' // 'pages' or 'percentage'
}) => {
  // Common state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [viewMode, setViewMode] = useState('scroll') // 'scroll' or 'single'
  
  // PDF-specific state
  const [pdfDoc, setPdfDoc] = useState(null)
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageCache, setPageCache] = useState({})
  const [pageThumbnails, setPageThumbnails] = useState({})
  const [visiblePages, setVisiblePages] = useState(new Set([0])) // Track all visible pages in scroll mode
  const [visiblePage, setVisiblePage] = useState(0) // Track primary visible page
  const [pageDimensions, setPageDimensions] = useState({}) // Store page dimensions for placeholders
  
  // DOC-specific state
  const [docContent, setDocContent] = useState('')
  
  // Excel-specific state
  const [sheets, setSheets] = useState([])
  const [currentSheet, setCurrentSheet] = useState(0)
  const [sheetData, setSheetData] = useState([])
  
  // UI state
  const [showMinimap, setShowMinimap] = useState(true)
  
  // Refs
  const containerRef = useRef(null)
  const renderTasksRef = useRef(new Map())
  const scrollContainerRef = useRef(null)
  const pageRefsRef = useRef([]) // Refs to each page element for scroll mode
  const observerRef = useRef(null) // Intersection observer for lazy loading

  // Calculate effective preview limit
  const getEffectivePreviewLimit = () => {
    if (previewMode !== 'limited' || previewPages === 0) {
      return -1 // No limit
    }
    
    if (previewType === 'percentage' && numPages > 0) {
      return Math.floor((previewPages / 100) * numPages)
    }
    
    return previewPages // Absolute page count
  }

  const effectivePreviewLimit = getEffectivePreviewLimit()

  // Check if a page is locked (beyond preview limit)
  const isPageLocked = (pageNum) => {
    return previewMode === 'limited' && effectivePreviewLimit > 0 && pageNum >= effectivePreviewLimit
  }

  // Initialize PDF.js worker
  const initializePDFWorker = useCallback(async () => {
    if (!pdfjsLib) {
      const pdfModule = await import('pdfjs-dist')
      pdfjsLib = pdfModule
      const pdfjs = pdfModule.default || pdfModule
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
    }
  }, [])

  // Load PDF document
  const loadPDF = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      await initializePDFWorker()

      const pdfjs = pdfjsLib.default || pdfjsLib
      const loadingTask = pdfjs.getDocument(fileUrl)
      const pdf = await loadingTask.promise
      
      setPdfDoc(pdf)
      setNumPages(pdf.numPages)
      setLoading(false)
    } catch (err) {
      console.error('Error loading PDF:', err)
      setError('Failed to load PDF. Please try again.')
      setLoading(false)
    }
  }, [fileUrl, initializePDFWorker])

  // Load DOC/DOCX document
  const loadDoc = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(fileUrl)
      const arrayBuffer = await response.arrayBuffer()
      
      const result = await mammoth.convertToHtml({ arrayBuffer })
      setDocContent(result.value)
      setLoading(false)
    } catch (err) {
      console.error('Error loading document:', err)
      setError('Failed to load document. Please try again.')
      setLoading(false)
    }
  }, [fileUrl])

  // Load Excel document
  const loadExcel = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(fileUrl)
      const arrayBuffer = await response.arrayBuffer()
      
      const workbook = XLSX.read(arrayBuffer, { type: 'array' })
      const sheetNames = workbook.SheetNames
      
      setSheets(sheetNames)
      
      if (sheetNames.length > 0) {
        const firstSheet = workbook.Sheets[sheetNames[0]]
        const data = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })
        setSheetData(data)
      }
      
      setLoading(false)
    } catch (err) {
      console.error('Error loading Excel:', err)
      setError('Failed to load Excel file. Please try again.')
      setLoading(false)
    }
  }, [fileUrl])

  // Load document based on type
  useEffect(() => {
    if (!fileUrl || !fileType) return

    const type = fileType.toLowerCase()
    
    if (type === 'pdf') {
      loadPDF()
    } else if (type === 'doc' || type === 'docx') {
      loadDoc()
    } else if (type === 'xls' || type === 'xlsx') {
      loadExcel()
    } else {
      setError('Unsupported file type')
      setLoading(false)
    }

    return () => {
      // Cleanup
      renderTasksRef.current.forEach(task => {
        if (task && task.cancel) task.cancel()
      })
      renderTasksRef.current.clear()
      setPageCache({})
      setPageThumbnails({})
    }
  }, [fileUrl, fileType, loadPDF, loadDoc, loadExcel])

  // Render PDF page with optimizations
  const renderPage = useCallback(async (pageNum, isThumbnail = false) => {
    if (!pdfDoc || pageNum < 0 || pageNum >= numPages) return null

    const cache = isThumbnail ? pageThumbnails : pageCache
    if (cache[pageNum]) return cache[pageNum]

    if (renderTasksRef.current.has(`${pageNum}-${isThumbnail}`)) {
      const existing = renderTasksRef.current.get(`${pageNum}-${isThumbnail}`)
      if (existing && existing.cancel) existing.cancel()
    }

    try {
      const page = await pdfDoc.getPage(pageNum + 1)
      
      // Balanced high quality rendering
      const devicePixelRatio = isThumbnail ? 1 : 2  // Use 2x for sharp rendering without memory issues
      const scale = isThumbnail ? 0.2 : zoom * 1.5  // Balanced scale for clarity
      const viewport = page.getViewport({ scale })
      
      // Store dimensions for placeholders
      if (!isThumbnail && !pageDimensions[pageNum]) {
        setPageDimensions(prev => ({
          ...prev,
          [pageNum]: { width: viewport.width, height: viewport.height }
        }))
      }
      
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { 
        alpha: false,
        willReadFrequently: false // Performance optimization
      })
      
      // Apply devicePixelRatio for higher quality
      canvas.height = viewport.height * devicePixelRatio
      canvas.width = viewport.width * devicePixelRatio
      canvas.style.height = viewport.height + 'px'
      canvas.style.width = viewport.width + 'px'
      
      // Scale the context for high DPI
      context.scale(devicePixelRatio, devicePixelRatio)

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      }

      const renderTask = page.render(renderContext)
      renderTasksRef.current.set(`${pageNum}-${isThumbnail}`, renderTask)
      
      await renderTask.promise
      renderTasksRef.current.delete(`${pageNum}-${isThumbnail}`)

      // High quality export with JPEG for better performance
      const quality = isThumbnail ? 0.6 : 0.92  // High quality JPEG
      const imageFormat = 'image/jpeg'  // JPEG for better memory usage
      const blob = await new Promise(resolve => canvas.toBlob(resolve, imageFormat, quality))
      const url = URL.createObjectURL(blob)

      if (isThumbnail) {
        setPageThumbnails(prev => ({ ...prev, [pageNum]: url }))
      } else {
        // Limit cache size to prevent memory issues - keep only 3 pages
        setPageCache(prev => {
          const cached = { ...prev, [pageNum]: url }
          const cachedPages = Object.keys(cached)
          
          // If cache exceeds 3 pages, remove oldest pages
          if (cachedPages.length > 3) {
            const sortedPages = cachedPages.map(Number).sort((a, b) => a - b)
            const currentPageIdx = sortedPages.indexOf(pageNum)
            
            // Keep current page and 1 page before/after
            const keepPages = new Set()
            for (let i = Math.max(0, currentPageIdx - 1); i <= Math.min(sortedPages.length - 1, currentPageIdx + 1); i++) {
              keepPages.add(sortedPages[i])
            }
            
            // Remove pages not in keep set and revoke their URLs
            cachedPages.forEach(p => {
              if (!keepPages.has(Number(p))) {
                URL.revokeObjectURL(cached[p])
                delete cached[p]
              }
            })
          }
          
          return cached
        })
      }
      
      return url
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') {
        console.error('Error rendering page:', pageNum, err)
      }
      renderTasksRef.current.delete(`${pageNum}-${isThumbnail}`)
      return null
    }
  }, [pdfDoc, numPages, zoom, pageCache, pageThumbnails, pageDimensions])

  // Preload nearby pages for PDF (single page mode)
  useEffect(() => {
    if (pdfDoc && currentPage >= 0 && fileType === 'pdf' && viewMode === 'single') {
      for (let i = -2; i <= 2; i++) {
        const pageNum = currentPage + i
        if (pageNum >= 0 && pageNum < numPages && !pageCache[pageNum]) {
          renderPage(pageNum, false)
        }
      }
    }
  }, [currentPage, pdfDoc, numPages, pageCache, fileType, renderPage, viewMode])

  // Lazy load visible pages in scroll mode with Intersection Observer
  useEffect(() => {
    if (pdfDoc && fileType === 'pdf' && viewMode === 'scroll' && numPages > 0) {
      // Load first page immediately
      renderPage(0, false)
      
      // Set up Intersection Observer for lazy loading
      const options = {
        root: scrollContainerRef.current,
        rootMargin: '400px', // Load pages 400px before they become visible
        threshold: 0.01
      }
      
      const callback = (entries) => {
        const newVisiblePages = new Set(visiblePages)
        
        entries.forEach(entry => {
          const pageNum = parseInt(entry.target.dataset.pageNum, 10)
          
          if (entry.isIntersecting) {
            newVisiblePages.add(pageNum)
            
            // Load this page and nearby pages
            const pagesToLoad = []
            for (let offset = -1; offset <= 1; offset++) {
              const targetPage = pageNum + offset
              if (targetPage >= 0 && targetPage < numPages && !pageCache[targetPage]) {
                pagesToLoad.push(targetPage)
              }
            }
            
            // Load pages without blocking
            pagesToLoad.forEach(p => renderPage(p, false))
            
            // Update primary visible page (topmost visible page)
            if (entry.boundingClientRect.top >= 0 || 
                (entry.boundingClientRect.top < 0 && entry.boundingClientRect.bottom > 100)) {
              setVisiblePage(pageNum)
            }
          } else {
            newVisiblePages.delete(pageNum)
          }
        })
        
        setVisiblePages(newVisiblePages)
      }
      
      observerRef.current = new IntersectionObserver(callback, options)
      
      // Observe all page elements
      pageRefsRef.current.forEach((pageEl) => {
        if (pageEl) {
          observerRef.current.observe(pageEl)
        }
      })
      
      return () => {
        if (observerRef.current) {
          observerRef.current.disconnect()
        }
      }
    }
  }, [pdfDoc, fileType, viewMode, numPages, renderPage, pageCache, visiblePages])

  // Scroll to page in scroll mode
  const scrollToPage = (pageNum) => {
    if (viewMode === 'scroll' && pageRefsRef.current[pageNum]) {
      pageRefsRef.current[pageNum].scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      })
    } else {
      setCurrentPage(pageNum)
    }
  }

  // Generate all thumbnails for PDF
  useEffect(() => {
    if (pdfDoc && numPages > 0 && fileType === 'pdf') {
      for (let i = 0; i < Math.min(numPages, 50); i++) {
        if (!pageThumbnails[i]) {
          renderPage(i, true)
        }
      }
    }
  }, [pdfDoc, numPages, pageThumbnails, fileType, renderPage])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (fileType === 'pdf') {
        if (viewMode === 'single') {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (currentPage > 0) setCurrentPage(currentPage - 1)
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault()
            if (currentPage < numPages - 1) setCurrentPage(currentPage + 1)
          }
        } else if (viewMode === 'scroll') {
          // In scroll mode, arrow keys scroll the container
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            scrollContainerRef.current?.scrollBy({ top: -100, behavior: 'smooth' })
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            scrollContainerRef.current?.scrollBy({ top: 100, behavior: 'smooth' })
          } else if (e.key === 'PageUp') {
            e.preventDefault()
            if (visiblePage > 0) scrollToPage(visiblePage - 1)
          } else if (e.key === 'PageDown') {
            e.preventDefault()
            if (visiblePage < numPages - 1) scrollToPage(visiblePage + 1)
          }
        }
      }
      
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        setZoom(prev => Math.min(prev + 0.25, 2))
      } else if (e.key === '-') {
        e.preventDefault()
        setZoom(prev => Math.max(prev - 0.25, 0.5))
      } else if (e.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [currentPage, numPages, fileType, onClose, viewMode, visiblePage])

  // Change sheet for Excel
  const handleSheetChange = (index) => {
    setCurrentSheet(index)
    // Load sheet data here if needed
  }

  // Download handler
  const handleDownload = async () => {
    try {
      const response = await fetch(fileUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading file:', error)
      alert('Failed to download file. Please try again.')
    }
  }

  // Zoom handlers
  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.25, 2))
    if (fileType === 'pdf') {
      setPageCache({})
    }
  }

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.25, 0.5))
    if (fileType === 'pdf') {
      setPageCache({})
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex items-center justify-center">
        <div className="text-center text-gray-900">
          <Loader2 className="w-16 h-16 animate-spin mx-auto mb-4" />
          <p className="text-xl">Loading document...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex items-center justify-center">
        <div className="text-center text-gray-900 max-w-md">
          <p className="text-2xl mb-4">❌ {error}</p>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="fixed inset-0 bg-white z-50 flex flex-col">
      {/* Top Bar */}
      <div className="bg-gray-800 text-white px-4 py-3 flex items-center justify-between shadow-lg border-b border-gray-700">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold truncate max-w-md">{title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {allowDownload && (
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition text-white font-medium"
              title="Download"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
          )}

          <button
            onClick={() => setShowMinimap(!showMinimap)}
            className={`p-2 rounded-lg transition ${showMinimap ? 'bg-blue-600 text-white' : 'hover:bg-gray-700 text-gray-300'}`}
            title="Toggle Minimap"
          >
            <Grid className="w-5 h-5" />
          </button>

          {fileType === 'pdf' && (
            <>
              <button
                onClick={() => setViewMode(viewMode === 'scroll' ? 'single' : 'scroll')}
                className={`p-2 rounded-lg transition ${viewMode === 'scroll' ? 'bg-blue-600 text-white' : 'hover:bg-gray-700 text-gray-300'}`}
                title={viewMode === 'scroll' ? 'Switch to Single Page' : 'Switch to Scroll View'}
              >
                <Columns className="w-5 h-5" />
              </button>

              {/* Page Navigation Input */}
              <div className="flex items-center gap-2 px-3 py-1 bg-gray-700 rounded-lg">
                <button
                  onClick={() => viewMode === 'scroll' ? scrollToPage(Math.max(0, visiblePage - 1)) : setCurrentPage(prev => Math.max(0, prev - 1))}
                  disabled={viewMode === 'scroll' ? visiblePage === 0 : currentPage === 0}
                  className="p-1 hover:bg-gray-600 rounded transition disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    max={numPages}
                    defaultValue={viewMode === 'scroll' ? visiblePage + 1 : currentPage + 1}
                    key={viewMode === 'scroll' ? visiblePage : currentPage}
                    onBlur={(e) => {
                      const page = parseInt(e.target.value) - 1
                      if (!isNaN(page) && page >= 0 && page < numPages) {
                        if (viewMode === 'scroll') {
                          scrollToPage(page)
                        } else {
                          setCurrentPage(page)
                        }
                      } else {
                        // Reset to current page if invalid
                        e.target.value = (viewMode === 'scroll' ? visiblePage : currentPage) + 1
                      }
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation() // Prevent keyboard shortcuts
                      if (e.key === 'Enter') {
                        const page = parseInt(e.target.value) - 1
                        if (!isNaN(page) && page >= 0 && page < numPages) {
                          if (viewMode === 'scroll') {
                            scrollToPage(page)
                          } else {
                            setCurrentPage(page)
                          }
                          e.target.blur()
                        }
                      }
                    }}
                    onClick={(e) => e.target.select()}
                    className="w-14 px-2 py-1 bg-gray-600 text-white text-sm border border-gray-500 rounded text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                    title="Enter page number and press Enter"
                  />
                  <span className="text-xs text-gray-300">/ {numPages}</span>
                </div>
                
                <button
                  onClick={() => viewMode === 'scroll' ? scrollToPage(Math.min(numPages - 1, visiblePage + 1)) : setCurrentPage(prev => Math.min(numPages - 1, prev + 1))}
                  disabled={viewMode === 'scroll' ? visiblePage >= numPages - 1 : currentPage >= numPages - 1}
                  className="p-1 hover:bg-gray-600 rounded transition disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Next Page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          <div className="border-l border-gray-600 h-8 mx-1"></div>

          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-gray-700 rounded-lg transition disabled:opacity-30"
            disabled={zoom <= 0.5}
            title="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm px-2 min-w-[60px] text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-gray-700 rounded-lg transition disabled:opacity-30"
            disabled={zoom >= 2}
            title="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Preview Limit Warning Banner */}
      {previewMode === 'limited' && effectivePreviewLimit > 0 && fileType === 'pdf' && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-2 flex items-center justify-center gap-2 shadow-lg">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <span className="font-semibold">
            ⚠️ Limited Preview: Showing only {effectivePreviewLimit} of {numPages} pages
            {previewType === 'percentage' && ` (${previewPages}%)`}
          </span>
          <span className="hidden md:inline text-sm opacity-90">
            • Purchase to unlock full access
          </span>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Minimap Sidebar */}
        {showMinimap && (
          <div className="w-56 bg-gray-800 border-r border-gray-700 overflow-y-auto">
            <div className="p-3">
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Grid className="w-4 h-4" />
                {fileType === 'pdf' ? 'Pages' : fileType === 'xlsx' || fileType === 'xls' ? 'Sheets' : 'Navigation'}
              </h3>
              
              {/* PDF Pages */}
              {fileType === 'pdf' && (
                <div className="space-y-2">
                  {Array.from({ length: numPages }, (_, i) => i).map(pageNum => (
                    <button
                      key={pageNum}
                      onClick={() => scrollToPage(pageNum)}
                      className={`w-full p-2 rounded text-left flex items-center gap-2 transition ${
                        (viewMode === 'scroll' ? visiblePage : currentPage) === pageNum
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {pageThumbnails[pageNum] ? (
                        <img 
                          src={pageThumbnails[pageNum]} 
                          alt={`Page ${pageNum + 1}`}
                          className="w-10 h-14 object-cover rounded shadow-sm border border-gray-600"
                        />
                      ) : (
                        <div className="w-10 h-14 bg-gray-600 rounded flex items-center justify-center border border-gray-600">
                          <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
                        </div>
                      )}
                      <span className="text-xs">Page {pageNum + 1}</span>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Excel Sheets */}
              {(fileType === 'xlsx' || fileType === 'xls') && (
                <div className="space-y-2">
                  {sheets.map((sheetName, index) => (
                    <button
                      key={index}
                      onClick={() => handleSheetChange(index)}
                      className={`w-full p-3 rounded text-left transition ${
                        index === currentSheet
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      <span className="text-sm">{sheetName}</span>
                    </button>
                  ))}
                </div>
              )}
              
              {/* DOC/DOCX Navigation */}
              {(fileType === 'doc' || fileType === 'docx') && (
                <div className="text-gray-400 text-sm p-3">
                  <p>Scroll document to navigate</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Document Display Area */}
        <div 
          ref={scrollContainerRef}
          className="flex-1 overflow-auto bg-gray-100 p-6"
          style={{
            willChange: 'scroll-position', // Performance optimization for scrolling
            scrollBehavior: 'smooth'
          }}
        >
          {/* PDF Display */}
          {fileType === 'pdf' && viewMode === 'single' && (
            <div className="flex flex-col items-center justify-center min-h-full">
              <div className="bg-white shadow-2xl rounded-lg max-w-full relative">
                {pageCache[currentPage] ? (
                  <div className="relative">
                    <img
                      src={pageCache[currentPage]}
                      alt={`Page ${currentPage + 1}`}
                      className={`max-w-full h-auto rounded-lg select-none ${isPageLocked(currentPage) ? 'blur-md' : ''}`}
                      draggable={false}
                      style={{
                        maxHeight: 'calc(100vh - 150px)',
                        width: 'auto',
                        filter: isPageLocked(currentPage) ? 'blur(8px) brightness(0.7)' : 'none'
                      }}
                    />
                    
                    {/* Locked Overlay for Single Page Mode */}
                    {isPageLocked(currentPage) && (
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/40 to-black/80 rounded-lg flex items-center justify-center">
                        <div className="text-center px-6 py-8 bg-white/95 rounded-xl shadow-2xl max-w-md mx-4">
                          <div className="mb-4">
                            <div className="w-16 h-16 mx-auto bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                            </div>
                          </div>
                          <h3 className="text-xl font-bold text-gray-900 mb-2">
                            🔒 Content Locked
                          </h3>
                          <p className="text-gray-700 mb-1 font-medium">
                            Preview Limited to {effectivePreviewLimit} {effectivePreviewLimit === 1 ? 'Page' : 'Pages'}
                          </p>
                          <p className="text-gray-600 text-sm mb-4">
                            Purchase this eBook to unlock all {numPages} pages
                          </p>
                          <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-3 mb-4">
                            <p className="text-purple-800 text-xs font-medium">
                              You're viewing page {currentPage + 1} of {numPages}
                            </p>
                          </div>
                          <button
                            onClick={onClose}
                            className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:opacity-90 transition shadow-lg"
                          >
                            Purchase to Unlock
                          </button>
                        </div>
                      </div>
                    )}
                    
                    {/* Page Number Badge */}
                    <div className={`absolute bottom-4 right-4 px-3 py-1 rounded-full text-sm font-medium ${
                      isPageLocked(currentPage) ? 'bg-red-600/90 text-white' : 'bg-gray-900/80 text-white'
                    }`}>
                      {isPageLocked(currentPage) ? '🔒 ' : ''}{currentPage + 1} / {numPages}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-20">
                    <Loader2 className="w-16 h-16 text-blue-500 animate-spin mb-4" />
                    <p className="text-gray-600">Loading page {currentPage + 1}...</p>
                  </div>
                )}
              </div>
              
              {/* Page Navigation */}
              <div className="mt-6 flex items-center gap-4 bg-gray-800 px-6 py-3 rounded-lg">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                  disabled={currentPage === 0}
                  className="p-2 hover:bg-gray-700 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-white"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-2">
                  <span className="text-white text-sm">Page</span>
                  <input
                    type="number"
                    min="1"
                    max={numPages}
                    defaultValue={currentPage + 1}
                    key={currentPage}
                    onBlur={(e) => {
                      const page = parseInt(e.target.value) - 1
                      if (!isNaN(page) && page >= 0 && page < numPages) {
                        setCurrentPage(page)
                      } else {
                        e.target.value = currentPage + 1
                      }
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === 'Enter') {
                        const page = parseInt(e.target.value) - 1
                        if (!isNaN(page) && page >= 0 && page < numPages) {
                          setCurrentPage(page)
                          e.target.blur()
                        }
                      }
                    }}
                    onClick={(e) => e.target.select()}
                    className="w-16 px-2 py-1 bg-gray-700 text-white border border-gray-600 rounded text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-white text-sm">of {numPages}</span>
                  {previewMode === 'limited' && effectivePreviewLimit > 0 && (
                    <span className="text-yellow-400 text-xs ml-2">
                      (Preview: {effectivePreviewLimit} pages)
                    </span>
                  )}
                </div>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(numPages - 1, prev + 1))}
                  disabled={currentPage >= numPages - 1}
                  className="p-2 hover:bg-gray-700 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-white"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* PDF Scroll Mode - Optimized with Lazy Loading */}
          {fileType === 'pdf' && viewMode === 'scroll' && (
            <div className="flex flex-col items-center gap-6 pb-20 bg-gray-100">
              {Array.from({ length: numPages }, (_, i) => i).map(pageNum => {
                const dimensions = pageDimensions[pageNum]
                const hasImage = pageCache[pageNum]
                const locked = isPageLocked(pageNum)
                
                // Calculate placeholder dimensions based on first loaded page or defaults
                const placeholderWidth = dimensions?.width || 800
                const placeholderHeight = dimensions?.height || 1130
                
                return (
                  <div
                    key={pageNum}
                    ref={el => pageRefsRef.current[pageNum] = el}
                    data-page-num={pageNum}
                    className="bg-white shadow-lg rounded-lg relative"
                    style={{
                      transform: `scale(${zoom})`,
                      transformOrigin: 'top center',
                      marginBottom: `${zoom !== 1 ? (zoom - 1) * 50 : 24}px`, // Add 24px spacing between pages
                      minWidth: hasImage ? 'auto' : `${placeholderWidth * zoom}px`,
                      minHeight: hasImage ? 'auto' : `${placeholderHeight * zoom}px`,
                      willChange: 'transform', // GPU acceleration
                      backfaceVisibility: 'hidden' // Prevent flickering
                    }}
                  >
                    {hasImage ? (
                      <>
                        <img
                          src={pageCache[pageNum]}
                          alt={`Page ${pageNum + 1}`}
                          className={`max-w-full h-auto rounded-lg select-none ${locked ? 'blur-md' : ''}`}
                          draggable={false}
                          loading="lazy" // Native lazy loading
                          decoding="async" // Async image decoding
                          style={{
                            imageRendering: 'auto', // Better rendering for high quality
                            filter: locked ? 'blur(8px) brightness(0.7)' : 'none'
                          }}
                        />
                        
                        {/* Locked Overlay */}
                        {locked && (
                          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/40 to-black/80 rounded-lg flex items-center justify-center backdrop-blur-sm">
                            <div className="text-center px-6 py-8 bg-white/95 rounded-xl shadow-2xl max-w-md mx-4">
                              <div className="mb-4">
                                <div className="w-16 h-16 mx-auto bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                  </svg>
                                </div>
                              </div>
                              <h3 className="text-xl font-bold text-gray-900 mb-2">
                                🔒 Content Locked
                              </h3>
                              <p className="text-gray-700 mb-1 font-medium">
                                Preview Limited to {effectivePreviewLimit} {effectivePreviewLimit === 1 ? 'Page' : 'Pages'}
                              </p>
                              <p className="text-gray-600 text-sm mb-4">
                                Purchase this eBook to unlock all {numPages} pages
                              </p>
                              <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-3 mb-4">
                                <p className="text-purple-800 text-xs font-medium">
                                  You're viewing page {pageNum + 1} of {numPages}
                                </p>
                              </div>
                              <button
                                onClick={onClose}
                                className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:opacity-90 transition shadow-lg"
                              >
                                Purchase to Unlock
                              </button>
                            </div>
                          </div>
                        )}
                        
                        {/* Page Number Badge */}
                        <div className={`absolute top-4 right-4 px-3 py-1 rounded-full text-sm font-medium ${
                          locked ? 'bg-red-600/90 text-white' : 'bg-gray-900/80 text-white'
                        }`}>
                          {locked ? '🔒 ' : ''}{pageNum + 1} / {numPages}
                        </div>
                      </>
                    ) : (
                      <div 
                        className="flex flex-col items-center justify-center"
                        style={{
                          width: `${placeholderWidth}px`,
                          height: `${placeholderHeight}px`
                        }}
                      >
                        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                        <p className="text-gray-600">Loading page {pageNum + 1}...</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          
          {/* DOC/DOCX Display */}
          {(fileType === 'doc' || fileType === 'docx') && (
            <div className="max-w-4xl mx-auto">
              <div 
                className="bg-white shadow-2xl rounded-lg p-12"
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top center',
                  minHeight: '100vh'
                }}
                dangerouslySetInnerHTML={{ __html: docContent }}
              />
            </div>
          )}
          
          {/* Excel Display */}
          {(fileType === 'xlsx' || fileType === 'xls') && (
            <div className="max-w-full mx-auto">
              <div 
                className="bg-white shadow-2xl rounded-lg p-6 overflow-auto"
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left'
                }}
              >
                <table className="min-w-full border-collapse border border-gray-300">
                  <tbody>
                    {sheetData.map((row, rowIndex) => (
                      <tr key={rowIndex} className={rowIndex === 0 ? 'bg-gray-100 font-semibold' : ''}>
                        {row.map((cell, cellIndex) => (
                          <td 
                            key={cellIndex}
                            className="border border-gray-300 px-4 py-2 text-sm"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default UnifiedDocumentViewer
