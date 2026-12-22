import { useState, useEffect, useRef, useCallback } from 'react'
import { X, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Bookmark, BookmarkCheck, Maximize, Minimize, Loader2 } from 'lucide-react'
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
  const [bookmarks, setBookmarks] = useState([])
  const [isMobile, setIsMobile] = useState(false)
  const [user, setUser] = useState(null)
  const [progressLoaded, setProgressLoaded] = useState(false)
  const [bookView, setBookView] = useState(true) // Two-page book view
  
  // Page rendering cache - reduced quality
  const [pageCache, setPageCache] = useState({})
  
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
      setError('Failed to load PDF. Please try again.')
      setLoading(false)
    }
  }, [pdfUrl, initializePDFWorker])

  // Load PDF on mount
  useEffect(() => {
    loadPDF()
    
    return () => {
      renderTasksRef.current.forEach(task => {
        if (task && task.cancel) task.cancel()
      })
      renderTasksRef.current.clear()
      setPageCache({})
    }
  }, [loadPDF])

  // Load bookmarks
  useEffect(() => {
    if (user && ebookId) {
      loadBookmarks()
    }
  }, [user, ebookId])

  // Load reading progress
  useEffect(() => {
    if (user && ebookId && numPages > 0 && !progressLoaded) {
      loadReadingProgress()
    }
  }, [numPages])

  // Auto-save progress
  useEffect(() => {
    if (!progressLoaded || !user) return
    
    const timeoutId = setTimeout(() => {
      saveReadingProgress()
    }, 5000)
    
    return () => clearTimeout(timeoutId)
  }, [currentPage])

  // Render BOTH current and next page for book view
  useEffect(() => {
    if (!pdfDoc || currentPage < 0 || currentPage >= numPages) return
    
    // Render current page (left page)
    if (!pageCache[currentPage]) {
      renderPage(currentPage)
    }
    
    // Render next page (right page) if not last page and in book view
    if (bookView && !isMobile && currentPage + 1 < numPages && !pageCache[currentPage + 1]) {
      renderPage(currentPage + 1)
    }
  }, [currentPage, pdfDoc, numPages, bookView, isMobile])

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

  // Render page with BALANCED quality
  const renderPage = useCallback(async (pageNum) => {
    if (!pdfDoc || pageNum < 0 || pageNum >= numPages || pageCache[pageNum]) return

    if (renderTasksRef.current.has(pageNum)) {
      const existing = renderTasksRef.current.get(pageNum)
      if (existing && existing.cancel) existing.cancel()
    }

    try {
      const page = await pdfDoc.getPage(pageNum + 1)
      
      // BALANCED QUALITY - scale 1.2 for good readability
      const scale = 1.2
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
      
      // Add watermark
      if (userEmail && isPurchased) {
        context.font = '11px Arial'
        context.fillStyle = 'rgba(128, 128, 128, 0.25)'
        context.fillText(userEmail, 25, canvasHeight - 25)
      }

      // Good JPEG quality
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
      const url = URL.createObjectURL(blob)

      setPageCache(prev => ({ ...prev, [pageNum]: url }))
    } catch (err) {
      if (err.name !== 'RenderingCancelledException') {
        console.error('Error rendering page:', pageNum, err)
      }
      renderTasksRef.current.delete(pageNum)
    }
  }, [pdfDoc, numPages, userEmail, isPurchased])

  const goToPage = (page) => {
    const targetPage = typeof page === 'number' ? page : parseInt(page)
    if (isNaN(targetPage) || targetPage < 0 || targetPage >= numPages || targetPage === currentPage) {
      return
    }
    setCurrentPage(targetPage)
  }

  const goToPreviousPage = () => {
    if (bookView && !isMobile && currentPage >= 2) {
      setCurrentPage(currentPage - 2)  // Jump 2 pages in book view
    } else if (currentPage > 0) {
      setCurrentPage(currentPage - 1)
    }
  }

  const goToNextPage = () => {
    if (bookView && !isMobile && currentPage + 2 < numPages) {
      setCurrentPage(currentPage + 2)  // Jump 2 pages in book view
    } else if (currentPage < numPages - 1) {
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

  const toggleFullscreen = () => {
    if (isFullscreen) {
      if (document.exitFullscreen) {
        document.exitFullscreen()
      }
      setIsFullscreen(false)
    } else {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen()
      }
      setIsFullscreen(true)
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
    <div ref={containerRef} className="fixed inset-0 bg-[#1a1a1a] z-50 flex flex-col">
      {/* Top Bar */}
      <div className="bg-[#2d2d2d] text-white px-4 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition flex-shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-semibold truncate">{title}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleBookmark}
            className={`p-2 hover:bg-white/10 rounded-lg transition ${isBookmarked ? 'text-[#F5C542]' : 'text-white'}`}
            title={isBookmarked ? 'Remove Bookmark' : 'Add Bookmark'}
          >
            {isBookmarked ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 hover:bg-white/10 rounded-lg transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Book View - Two Pages Side by Side */}
      <div className="flex-1 flex items-center justify-center overflow-hidden bg-[#1a1a1a] p-8">
        {bookView && !isMobile ? (
          /* Desktop: Two-Page Book Layout */
          <div className="flex gap-4 h-full items-center justify-center max-w-7xl">
            {/* Left Page */}
            <div className="flex-1 h-full flex items-center justify-center">
              {pageCache[currentPage] ? (
                <img
                  src={pageCache[currentPage]}
                  alt={`Page ${currentPage + 1}`}
                  className="max-w-full max-h-full object-contain shadow-2xl rounded"
                  draggable={false}
                  style={{
                    userSelect: 'none',
                    WebkitUserDrag: 'none'
                  }}
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-8 bg-white/5 rounded-lg">
                  <Loader2 className="w-12 h-12 text-white/50 animate-spin mb-4" />
                  <p className="text-white/50 text-sm">Loading page {currentPage + 1}...</p>
                </div>
              )}
            </div>

            {/* Right Page */}
            {currentPage + 1 < numPages && (
              <div className="flex-1 h-full flex items-center justify-center">
                {pageCache[currentPage + 1] ? (
                  <img
                    src={pageCache[currentPage + 1]}
                    alt={`Page ${currentPage + 2}`}
                    className="max-w-full max-h-full object-contain shadow-2xl rounded"
                    draggable={false}
                    style={{
                      userSelect: 'none',
                      WebkitUserDrag: 'none'
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 bg-white/5 rounded-lg">
                    <Loader2 className="w-12 h-12 text-white/50 animate-spin mb-4" />
                    <p className="text-white/50 text-sm">Loading page {currentPage + 2}...</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Mobile: Single Page */
          <div className="w-full h-full flex items-center justify-center">
            {pageCache[currentPage] ? (
              <img
                src={pageCache[currentPage]}
                alt={`Page ${currentPage + 1}`}
                className="max-w-full max-h-full object-contain shadow-2xl"
                draggable={false}
                style={{
                  userSelect: 'none',
                  WebkitUserDrag: 'none'
                }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-8 bg-white/5 rounded-lg">
                <Loader2 className="w-12 h-12 text-white/50 animate-spin mb-4" />
                <p className="text-white/50 text-sm">Loading page {currentPage + 1}...</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="bg-[#2d2d2d] border-t border-white/10 px-4 py-3 shadow-lg">
        <div className="flex items-center justify-between max-w-5xl mx-auto gap-4">
          {/* Navigation Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={goToFirstPage}
              disabled={currentPage === 0}
              className="p-2 hover:bg-white/10 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-white"
              title="First Page"
            >
              <ChevronsLeft className="w-5 h-5" />
            </button>
            <button
              onClick={goToPreviousPage}
              disabled={currentPage === 0}
              className="p-2 hover:bg-white/10 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-white"
              title="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Page Info */}
          <div className="flex items-center gap-4 flex-1 justify-center">
            <span className="text-sm font-medium whitespace-nowrap text-white">
              Page {currentPage + 1} {bookView && !isMobile && currentPage + 1 < numPages && `- ${currentPage + 2}`} / {numPages}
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
              className="w-20 px-2 py-1 bg-white/10 border border-white/20 rounded text-center text-sm focus:outline-none focus:border-white/40 focus:ring-2 focus:ring-white/20 text-white"
              placeholder="Go to"
            />
          </div>

          {/* Next/Last Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={goToNextPage}
              disabled={currentPage >= numPages - 1}
              className="p-2 hover:bg-white/10 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-white"
              title="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              onClick={goToLastPage}
              disabled={currentPage >= numPages - 1}
              className="p-2 hover:bg-white/10 rounded-lg transition disabled:opacity-30 disabled:cursor-not-allowed text-white"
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
