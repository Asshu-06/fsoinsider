import { useState, useEffect, useRef } from 'react'
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, Shield, AlertTriangle } from 'lucide-react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'

// Set up PDF.js worker with error handling
try {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
} catch (error) {
  console.error('Failed to set PDF worker:', error)
}

const ProtectedPDFViewer = ({ pdfUrl, ebookTitle, ebookId, purchaseId, previewPages = 0, previewType = 'pages', totalPages = 0, onClose }) => {
  const [numPages, setNumPages] = useState(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [scale, setScale] = useState(1.0)  // Reduced from 1.2 to 1.0
  const [loading, setLoading] = useState(true)
  const [sessionValid, setSessionValid] = useState(true)
  const [pdfBlob, setPdfBlob] = useState(null)
  const [error, setError] = useState(null)
  const [renderedPages, setRenderedPages] = useState({})  // Cache for rendered pages
  const sessionCheckInterval = useRef(null)
  const viewerRef = useRef(null)
  const documentRef = useRef(null)
  const pageCanvasRef = useRef(null)

  useEffect(() => {
    // Load PDF
    loadProtectedPDF()
    
    // Verify session
    verifySession()
    
    // Set up session check interval (every 30 seconds)
    sessionCheckInterval.current = setInterval(() => {
      verifySession()
    }, 30000)

    // Disable right-click
    const handleContextMenu = (e) => {
      e.preventDefault()
      showToast.warning('Copy/paste is disabled for content protection')
      return false
    }

    // Disable keyboard shortcuts for copy
    const handleKeyDown = (e) => {
      // Disable Ctrl+C, Ctrl+A, Ctrl+P, F12, etc.
      if (
        (e.ctrlKey && (e.key === 'c' || e.key === 'a' || e.key === 'p' || e.key === 's')) ||
        (e.metaKey && (e.key === 'c' || e.key === 'a' || e.key === 'p' || e.key === 's')) ||
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'J') ||
        (e.ctrlKey && e.key === 'U')
      ) {
        e.preventDefault()
        showToast.warning('This action is disabled for content protection')
        return false
      }
    }

    // Disable text selection
    const handleSelectStart = (e) => {
      e.preventDefault()
      return false
    }

    // Add event listeners
    document.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('selectstart', handleSelectStart)

    // Cleanup
    return () => {
      clearInterval(sessionCheckInterval.current)
      document.removeEventListener('contextmenu', handleContextMenu)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('selectstart', handleSelectStart)
      
      // Revoke blob URL to free memory
      if (pdfBlob) {
        try {
          URL.revokeObjectURL(pdfBlob)
        } catch (err) {
          console.error('Error revoking blob URL:', err)
        }
      }
      
      // Clean up document reference
      if (documentRef.current) {
        try {
          documentRef.current.destroy()
        } catch (err) {
          console.error('Error destroying PDF document:', err)
        }
      }
    }
  }, [])

  const loadProtectedPDF = async () => {
    try {
      setLoading(true)
      setError(null)
      
      let fetchUrl = pdfUrl

      // If it's a storage path, get signed URL
      if (!pdfUrl.startsWith('http')) {
        const { data, error } = await supabase.storage
          .from('ebooks')
          .createSignedUrl(pdfUrl, 3600) // 1 hour expiry

        if (error) throw error
        fetchUrl = data.signedUrl
      }

      // Fetch PDF as blob to prevent direct URL access
      const response = await fetch(fetchUrl, {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache'
        }
      })
      
      if (!response.ok) {
        throw new Error(`Failed to load PDF: ${response.status} ${response.statusText}`)
      }
      
      const blob = await response.blob()
      
      // Validate blob
      if (!blob || blob.size === 0) {
        throw new Error('PDF file is empty or corrupted')
      }
      
      const blobUrl = URL.createObjectURL(blob)
      setPdfBlob(blobUrl)
      
    } catch (error) {
      console.error('Error loading PDF:', error)
      setError(error.message || 'Failed to load PDF')
      showToast.error('Failed to load PDF. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const verifySession = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setSessionValid(false)
        showToast.error('Session expired. Please login again.')
        setTimeout(() => {
          onClose()
          window.location.href = '/login'
        }, 2000)
        return
      }

      // Check if session is still valid in database
      const sessionToken = localStorage.getItem('session_token')
      if (sessionToken) {
        const { data: session, error } = await supabase
          .from('user_sessions')
          .select('is_active, expires_at')
          .eq('session_token', sessionToken)
          .single()

        if (error || !session || !session.is_active) {
          setSessionValid(false)
          showToast.error('Your session has been terminated. Another device may have logged in.')
          setTimeout(() => {
            onClose()
            window.location.href = '/login'
          }, 3000)
          return
        }

        // Update last_active timestamp
        await supabase
          .from('user_sessions')
          .update({ last_active: new Date().toISOString() })
          .eq('session_token', sessionToken)
      }

    } catch (error) {
      console.error('Session verification error:', error)
    }
  }

  const logReadingActivity = async (page) => {
    try {
      await supabase
        .from('ebook_reading_logs')
        .insert({
          user_id: (await supabase.auth.getUser()).data.user.id,
          ebook_id: ebookId,
          purchase_id: purchaseId,
          page_number: page,
          session_token: localStorage.getItem('session_token')
        })
    } catch (error) {
      console.error('Error logging activity:', error)
    }
  }

  const onDocumentLoadSuccess = ({ numPages: loadedNumPages }) => {
    try {
      setNumPages(loadedNumPages)
      setLoading(false)
      setError(null)
    } catch (err) {
      console.error('Error on document load success:', err)
      setError('Failed to process PDF')
    }
  }
  
  const onDocumentLoadError = (error) => {
    console.error('PDF Document load error:', error)
    setError('Failed to load PDF document. Please try refreshing the page.')
    setLoading(false)
    showToast.error('Failed to load PDF. Please try again.')
  }

  const goToPrevPage = () => {
    if (pageNumber > 1) {
      const newPage = pageNumber - 1
      setPageNumber(newPage)
      logReadingActivity(newPage)
    }
  }

  const goToNextPage = () => {
    // Calculate effective preview limit
    let effectiveLimit = previewPages
    if (previewType === 'percentage' && totalPages > 0) {
      effectiveLimit = Math.floor((previewPages / 100) * totalPages)
    }
    
    // Check if preview limit applies - don't change page number
    if (effectiveLimit > 0 && pageNumber >= effectiveLimit) {
      showToast.warning(`Preview limited to ${effectiveLimit} pages${previewType === 'percentage' ? ` (${previewPages}%)` : ''}. Purchase to read more.`)
      return  // Stop here, don't change state
    }
    
    if (pageNumber < numPages) {
      const newPage = pageNumber + 1
      setPageNumber(newPage)
      logReadingActivity(newPage)
    }
  }

  const goToPage = (page) => {
    const pageNum = parseInt(page)
    if (isNaN(pageNum) || pageNum < 1 || pageNum > numPages) {
      showToast.error('Invalid page number')
      return  // Don't change state
    }

    // Calculate effective preview limit
    let effectiveLimit = previewPages
    if (previewType === 'percentage' && totalPages > 0) {
      effectiveLimit = Math.floor((previewPages / 100) * totalPages)
    }
    
    // Check if preview limit applies - don't change page number
    if (effectiveLimit > 0 && pageNum > effectiveLimit) {
      showToast.warning(`Preview limited to ${effectiveLimit} pages. Purchase to read more.`)
      return  // Stop here, don't change state
    }

    setPageNumber(pageNum)
    logReadingActivity(pageNum)
  }

  const handlePageInputChange = (e) => {
    // Allow typing but don't navigate yet
    const value = e.target.value
    if (value === '' || /^\d+$/.test(value)) {
      // Just update the input, don't change page yet
    }
  }

  const handlePageInputKeyPress = (e) => {
    if (e.key === 'Enter') {
      goToPage(e.target.value)
      e.target.blur()
    }
  }

  const handlePageInputBlur = (e) => {
    // Reset input to current page on blur
    e.target.value = pageNumber
  }

  const handleZoomIn = () => {
    if (scale < 1.5) {  // Reduced max from 2.0 to 1.5
      setScale(prev => Math.min(prev + 0.1, 1.5))
    }
  }

  const handleZoomOut = () => {
    if (scale > 0.5) {
      setScale(prev => Math.max(prev - 0.1, 0.5))
    }
  }

  const handleFullscreen = () => {
    if (viewerRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen()
      } else {
        viewerRef.current.requestFullscreen()
      }
    }
  }

  if (!sessionValid) {
    return (
      <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-md text-center">
          <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Session Expired</h2>
          <p className="text-gray-600">Your session has been terminated. You will be redirected to login.</p>
        </div>
      </div>
    )
  }

  return (
    <div ref={viewerRef} className="fixed inset-0 bg-white z-50 flex flex-col">
      {/* Header */}
      <div className="bg-gray-900 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-green-400" />
          <div>
            <h2 className="font-bold text-lg">{ebookTitle}</h2>
            <p className="text-xs text-gray-400">Protected Content - Copy/Paste Disabled</p>
          </div>
        </div>
        
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-800 rounded-lg transition"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Controls */}
      <div className="bg-gray-800 text-white p-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={goToPrevPage}
            disabled={pageNumber <= 1}
            className="p-2 hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-2">
            <span className="text-sm">Page</span>
            <input
              type="number"
              min="1"
              max={numPages || 1}
              defaultValue={pageNumber}
              key={pageNumber}
              onKeyPress={handlePageInputKeyPress}
              onBlur={handlePageInputBlur}
              className="w-16 px-2 py-1 bg-gray-700 text-white border border-gray-600 rounded text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm">of {numPages || '...'}</span>
            {(() => {
              let effectiveLimit = previewPages
              if (previewType === 'percentage' && numPages > 0) {
                effectiveLimit = Math.floor((previewPages / 100) * numPages)
              }
              return effectiveLimit > 0 ? (
                <span className="text-xs text-yellow-400 ml-2">
                  (Preview: {effectiveLimit} pages{previewType === 'percentage' ? ` / ${previewPages}%` : ''})
                </span>
              ) : null
            })()}
          </div>
          
          <button
            onClick={goToNextPage}
            disabled={(() => {
              let effectiveLimit = previewPages
              if (previewType === 'percentage' && numPages > 0) {
                effectiveLimit = Math.floor((previewPages / 100) * numPages)
              }
              return pageNumber >= numPages || (effectiveLimit > 0 && pageNumber >= effectiveLimit)
            })()}
            className="p-2 hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            disabled={scale <= 0.5}
            className="p-2 hover:bg-gray-700 rounded disabled:opacity-50"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          
          <span className="text-sm px-2">{Math.round(scale * 100)}%</span>
          
          <button
            onClick={handleZoomIn}
            disabled={scale >= 1.5}
            className="p-2 hover:bg-gray-700 rounded disabled:opacity-50"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          
          <button
            onClick={handleFullscreen}
            className="p-2 hover:bg-gray-700 rounded ml-2"
          >
            <Maximize className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="flex-1 overflow-auto bg-gray-100 select-none">
        <div className="flex items-start justify-center p-4 min-h-full">
          {loading ? (
            <div className="text-gray-900 text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-lg font-medium">Loading protected content...</p>
              <p className="text-sm text-gray-500 mt-2">Please wait...</p>
            </div>
          ) : error ? (
            <div className="text-center bg-white p-8 rounded-lg shadow-lg max-w-md">
              <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Failed to Load PDF</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <button
                onClick={loadProtectedPDF}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
              >
                Try Again
              </button>
            </div>
          ) : pdfBlob ? (
            <div className="pdf-container shadow-2xl" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
              <Document
                file={pdfBlob}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                loading={
                  <div className="text-gray-900 text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-2"></div>
                    <p>Loading document...</p>
                  </div>
                }
                error={
                  <div className="text-center bg-white p-6 rounded-lg">
                    <AlertTriangle className="w-12 h-12 text-red-600 mx-auto mb-2" />
                    <p className="text-red-600">Error loading PDF</p>
                  </div>
                }
                options={{
                  cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/cmaps/`,
                  cMapPacked: true,
                  standardFontDataUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/standard_fonts/`,
                  // Memory optimization options
                  maxImageSize: 1024 * 1024,  // Limit image size to 1MB
                  disableFontFace: false,
                  disableStream: false,
                }}
              >
                <Page
                  key={`page_${pageNumber}`}
                  pageNumber={pageNumber}
                  scale={scale}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  renderMode="canvas"
                  width={Math.min(window.innerWidth * 0.9, 800)}  // Limit canvas width
                  loading={
                    <div className="flex items-center justify-center h-96">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                    </div>
                  }
                  error={
                    <div className="text-center p-6">
                      <AlertTriangle className="w-12 h-12 text-red-600 mx-auto mb-2" />
                      <p className="text-red-600">Error rendering page</p>
                      <p className="text-sm text-gray-500 mt-2">Try reducing zoom level or reloading</p>
                    </div>
                  }
                  onRenderSuccess={() => {
                    // Force garbage collection hint
                    if (window.gc) {
                      setTimeout(() => window.gc(), 100)
                    }
                  }}
                />
              </Document>
            </div>
          ) : (
            <div className="text-gray-900 text-center bg-white p-8 rounded-lg shadow-lg">
              <AlertTriangle className="w-12 h-12 text-yellow-600 mx-auto mb-4" />
              <p>No PDF loaded</p>
              <button
                onClick={loadProtectedPDF}
                className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
              >
                Reload PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer Warning */}
      <div className="bg-gradient-to-r from-red-900 to-red-800 text-white px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4" />
          <span>🔒 This content is protected. Copying, downloading, and sharing are prohibited and monitored.</span>
        </div>
        {numPages && numPages > 50 && (
          <div className="text-yellow-300 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            <span>Large PDF: Use zoom carefully</span>
          </div>
        )}
      </div>

      {/* CSS to disable selection and prevent scroll issues */}
      <style jsx>{`
        .pdf-container * {
          user-select: none !important;
          -webkit-user-select: none !important;
          -moz-user-select: none !important;
          -ms-user-select: none !important;
        }
        
        .react-pdf__Page__textContent {
          display: none !important;
        }
        
        .react-pdf__Page__canvas {
          pointer-events: none !important;
          display: block !important;
        }
        
        .react-pdf__Page {
          position: relative !important;
        }
        
        .react-pdf__Document {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
        }
      `}</style>
    </div>
  )
}

export default ProtectedPDFViewer
