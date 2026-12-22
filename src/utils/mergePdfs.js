import { PDFDocument } from 'pdf-lib'

const readPdfSource = async (source) => {
  const value = source?.url || source

  if (value instanceof Blob) {
    return value.arrayBuffer()
  }

  if (value instanceof ArrayBuffer) {
    return value
  }

  if (ArrayBuffer.isView(value)) {
    return value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength)
  }

  if (typeof value !== 'string' || !value) {
    throw new Error('A PDF file or URL is missing')
  }

  const response = await fetch(value)
  if (!response.ok) {
    throw new Error(`Could not fetch a PDF (${response.status})`)
  }
  return response.arrayBuffer()
}

export const mergePdfSources = async (sources) => {
  const files = (sources || []).filter(Boolean)
  if (files.length === 0) throw new Error('No PDF files were provided')

  const mergedPdf = await PDFDocument.create()

  for (const source of files) {
    const bytes = await readPdfSource(source)
    const sourcePdf = await PDFDocument.load(bytes)
    const pages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices())
    pages.forEach(page => mergedPdf.addPage(page))
  }

  if (mergedPdf.getPageCount() === 0) {
    throw new Error('The selected PDFs do not contain any pages')
  }

  const mergedBytes = await mergedPdf.save()
  return new Blob([mergedBytes], { type: 'application/pdf' })
}
