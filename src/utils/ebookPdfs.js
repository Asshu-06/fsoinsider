import { supabase } from '../lib/supabase'

const toPublicUrl = (url, bucket = 'ebooks') => {
  if (!url) return null
  if (url.startsWith('http')) return url
  if (bucket === 'ebook-pdfs') return url
  return supabase.storage.from(bucket).getPublicUrl(url).data?.publicUrl || url
}

export const getEbookPdfFiles = (ebook) => {
  let pdfs = Array.isArray(ebook?.pdf_urls) ? ebook.pdf_urls : []

  if (!pdfs.length && typeof ebook?.pdf_urls === 'string') {
    try {
      const parsed = JSON.parse(ebook.pdf_urls)
      if (Array.isArray(parsed)) pdfs = parsed
      else if (ebook.pdf_urls.startsWith('http')) pdfs = [ebook.pdf_urls]
    } catch {
      if (ebook.pdf_urls.startsWith('http')) pdfs = [ebook.pdf_urls]
    }
  }

  if (!pdfs.length && ebook?.pdf_url) {
    pdfs = [{ url: ebook.pdf_url, name: 'PDF File' }]
  }

  return pdfs.map((pdf, index) => {
    const file = typeof pdf === 'string' ? { url: pdf } : pdf
    if (!file?.url) return null

    return {
      ...file,
      url: toPublicUrl(file.url, file.bucket || 'ebooks'),
      name: file.name || `PDF ${index + 1}`,
      index,
    }
  }).filter((pdf) => pdf?.url)
}

export const getStoragePath = (url) => {
  if (!url) return null
  if (url.includes('/storage/v1/object/public/ebooks/')) {
    return url.split('/storage/v1/object/public/ebooks/')[1]
  }
  if (url.includes('ebooks/')) return url.split('ebooks/').pop()
  return url
}
