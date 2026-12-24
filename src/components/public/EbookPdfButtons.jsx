import { useState } from 'react'
import { Eye, FileText, Loader2 } from 'lucide-react'
import PDFPreview from '../PDFPreview'
import { getEbookPdfFiles } from '../../utils/ebookPdfs'
import { invokeEbookPdfFunction } from '../../utils/ebookPdfProtection'
import { showToast } from '../../utils/toast'

const EbookPdfButtons = ({
  ebook,
  previewMode = 'limited',
  previewPages = 0,
  previewType = 'pages',
  onPreview,
  compact = false,
  hidePreview = false,
}) => {
  const [selectedPdf, setSelectedPdf] = useState(null)
  const [isOpen, setIsOpen] = useState(false)
  const [previewingIndex, setPreviewingIndex] = useState(null)
  const pdfFiles = getEbookPdfFiles(ebook)

  if (pdfFiles.length === 0) return null

  const handlePreview = async (pdf) => {
    if (!ebook?.id) return
    setPreviewingIndex(pdf.index)
    try {
      const result = await invokeEbookPdfFunction('preview', {
        ebookId: ebook.id,
        pdfIndex: pdf.index,
      })
      const previewPdf = {
        ...pdf,
        url: result.previewUrl,
        originalPageCount: result.originalPageCount,
      }
      if (onPreview) onPreview(previewPdf)
      else {
        setSelectedPdf(previewPdf)
        setIsOpen(true)
      }
    } catch (error) {
      console.error('Error preparing ebook preview:', error)
      showToast.error(error.message || 'Could not open this ebook preview.')
    } finally {
      setPreviewingIndex(null)
    }
  }

  return (
    <>
      {!hidePreview && <div className={`rounded-xl border border-indigo-100 bg-indigo-50/70 ${compact ? 'p-2' : 'p-3'}`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-indigo-600 flex-shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wide text-indigo-900">Preview PDFs</span>
          </div>
          <span className="text-[11px] text-indigo-700 whitespace-nowrap">{pdfFiles.length} file{pdfFiles.length === 1 ? '' : 's'}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {pdfFiles.map((pdf, index) => (
            <button
              key={`${pdf.url}-${index}`}
              type="button"
              onClick={() => handlePreview(pdf)}
              disabled={previewingIndex !== null}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-fuchsia-600 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:cursor-wait disabled:opacity-60"
              title={`Preview ${pdf.name || `PDF ${index + 1}`}`}
            >
              {previewingIndex === pdf.index ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="max-w-[150px] truncate">{pdf.name || `PDF ${index + 1}`}</span>
            </button>
          ))}
        </div>
      </div>}

      {!onPreview && selectedPdf && (
        <PDFPreview
          pdfUrl={selectedPdf.url}
          fileName={selectedPdf.name || `${ebook?.title || 'Ebook'} PDF`}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          previewMode={previewMode}
          previewPages={previewPages}
          previewType={previewType}
          originalPageCount={selectedPdf.originalPageCount}
        />
      )}
    </>
  )
}

export default EbookPdfButtons
