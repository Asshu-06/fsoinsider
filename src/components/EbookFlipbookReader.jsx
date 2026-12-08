import { useState, useEffect, useRef, useCallback } from 'react'
import { X, ZoomIn, ZoomOut, Maximize, Minimize, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Bookmark, BookmarkCheck, Menu, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'

// PDF.js will be imported dynamically
let pdfjsLib = null

const EbookFlipbookReader = ({ 
  ebookId, 
  pdfUrl, 
  title, 
  onClose,
  userEmail = '',
  isPurchased = true 
}) => {
  // State management
  const [pdfDoc, setPdfDoc] = useState(null)
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showThumbnails, setShowThumbnails] = useState(false)
  const [bookmarks, setBookmarks] = useState([])
  const [isMobile, setIsMobile] = useState(false)
  const [user, setUser] = useState(null)
  const [progressLoaded, setProgressLoaded] = useState(false)
  
  // Page rendering cache with LRU eviction
  const [pageCache, setPageCache] = useState({})
  const [thumbnailCache, setThumbnailCache] = useState({})
  const cacheMaxSize = 20 // Maximum pages to keep in cache
  
  // Refs
  const containerRef = useRef(null)
  const saveProgressTimeoutRef = useRef(null)
  const renderTasksRef = useRef(new Map())
  const pageCacheOrderRef = useRef([])

  // Check screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Get user
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    getUser()
  }, [])

  // Initialize PDF.js worker
  const initializePDFWorker = useCallback(async () => {
    if (!pdfjsLib) {
      const pdfModule = await import('pdfjs-dist')
      pdfjsLib = pdfModule
      
      const pdfjs = pdfModule.default || pdfModule
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
    }
  }, [])

  // Load PDF
  const loadPDF = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      if (!pdfUrl) {
        throw new Error('PDF URL is not provided')
      }

      await initializePDFWorker()

      const pdfjs = pdfjsLib.default || pdfjsLib
      const loadingTask = pdfjs.getDocument(pdfUrl)
      const pdf = await loadingTask.promise
      
      setPdfDoc(pdf)
      setNumPages(pdf.numPages)
      setLoading(false)
    } catch (err) {
      console.error('Error loading PDF:', err)
      let errorMessage = 'Failed to load PDF. Please try again.'
      
      if (err.message?.includes('CORS')) {
        errorMessage = 'PDF access blocked by CORS policy. Please check storage configuration.'
      } else if (err.message?.includes('HTTP error') || err.message?.includes('404')) {
        errorMessage = 'PDF file not found or access denied.'
      } else if (err.message) {
        errorMessage = `Error: ${err.message}`
      }
      
      setError(errorMessage)
      setLoading(false)
    }
  }, [pdfUrl, initializePDFWorker])

  // Load PDF on mount
  useEffect(() => {
    loadPDF()
    
    // Cleanup on unmount
    return () => {
      // Cancel all pending render tasks
      renderTasksRef.current.forEach(task => {
        if (task && task.cancel) task.cancel()
      })
      renderTasksRef.current.clear()
      
      // Clear caches
      setPageCache({})
      setThumbnailCache({})
      pageCacheOrderRef.current = []
    }
  }, [loadPDF])

  // Load bookmarks
  useEffect(() => {
    if (user && ebookId) {
      loadBookmarks()
    }
  }, [user, ebookId])

  // Load reading progress BEFORE setting initial page
  useEffect(() => {
    if (user && ebookId && numPages > 0 && !progressLoaded) {
      loadReadingProgress()
    }
  }, [user, ebookId, numPages, progressLoaded])

  // Handle URL hash navigation (#p=5)
  useEffect(() => {
    if (numPages > 0 && !progressLoaded) {
      const hash = window.location.hash
      const match = hash.match(/#p=(\d+)/)
      if (match) {
        const pageNum = parseInt(match[1])
        if (pageNum >= 1 && pageNum <= numPages) {
          setCurrentPage(pageNum - 1)
          setProgressLoaded(true)
        }
      }
    }
  }, [numPages, progressLoaded])

  // Update URL hash when page changes
  useEffect(() => {
    if (currentPage >= 0 && numPages > 0) {
      window.history.replaceState(null, '', `#p=${currentPage + 1}`)
    }
  }, [currentPage, numPages])

  // Save reading progress (debounced)
  useEffect(() => {
    if (user && ebookId && currentPage >= 0 && progressLoaded) {
      if (saveProgressTimeoutRef.current) {
        clearTimeout(saveProgressTimeoutRef.current)
      }
      
      saveProgressTimeoutRef.current = setTimeout(() => {
        saveReadingProgress()
      }, 2000)
    }
    
    return () => {
      if (saveProgressTimeoutRef.current) {
        clearTimeout(saveProgressTimeoutRef.current)
      }
    }
  }, [currentPage, user, ebookId, progressLoaded])

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goToPreviousPage()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goToNextPage()
      } else if (e.key === 'Home') {
        e.preventDefault()
        goToFirstPage()
      } else if (e.key === 'End') {
        e.preventDefault()
        goToLastPage()
      } else if (e.key === 'Escape' && isFullscreen) {
        exitFullscreen()
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        handleZoomIn()
      } else if (e.key === '-') {
        e.preventDefault()
        handleZoomOut()
      } else if (e.key === '0') {
        e.preventDefault()
        setZoom(1)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [currentPage, numPages, isFullscreen, zoom])

  // Preload nearby pages
  useEffect(() => {
    if (pdfDoc && currentPage >= 0) {
      const pagesToPreload = []
      
      for (let i = -2; i <= 2; i++) {
        const pageNum = currentPage + i
        if (pageNum >= 0 && pageNum < numPages && !pageCache[pageNum]) {
          pagesToPreload.push(pageNum)
        }
      }
      
      pagesToPreload.forEach(pageNum => {
        renderPage(pageNum, false)
      })
    }
  }, [currentPage, pdfDoc, numPages, pageCache])

  const loadBookmarks = async () => {
    try {
      const { data, error } = await supabase
        .from('ebook_bookmarks')
        .select('*')
        .eq('user_id', user.id)
        .eq('ebook_id', ebookId)
        .order('page_number')

      if (error) throw error
      setBookmarks(data || [])
    } catch (err) {
      console.error('Error loading bookmarks:', err)
    }
  }

  const loadReadingProgress = async () => {
    try {
      const { data, error } = await supabase
        .from('ebook_reading_progress')
        .select('current_page')
        .eq('user_id', user.id)
        .eq('ebook_id', ebookId)
        .maybeSingle()

      if (error && error.code !== 'PGRST116') throw error
      
      if (data && data.current_page > 0 && data.current_page <= numPages) {
        setCurrentPage(data.current_page - 1)
      }
      setProgressLoaded(true)
    } catch (err) {
      console.error('Error loading reading progress:', err)
      setProgressLoaded(true)
    }
  }

  const saveReadingProgress = async () => {
    if (!user || !ebookId) return

    try {
      await supabase
        .from('ebook_reading_progress')
        .upsert({
          user_id: user.id,
          ebook_id: ebookId,
          current_page: currentPage + 1,
          total_pages: numPages,
          last_read_at: new Date().toISOString()
        }, {
          onConflict: 'user_id,ebook_id'
        })
    } catch (err) {
      console.error('Error saving reading progress:', err)
    }
  }

  const toggleBookmark = async () => {
    if (!user || !ebookId) {
      showToast.warning('Please login to add bookmarks')
      return
    }

    const pageNumber = currentPage + 1
    const existingBookmark = bookmarks.find(b => b.page_number === pageNumber)

    try {
      if (existingBookmark) {
        const { error } = await supabase
          .from('ebook_bookmarks')
          .delete()
          .eq('id', existingBookmark.id)

        if (error) throw error
        setBookmarks(bookmarks.filter(b => b.id !== existingBookmark.id))
        showToast.success('Bookmark removed')
      } else {
        const { data, error } = await supabase
          .from('ebook_bookmarks')
          .insert({
            user_id: user.id,
            ebook_id: ebookId,
            page_number: pageNumber
          })
          .select()
          .single()

        if (error) throw error
        setBookmarks([...bookmarks, data])
        showToast.success('Bookmark added')
      }
    } catch (err) {
      console.error('Error toggling bookmark:', err)
      showToast.error('Failed to update bookmark')
    }
  }

  const isBookmarked = bookmarks.some(b => b.page_number === currentPage + 1)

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

  // Render page with canvas (Blob URLs for efficiency)
  const renderPage = useCallback(async (pageNum, isThumbnail = false) => {
    if (!pdfDoc || pageNum < 0 || pageNum >= numPages) return null

    const cache = isThumbnail ? thumbnailCache : pageCache
    if (cache[pageNum]) return cache[pageNum]

    if (renderTasksRef.current.has(pageNum)) {
      const existing = renderTasksRef.current.get(pageNum)
      if (existing && existing.cancel) existing.cancel()
    }

    try {
      const page = await pdfDoc.getPage(pageNum + 1)
      
      const scale = isThumbnail ? 0.3 : zoom * 1.5
      const viewport = page.getViewport({ scale })
      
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
      
      if (!isThumbnail && userEmail && isPurchased) {
        context.font = '14px Arial'
        context.fillStyle = 'rgba(128, 128, 128, 0.25)'
        context.fillText(userEmail, 30, viewport.height - 30)
      }

      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92))
      const url = URL.createObjectURL(blob)

      if (isThumbnail) {
        setThumbnailCache(prev => ({ ...prev, [pageNum]: url }))
      } else {
        setPageCache(prev => ({ ...prev, [pageNum]: url }))
        manageCacheSize(pageNum)
      }
      
      return url
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') {
        console.error('Error rendering page:', pageNum, err)
      }
      renderTasksRef.current.delete(pageNum)
      return null
    }
  }, [pdfDoc, numPages, zoom, userEmail, isPurchased, pageCache, thumbnailCache, manageCacheSize])

  const goToPage = (page) => {
    if (page >= 0 && page < numPages) {
      setCurrentPage(page)
    }
  }

  const goToPreviousPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1)
    }
  }

  const goToNextPage = () => {
    if (currentPage < numPages - 1) {
      setCurrentPage(currentPage + 1)
    }
  }

  const goToFirstPage = () => setCurrentPage(0)
  const goToLastPage = () => setCurrentPage(numPages - 1)

  const handleZoomIn = () => {
    if (zoom < 2) {
      const newZoom = Math.min(zoom + 0.25, 2)
      setZoom(newZoom)
      setPageCache({})
      pageCacheOrderRef.current = []
    }
  }

  const handleZoomOut = () => {
    if (zoom > 0.5) {
      const newZoom = Math.max(zoom - 0.25, 0.5)
      setZoom(newZoom)
      setPageCache({})
      pageCacheOrderRef.current = []
    }
  }

  const enterFullscreen = () => {
    if (containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen()
      setIsFullscreen(true)
    }
  }

  const exitFullscreen = () => {
    if (document.exitFullscreen) {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  const toggleFullscreen = () => {
    if (isFullscreen) {
      exitFullscreen()
    } else {
      enterFullscreen()
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-amber-50 via-orange-50 to-yellow-50 z-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 animate-spin mx-auto mb-4 text-amber-600" />
          <p className="text-xl text-gray-700">Loading your ebook...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-gradient-to-b from-amber-50 via-orange-50 to-yellow-50 z-50 flex items-center justify-center">
        <div className="text-center max-w-2xl px-4">
          <p className="text-2xl mb-4 text-red-700">❌ {error}</p>
          <div className="text-sm text-gray-700 mb-4 bg-white border border-amber-200 p-6 rounded-lg text-left shadow-md">
            <p className="font-semibold mb-2 text-amber-900">Troubleshooting:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Check browser console for detailed error messages</li>
              <li>Verify the PDF file exists in Supabase Storage</li>
              <li>Ensure the ebooks storage bucket has proper CORS settings</li>
              <li>Try uploading the PDF again in admin panel</li>
            </ul>
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 shadow-md transition"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="fixed inset-0 bg-gradient-to-b from-amber-50 via-orange-50 to-yellow-50 z-50 flex flex-col">
      {/* Top Bar */}
      <div className="bg-white border-b border-amber-200 text-gray-700 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-amber-100 rounded-lg transition"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-semibold truncate max-w-md text-amber-900">{title}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowThumbnails(!showThumbnails)}
            className="p-2 hover:bg-amber-100 rounded-lg transition text-gray-600"
            title="Thumbnails"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={toggleBookmark}
            className={`p-2 hover:bg-amber-100 rounded-lg transition ${isBookmarked ? 'text-amber-600' : 'text-gray-600'}`}
            title={isBookmarked ? 'Remove Bookmark' : 'Add Bookmark'}
          >
            {isBookmarked ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
          </button>

          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 text-gray-600"
            disabled={zoom <= 0.5}
            title="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm px-2 min-w-[60px] text-center text-gray-700">{Math.round(zoom * 100)}%</span>
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 text-gray-600"
            disabled={zoom >= 2}
            title="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 hover:bg-amber-100 rounded-lg transition text-gray-600"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Thumbnails Sidebar */}
        {showThumbnails && (
          <div className="w-64 bg-white/90 border-r border-amber-200 overflow-y-auto p-4 backdrop-blur-sm shadow-lg">
            <h3 className="text-amber-900 font-semibold mb-4">Pages</h3>
            <div className="space-y-2">
              {Array.from({ length: numPages }, (_, i) => i).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => {
                    goToPage(pageNum)
                    setShowThumbnails(false)
                  }}
                  className={`w-full p-2 rounded text-left flex items-center justify-between transition ${
                    pageNum === currentPage
                      ? 'bg-amber-200 text-amber-900 shadow-sm'
                      : 'bg-amber-50 text-gray-700 hover:bg-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {thumbnailCache[pageNum] ? (
                      <img 
                        src={thumbnailCache[pageNum]} 
                        alt={`Page ${pageNum + 1}`}
                        className="w-12 h-16 object-cover rounded shadow-sm border border-amber-200"
                      />
                    ) : (
                      <div 
                        className="w-12 h-16 bg-amber-100 rounded flex items-center justify-center border border-amber-200"
                        ref={(el) => {
                          if (el && !thumbnailCache[pageNum]) {
                            renderPage(pageNum, true)
                          }
                        }}
                      >
                        <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                      </div>
                    )}
                    <span className="text-sm">Page {pageNum + 1}</span>
                  </div>
                  {bookmarks.some(b => b.page_number === pageNum + 1) && (
                    <BookmarkCheck className="w-4 h-4 text-amber-600" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PDF Display */}
        <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
          <div className="relative bg-white shadow-xl rounded-lg border border-amber-200" style={{
            maxWidth: '95%',
            maxHeight: '95%'
          }}>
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
                    maxHeight: 'calc(100vh - 200px)'
                  }}
                />
                <div className="absolute bottom-4 right-4 bg-amber-900/80 text-white px-3 py-1 rounded-full text-xs font-medium shadow-md">
                  {currentPage + 1} / {numPages}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-20">
                <Loader2 className="w-16 h-16 text-amber-600 animate-spin mb-4" />
                <p className="text-gray-600">Loading page {currentPage + 1}...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="bg-white border-t border-amber-200 text-gray-700 px-4 py-3 shadow-lg">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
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
              onClick={goToPreviousPage}
              disabled={currentPage === 0}
              className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="Previous Page"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm font-medium whitespace-nowrap text-gray-700">
              Page {currentPage + 1} of {numPages}
            </span>
            <input
              type="number"
              min="1"
              max={numPages}
              value={currentPage + 1}
              onChange={(e) => {
                const page = parseInt(e.target.value) - 1
                if (page >= 0 && page < numPages) {
                  goToPage(page)
                }
              }}
              className="w-20 px-2 py-1 bg-amber-50 border border-amber-300 rounded text-center focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-gray-700"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={goToNextPage}
              disabled={currentPage >= numPages - 1}
              className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="Next Page"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              onClick={goToLastPage}
              disabled={currentPage >= numPages - 1}
              className="p-2 hover:bg-amber-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="Last Page"
            >
              <ChevronsRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EbookFlipbookReader
