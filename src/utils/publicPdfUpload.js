import { PDFDocument } from 'pdf-lib'

/**
 * Re-save a public PDF before storage. pdf-lib writes a new unencrypted
 * document, which prevents public vacancy/FSSAI downloads from inheriting
 * password protection from the upload pipeline.
 */
export async function preparePublicPdfUpload(file) {
  if (!file) throw new Error('No PDF file selected')

  try {
    const sourceBytes = await file.arrayBuffer()
    const pdf = await PDFDocument.load(sourceBytes)
    const normalizedBytes = await pdf.save()
    return new File([normalizedBytes], file.name, { type: 'application/pdf' })
  } catch (error) {
    console.error('Unable to normalize public PDF:', error)
    throw new Error('This PDF is password-protected or cannot be re-saved. Please upload an unlocked PDF.', { cause: error })
  }
}

/**
 * Paid ebook downloads are protected by the Edge Function at delivery time.
 * Reject already-encrypted source files, which cannot be safely re-encrypted
 * without first decrypting them with their original password.
 */
export async function assertSourcePdfIsUnencrypted(file) {
  if (!file) throw new Error('No PDF file selected')

  const pdf = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), {
    ignoreEncryption: true,
    updateMetadata: false,
  })

  if (pdf.isEncrypted) {
    throw new Error('This PDF is already password-protected. Upload an unlocked original; download protection is applied automatically.')
  }
}
