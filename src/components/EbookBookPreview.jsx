import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Loader2,
  Maximize,
  Minimize,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

let pdfjsLib = null

const EbookBookPreview = ({
  pdfUrl,
  title = 'Ebook preview',
  onClose,
  previewMode = 'full',
  previewPages = 0,
  previewType = 'pages',
}) => {
  const [pdfDoc, setPdfDoc] = useState(null)
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageCache, setPageCache] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isMobile, setIsMobile] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [zoom, setZoom] = useState(1.5)
  const containerRef = useRef(null)
  const renderTasksRef = useRef(new Map())
  const pageCacheRef = useRef({})

  const previewLimit = previewMode === 'limited' && previewPages > 0
    ? previewType === 'percentage'
      ? Math.max(1, Math.floor((previewPages / 100) * numPages))
      : Math.min(previewPages, numPages)
    : numPages
  const isLimited = previewMode === 'limited' && previewLimit > 0 && previewLimit < numPages

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 760)
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    let cancelled = false
    const tasks = renderTasksRef.current
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        if (!pdfUrl) throw new Error('PDF URL is not provided')
        if (!pdfjsLib) {
          const module = await import('pdfjs-dist')
          pdfjsLib = module.default || module
          pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`
        }
        const task = pdfjsLib.getDocument(pdfUrl)
        const pdf = await task.promise
        if (!cancelled) {
          setPdfDoc(pdf)
          setNumPages(pdf.numPages)
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error loading ebook PDF:', err)
          setError('Failed to load this ebook. Please try again.')
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      cancelled = true
      tasks.forEach(task => task?.cancel?.())
      tasks.clear()
    }
  }, [pdfUrl])

  const renderPage = useCallback(async (pageNumber) => {
    if (!pdfDoc || pageNumber < 0 || pageNumber >= numPages || pageCache[pageNumber]) return
    if (renderTasksRef.current.has(pageNumber)) return

    try {
      const page = await pdfDoc.getPage(pageNumber + 1)
      // Render above display resolution so text stays crisp when the spread is
      // resized to fit between the reader chrome on smaller screens.
      const baseScale = isMobile ? 2.2 : 2.5
      const viewport = page.getViewport({ scale: baseScale })
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { alpha: false })
      const maxWidth = isMobile ? 1800 : 2400
      const scale = viewport.width > maxWidth ? maxWidth / viewport.width : 1
      canvas.width = Math.floor(viewport.width * scale)
      canvas.height = Math.floor(viewport.height * scale)
      const renderTask = page.render({
        canvasContext: context,
        viewport: page.getViewport({ scale: baseScale * scale }),
      })
      renderTasksRef.current.set(pageNumber, renderTask)
      await renderTask.promise
      renderTasksRef.current.delete(pageNumber)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      if (blob) setPageCache(previous => ({ ...previous, [pageNumber]: URL.createObjectURL(blob) }))
    } catch (err) {
      renderTasksRef.current.delete(pageNumber)
      if (err?.name !== 'RenderingCancelledException') console.error('Error rendering page:', err)
    }
  }, [isMobile, numPages, pageCache, pdfDoc])

  useEffect(() => {
    if (!pdfDoc || !numPages) return
    const timer = window.setTimeout(() => {
      renderPage(currentPage)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [currentPage, isMobile, numPages, pdfDoc, renderPage])

  useEffect(() => {
    pageCacheRef.current = pageCache
  }, [pageCache])

  useEffect(() => {
    return () => Object.values(pageCacheRef.current).forEach(url => URL.revokeObjectURL(url))
  }, [])

  const goToPreviousPage = useCallback(() => setCurrentPage(page => Math.max(0, page - 1)), [])
  const goToNextPage = useCallback(() => setCurrentPage(page => Math.min(numPages - 1, page + 1)), [numPages])
  const goToFirstPage = useCallback(() => setCurrentPage(0), [])
  const goToLastPage = useCallback(() => setCurrentPage(Math.max(0, numPages - 1)), [numPages])

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') goToPreviousPage()
      if (event.key === 'ArrowRight') goToNextPage()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goToNextPage, goToPreviousPage, onClose])

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      setIsFullscreen(false)
    } else if (containerRef.current?.requestFullscreen) {
      await containerRef.current.requestFullscreen()
      setIsFullscreen(true)
    }
  }

  const changeZoom = (nextZoom) => {
    const clampedZoom = Math.max(0.8, Math.min(2.2, nextZoom))
    setZoom(clampedZoom)
    setPageCache(previous => {
      Object.values(previous).forEach(url => URL.revokeObjectURL(url))
      return {}
    })
  }

  const page = pageNumber => {
    const locked = pageNumber >= previewLimit
    return (
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[#f7f4ed] shadow-[0_18px_45px_rgba(0,0,0,0.38)] ${isMobile ? 'w-full max-w-[min(92vw,700px)]' : 'w-auto'} aspect-[0.705]`}
        style={{
          height: isMobile ? 'min(calc(100vh - 160px), 86vh)' : 'min(calc(100vh - 160px), 90vh)',
          maxHeight: '100%',
          width: isMobile ? 'min(92vw, 620px)' : 'auto',
          transform: `scale(${zoom})`,
          transformOrigin: 'center top',
        }}
      >
        {pageCache[pageNumber] ? (
          <>
            <img src={pageCache[pageNumber]} alt={`Page ${pageNumber + 1}`} className={`h-full w-full object-contain ${locked ? 'blur-[7px] brightness-[0.6]' : ''}`} draggable={false} />
            {locked && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/25 p-4">
                <div className="w-full max-w-[260px] rounded-2xl border border-purple-200/60 bg-white/95 p-5 text-center shadow-2xl">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-blue-600 text-white">🔒</div>
                  <h3 className="text-base font-bold text-slate-900">Unlock this ebook</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">Purchase to read all {numPages} pages.</p>
                  <button onClick={onClose} className="mt-4 w-full rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90">Unlock to Read</button>
                </div>
              </div>
            )}
          </>
        ) : locked ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/10 p-4">
            <div className="w-full max-w-[260px] rounded-2xl border border-purple-200 bg-white/95 p-5 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-blue-600 text-white">🔒</div>
              <h3 className="text-base font-bold text-slate-900">Unlock this ebook</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">Purchase to read all {numPages} pages.</p>
              <button onClick={onClose} className="mt-4 w-full rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90">Unlock to Read</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-[#857b6d]"><Loader2 className="h-8 w-8 animate-spin" /><span className="text-sm">Loading page {pageNumber + 1}...</span></div>
        )}
        <span className="absolute bottom-3 right-4 text-xs font-medium text-[#766b5c]">{pageNumber + 1}</span>
      </div>
    )
  }

  if (loading) return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 text-white"><div className="text-center"><Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-purple-400" /><p className="text-lg">Opening your ebook...</p></div></div>
  if (error) return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 text-white"><div className="text-center"><p className="mb-5 text-lg">{error}</p><button onClick={onClose} className="rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2 font-medium text-white">Close</button></div></div>

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white selection:bg-purple-500/30">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-slate-900/95 px-4 sm:px-7">
        <div className="flex min-w-0 items-center gap-3"><button onClick={onClose} aria-label="Close reader" className="rounded-full border border-white/15 p-2 text-white/80 transition hover:bg-purple-600/20 hover:text-white"><X className="h-4 w-4" /></button><div className="min-w-0"><div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-purple-300"><FileText className="h-3.5 w-3.5" /> EBOOK READER</div><h1 className="truncate font-serif text-sm text-white sm:text-base">{title}</h1></div></div>
        <div className="flex items-center gap-1"><button onClick={() => changeZoom(zoom - .1)} disabled={zoom <= .8} className="rounded-full p-2 text-white/70 hover:bg-purple-600/20 hover:text-white disabled:opacity-30" title="Zoom out"><ZoomOut className="h-4 w-4" /></button><span className="hidden min-w-12 text-center text-xs text-white/70 sm:inline">{Math.round(zoom * 100)}%</span><button onClick={() => changeZoom(zoom + .1)} disabled={zoom >= 2.2} className="rounded-full p-2 text-white/70 hover:bg-purple-600/20 hover:text-white disabled:opacity-30" title="Zoom in"><ZoomIn className="h-4 w-4" /></button><button onClick={toggleFullscreen} className="ml-1 rounded-full p-2 text-white/70 hover:bg-purple-600/20 hover:text-white" title="Fullscreen">{isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}</button></div>
      </header>

      {isLimited && <div className="shrink-0 border-b border-purple-400/20 bg-gradient-to-r from-purple-950/80 to-blue-950/80 px-4 py-2 text-center text-xs text-purple-100">Preview · {previewLimit} of {numPages} pages available · Locked pages are blurred</div>}

      <main className="relative flex min-h-0 flex-1 items-start justify-center overflow-auto px-3 py-2 sm:px-6 sm:py-3">
        <button onClick={goToPreviousPage} disabled={currentPage === 0} aria-label="Previous page" className="absolute left-2 z-10 rounded-full border border-white/10 bg-slate-900/90 p-3 text-white/80 shadow-lg transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-25 sm:left-7"><ChevronLeft className="h-5 w-5" /></button>
        <div className="flex max-h-full w-full items-center justify-center">
          {page(currentPage)}
        </div>
        <button onClick={goToNextPage} disabled={currentPage >= numPages - 1} aria-label="Next page" className="absolute right-2 z-10 rounded-full border border-white/10 bg-slate-900/90 p-3 text-white/80 shadow-lg transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-25 sm:right-7"><ChevronRight className="h-5 w-5" /></button>
      </main>

      <footer className="flex shrink-0 items-center justify-center gap-3 border-t border-white/10 bg-slate-900/95 px-4 py-3 sm:gap-5"><button onClick={goToFirstPage} disabled={currentPage === 0} className="rounded-full p-2 text-white/60 hover:bg-purple-600/20 hover:text-white disabled:opacity-25"><ChevronsLeft className="h-4 w-4" /></button><button onClick={goToPreviousPage} disabled={currentPage === 0} className="rounded-full p-2 text-white/60 hover:bg-purple-600/20 hover:text-white disabled:opacity-25"><ChevronLeft className="h-4 w-4" /></button><div className="flex items-center gap-2 rounded-full border border-purple-400/20 bg-white/5 px-4 py-1.5 text-xs text-white/75"><input aria-label="Go to page" type="number" min="1" max={numPages} value={currentPage + 1} onChange={event => { const next = Number(event.target.value) - 1; if (Number.isInteger(next) && next >= 0 && next < numPages) setCurrentPage(next) }} className="w-8 bg-transparent text-center text-white outline-none" /><span>{currentPage + 1} / {numPages}</span></div><button onClick={goToNextPage} disabled={currentPage >= numPages - 1} className="rounded-full p-2 text-white/60 hover:bg-purple-600/20 hover:text-white disabled:opacity-25"><ChevronRight className="h-4 w-4" /></button><button onClick={goToLastPage} disabled={currentPage >= numPages - 1} className="rounded-full p-2 text-white/60 hover:bg-purple-600/20 hover:text-white disabled:opacity-25"><ChevronsRight className="h-4 w-4" /></button></footer>
    </div>
  )
}

export default EbookBookPreview
