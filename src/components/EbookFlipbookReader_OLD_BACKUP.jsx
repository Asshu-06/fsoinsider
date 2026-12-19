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
  const [currentPage, setCurrentPage] = useState(0) // Left page in book view
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showThumbnails, setShowThumbnails] = useState(false)
  const [bookmarks, setBookmarks] = useState([])
  const [isMobile, setIsMobile] = useState(false)
  const [user, setUser] = useState(null)
  const [progressLoaded, setProgressLoaded] = useState(false)
  const [bookView, setBookView] = useState(true) // Two-page book view
  
  // Page rendering cache - reduced quality
  const [pageCache, setPageCache] = useState({})
  const [thumbnailCache, setThumbnailCache] = useState({})
  const cacheMaxSize = 10 // Reduced cache size
  
  // Refs
  const containerRef = useRef(null)
  const renderTasksRef = useRef(new Map())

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

  // Load reading progress ONCE when component mounts
  useEffect(() => {
    if (user && ebookId && numPages > 0 && !progressLoaded) {
      loadReadingProgress()
    }
  }, [numPages])  // Only depend on numPages, not user/ebookId to prevent re-runs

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

  // Update URL hash when page changes - DISABLED to prevent auto-scroll
  // useEffect(() => {
  //   if (currentPage >= 0 && numPages > 0) {
  //     window.history.replaceState(null, '', `#p=${currentPage + 1}`)
  //   }
  // }, [currentPage, numPages])

  // Save reading progress (debounced) - MANUAL TRIGGER ONLY
  const saveReadingProgress = async () => {
    if (!user || !ebookId || !progressLoaded) return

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
  
  // Auto-save on page change with heavy debounce
  useEffect(() => {
    if (!progressLoaded) return
    
    const timeoutId = setTimeout(() => {
      saveReadingProgress()
    }, 5000)  // 5 second delay
    
    return () => clearTimeout(timeoutId)
  }, [currentPage])

  // Keyboard navigation - DISABLED TO TEST
  // useEffect(() => {
  //   const handleKeyPress = (e) => {
  //     if (isChangingPage) return
  //     
  //     if (e.key === 'ArrowLeft') {
  //       e.preventDefault()
  //       goToPreviousPage()
  //     } else if (e.key === 'ArrowRight') {
  //       e.preventDefault()
  //       goToNextPage()
  //     } else if (e.key === 'Home') {
  //       e.preventDefault()
  //       goToFirstPage()
  //     } else if (e.key === 'End') {
  //       e.preventDefault()
  //       goToLastPage()
  //     } else if (e.key === 'Escape' && isFullscreen) {
  //       exitFullscreen()
  //     } else if (e.key === '+' || e.key === '=') {
  //       e.preventDefault()
  //       handleZoomIn()
  //     } else if (e.key === '-') {
  //       e.preventDefault()
  //       handleZoomOut()
  //     } else if (e.key === '0') {
  //       e.preventDefault()
  //       setZoom(1)
  //     }
  //   }

  //   window.addEventListener('keydown', handleKeyPress)
  //   return () => window.removeEventListener('keydown', handleKeyPress)
  // }, [currentPage, numPages, isFullscreen, zoom, isChangingPage])

  // Render BOTH current and next page for book view
  useEffect(() => {
    if (!pdfDoc || currentPage < 0 || currentPage >= numPages) return
    
    // Render current page (left page in book view)
    if (!pageCache[currentPage]) {
      renderPage(currentPage, false)
    }
    
    // Render next page (right page in book view) if not last page
    if (bookView && currentPage + 1 < numPages && !pageCache[currentPage + 1]) {
      renderPage(currentPage + 1, false)
    }
  }, [currentPage, pdfDoc, numPages, bookView, pageCache])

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

  // Render page with BALANCED quality - good readability without crashes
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
      
      // BALANCED QUALITY - Good quality without memory issues
      const scale = isThumbnail ? 0.25 : 1.2  // 1.2 scale for good readability
      const viewport = page.getViewport({ scale })
      
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { alpha: false })
      
      // Reasonable canvas size limits
      const maxWidth = 1000
      const maxHeight = 1400
      
      let canvasWidth = viewport.width
      let canvasHeight = viewport.height
      
      if (canvasWidth > maxWidth) {
        canvasHeight = (maxWidth / canvasWidth) * canvasHeight
        canvasWidth = maxWidth
      }
      if (canvasHeight > maxHeight) {
        canvasWidth = (maxHeight / canvasHeight) * canvasWidth
        canvasHeight = maxHeight
      }
      
      canvas.width = canvasWidth
      canvas.height = canvasHeight

      const renderContext = {
        canvasContext: context,
        viewport: page.getViewport({ scale: canvasWidth / viewport.width * scale })
      }

      const renderTask = page.render(renderContext)
      renderTasksRef.current.set(pageNum, renderTask)
      
      await renderTask.promise
      renderTasksRef.current.delete(pageNum)
      
      // Add watermark for purchased users
      if (!isThumbnail && userEmail && isPurchased) {
        context.font = '11px Arial'
        context.fillStyle = 'rgba(128, 128, 128, 0.25)'
        context.fillText(userEmail, 25, canvasHeight - 25)
      }

      // Good JPEG quality (0.85 is a sweet spot)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
      const url = URL.createObjectURL(blob)

      if (isThumbnail) {
        setThumbnailCache(prev => ({ ...prev, [pageNum]: url }))
      } else {
        setPageCache(prev => ({ ...prev, [pageNum]: url }))
      }
      
      return url
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') {
        console.error('Error rendering page:', pageNum, err)
      }
      renderTasksRef.current.delete(pageNum)
      return null
    }
  }, [pdfDoc, numPages, userEmail, isPurchased, pageCache, thumbnailCache])

  const goToPage = (page) => {
    const targetPage = typeof page === 'number' ? page : parseInt(page)
    if (isNaN(targetPage) || targetPage < 0 || targetPage >= numPages || targetPage === currentPage) {
      return
    }
    setCurrentPage(targetPage)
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

  const goToFirstPage = () => {
    if (currentPage !== 0) {
      setCurrentPage(0)
    }
  }
  
  const goToLastPage = () => {
    if (currentPage !== numPages - 1) {
      setCurrentPage(numPages - 1)
    }
  }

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
      <div className="fixed inset-0 bg-gray-50 z-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 animate-spin mx-auto mb-4 text-[#062C45]" />
          <p className="text-xl text-gray-700">Loading your ebook...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-gray-50 z-50 flex items-center justify-center">
        <div className="text-center max-w-2xl px-4">
          <p className="text-2xl mb-4 text-red-700">❌ {error}</p>
          <div className="text-sm text-gray-700 mb-4 bg-white border border-gray-200 p-6 rounded-lg text-left shadow-md">
            <p className="font-semibold mb-2 text-[#062C45]">Troubleshooting:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Check browser console for detailed error messages</li>
              <li>Verify the PDF file exists in Supabase Storage</li>
              <li>Ensure the ebooks storage bucket has proper CORS settings</li>
              <li>Try uploading the PDF again in admin panel</li>
            </ul>
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-[#062C45] text-white rounded-lg hover:bg-[#032235] shadow-md transition"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="fixed inset-0 bg-gray-50 z-50 flex flex-col">
      {/* Mobile/Desktop Responsive Top Bar */}
      <div className="bg-[#062C45] text-white px-3 md:px-4 py-2 md:py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-2 md:gap-4 min-w-0 flex-1">
          <button
            onClick={onClose}
            className="p-1.5 md:p-2 hover:bg-white/10 rounded-lg transition flex-shrink-0"
            title="Close"
          >
            <X className="w-4 h-4 md:w-5 md:h-5" />
          </button>
          <h2 className="text-sm md:text-lg font-semibold truncate">{title}</h2>
        </div>

        {/* Desktop Controls */}
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={toggleBookmark}
            className={`p-2 hover:bg-white/10 rounded-lg transition ${isBookmarked ? 'text-[#F5C542]' : 'text-white'}`}
            title={isBookmarked ? 'Remove Bookmark' : 'Add Bookmark'}
          >
            {isBookmarked ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
          </button>

          <button
            onClick={() => setShowThumbnails(!showThumbnails)}
            className="p-2 hover:bg-white/10 rounded-lg transition"
            title="Pages"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-white/10 rounded-lg transition disabled:opacity-30"
            disabled={zoom <= 0.5}
            title="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm px-2 min-w-[60px] text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-white/10 rounded-lg transition disabled:opacity-30"
            disabled={zoom >= 2}
            title="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 hover:bg-white/10 rounded-lg transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile: Bookmark + Thumbnail Toggle Only */}
        <div className="flex md:hidden items-center gap-1">
          <button
            onClick={toggleBookmark}
            className={`p-1.5 hover:bg-white/10 rounded-lg transition ${isBookmarked ? 'text-[#F5C542]' : 'text-white'}`}
            title={isBookmarked ? 'Remove Bookmark' : 'Add Bookmark'}
          >
            {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowThumbnails(!showThumbnails)}
            className="p-1.5 hover:bg-white/10 rounded-lg transition"
            title="Pages"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar (hidden on mobile) */}
        {showThumbnails && (
          <div className="hidden md:block w-64 bg-white border-r border-gray-200 overflow-y-auto p-4 shadow-lg">
            <h3 className="text-[#062C45] font-semibold mb-4">Pages</h3>
            <div className="space-y-2">
              {Array.from({ length: numPages }, (_, i) => i).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => {
                    goToPage(pageNum)
                  }}
                  className={`w-full p-2 rounded text-left flex items-center justify-between transition ${
                    pageNum === currentPage
                      ? 'bg-[#062C45] text-white shadow-sm'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {thumbnailCache[pageNum] ? (
                      <img 
                        src={thumbnailCache[pageNum]} 
                        alt={`Page ${pageNum + 1}`}
                        className="w-12 h-16 object-cover rounded shadow-sm border border-gray-200"
                      />
                    ) : (
                      <div 
                        className="w-12 h-16 bg-gray-100 rounded flex items-center justify-center border border-gray-200"
                      >
                        <Loader2 className="w-4 h-4 animate-spin text-[#062C45]" />
                      </div>
                    )}
                    <span className="text-sm">Page {pageNum + 1}</span>
                  </div>
                  {bookmarks.some(b => b.page_number === pageNum + 1) && (
                    <BookmarkCheck className="w-4 h-4 text-[#F5C542]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PDF Display - Full width on mobile - stabilized container */}
        <div className="flex-1 flex items-center justify-center overflow-hidden bg-gray-100 p-0 md:p-4" style={{ position: 'relative' }}>
          <div className="relative w-full h-full md:w-auto md:h-auto flex items-center justify-center" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
            {pageCache[currentPage] ? (
              <div className="relative h-full md:h-auto flex items-center justify-center w-full">
                <img
                  key={`page-img-${currentPage}`}
                  src={pageCache[currentPage]}
                  alt={`Page ${currentPage + 1}`}
                  className="w-full md:w-auto h-full md:h-auto md:max-h-[calc(100vh-180px)] object-contain select-none md:rounded-lg md:shadow-xl"
                  draggable={false}
                  onLoad={() => {
                    // Image loaded successfully - do nothing to prevent re-renders
                  }}
                  style={{
                    userSelect: 'none',
                    WebkitUserDrag: 'none',
                    pointerEvents: 'none',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain'
                  }}
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8">
                <Loader2 className="w-12 md:w-16 h-12 md:h-16 text-[#062C45] animate-spin mb-4" />
                <p className="text-gray-600 text-sm md:text-base">Loading page {currentPage + 1}...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="bg-white border-t border-gray-200 px-2 md:px-4 py-2 md:py-3 shadow-lg">
        <div className="flex items-center justify-between max-w-5xl mx-auto gap-2">
          {/* Navigation Buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={goToFirstPage}
              disabled={currentPage === 0}
              className="p-1.5 md:p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="First Page"
            >
              <ChevronsLeft className="w-4 h-4 md:w-5 md:h-5" />
            </button>
            <button
              onClick={goToPreviousPage}
              disabled={currentPage === 0}
              className="p-1.5 md:p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>

          {/* Page Info */}
          <div className="flex items-center gap-2 md:gap-4 flex-1 justify-center">
            <span className="text-xs md:text-sm font-medium whitespace-nowrap text-gray-700">
              {currentPage + 1} / {numPages}
            </span>
            <input
              type="number"
              min="1"
              max={numPages}
              defaultValue={currentPage + 1}
              key={currentPage}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const page = parseInt(e.target.value) - 1
                  if (page >= 0 && page < numPages) {
                    goToPage(page)
                  }
                  e.target.blur()
                }
              }}
              onBlur={(e) => {
                e.target.value = currentPage + 1
              }}
              className="w-12 md:w-20 px-1 md:px-2 py-1 bg-gray-50 border border-gray-300 rounded text-center text-xs md:text-sm focus:outline-none focus:border-[#062C45] focus:ring-2 focus:ring-[#062C45]/20 text-gray-700"
            />
          </div>

          {/* Mobile: Zoom Controls */}
          <div className="flex md:hidden items-center gap-1">
            <button
              onClick={handleZoomOut}
              disabled={zoom <= 0.5}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition disabled:opacity-30 text-gray-600"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomIn}
              disabled={zoom >= 2}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition disabled:opacity-30 text-gray-600"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Desktop: Next/Last Buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={goToNextPage}
              disabled={currentPage >= numPages - 1}
              className="p-1.5 md:p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4 md:w-5 md:h-5" />
            </button>
            <button
              onClick={goToLastPage}
              disabled={currentPage >= numPages - 1}
              className="p-1.5 md:p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-gray-600"
              title="Last Page"
            >
              <ChevronsRight className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Thumbnail Drawer (Bottom Sheet) */}
      {showThumbnails && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setShowThumbnails(false)}>
          <div 
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl max-h-[80vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-[#062C45] font-semibold">Pages</h3>
              <button
                onClick={() => setShowThumbnails(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4">
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: numPages }, (_, i) => i).map(pageNum => (
                  <button
                    key={pageNum}
                    onClick={() => {
                      goToPage(pageNum)
                      setShowThumbnails(false)
                    }}
                    className={`relative p-2 rounded-lg transition ${
                      pageNum === currentPage
                        ? 'bg-[#062C45] text-white ring-2 ring-[#062C45]'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {thumbnailCache[pageNum] ? (
                      <img 
                        src={thumbnailCache[pageNum]} 
                        alt={`Page ${pageNum + 1}`}
                        className="w-full aspect-[3/4] object-cover rounded border border-gray-200"
                      />
                    ) : (
                      <div 
                        className="w-full aspect-[3/4] bg-gray-100 rounded flex items-center justify-center border border-gray-200"
                      >
                        <Loader2 className="w-4 h-4 animate-spin text-[#062C45]" />
                      </div>
                    )}
                    <div className="text-xs mt-1">{pageNum + 1}</div>
                    {bookmarks.some(b => b.page_number === pageNum + 1) && (
                      <BookmarkCheck className="absolute top-1 right-1 w-4 h-4 text-[#F5C542]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EbookFlipbookReader
