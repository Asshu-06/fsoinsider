import { useState, useEffect, useRef } from 'react'
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize, Shield, AlertTriangle } from 'lucide-react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { supabase } from '../lib/supabase'
import { showToast } from '../utils/toast'

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`

const ProtectedPDFViewer = ({ pdfUrl, ebookTitle, ebookId, purchaseId, previewPages = 0, previewType = 'pages', totalPages = 0, onClose }) => {
  const [numPages, setNumPages] = useState(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [scale, setScale] = useState(1.5)
  const [loading, setLoading] = useState(true)
  const [sessionValid, setSessionValid] = useState(true)
  const [pdfBlob, setPdfBlob] = useState(null)
  const sessionCheckInterval = useRef(null)
  const viewerRef = useRef(null)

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
        URL.revokeObjectURL(pdfBlob)
      }
    }
  }, [])

  const loadProtectedPDF = async () => {
    try {
      setLoading(true)
      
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
      const response = await fetch(fetchUrl)
      if (!response.ok) throw new Error('Failed to load PDF')
      
      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      setPdfBlob(blobUrl)
      
    } catch (error) {
      console.error('Error loading PDF:', error)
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

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages)
    setLoading(false)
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
    
    // Check if preview limit applies
    if (effectiveLimit > 0 && pageNumber >= effectiveLimit) {
      showToast.warning(`Preview limited to ${effectiveLimit} pages${previewType === 'percentage' ? ` (${previewPages}%)` : ''}. Purchase to read more.`)
      return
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
      return
    }

    // Calculate effective preview limit
    let effectiveLimit = previewPages
    if (previewType === 'percentage' && totalPages > 0) {
      effectiveLimit = Math.floor((previewPages / 100) * totalPages)
    }
    
    // Check if preview limit applies
    if (effectiveLimit > 0 && pageNum > effectiveLimit) {
      showToast.warning(`Preview limited to ${effectiveLimit} pages. Purchase to read more.`)
      return
    }

    setPageNumber(pageNum)
    logReadingActivity(pageNum)
  }

  const handlePageInputKeyPress = (e) => {
    if (e.key === 'Enter') {
      goToPage(e.target.value)
      e.target.blur()
    }
  }

  const handleZoomIn = () => {
    if (scale < 2.0) {
      setScale(prev => Math.min(prev + 0.1, 2.0))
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
              value={pageNumber}
              onChange={(e) => goToPage(e.target.value)}
              onKeyPress={handlePageInputKeyPress}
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
            disabled={scale >= 2.0}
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
      <div className="flex-1 overflow-auto bg-white flex items-center justify-center select-none p-4">
        {loading ? (
          <div className="text-gray-900 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>Loading protected content...</p>
          </div>
        ) : pdfBlob ? (
          <div className="pdf-container shadow-2xl" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
            <Document
              file={pdfBlob}
              onLoadSuccess={onDocumentLoadSuccess}
              onLoadError={(error) => {
                console.error('PDF load error:', error)
                showToast.error('Failed to load PDF')
              }}
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={false} // Disable text layer to prevent selection
                renderAnnotationLayer={true}
                renderMode="canvas"
                devicePixelRatio={window.devicePixelRatio || 2} // Use device pixel ratio for crisp rendering
              />
            </Document>
          </div>
        ) : (
          <div className="text-gray-900 text-center">
            <p>Failed to load PDF</p>
          </div>
        )}
      </div>

      {/* Footer Warning */}
      <div className="bg-red-900 text-white p-2 text-center text-xs">
        🔒 This content is protected. Copying, downloading, and sharing are prohibited and monitored.
      </div>

      {/* CSS to disable selection */}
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
        }
      `}</style>
    </div>
  )
}

export default ProtectedPDFViewer
