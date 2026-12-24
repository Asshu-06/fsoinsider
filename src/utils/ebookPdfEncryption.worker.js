import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { encryptPDF } from '@pdfsmaller/pdf-encrypt'

async function addAuthorizedFooter(pdfBytes, authorizedName, authorizedEmail) {
  const pdfDoc = await PDFDocument.load(pdfBytes)
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const footerText = `FSO Insider | Authorized User : ${authorizedName} | Email : ${authorizedEmail}`
    .normalize('NFKD').replace(/[^\x20-\x7E]/g, '?')

  for (const page of pdfDoc.getPages()) {
    const { width } = page.getSize()
    const baseSize = 8.5
    const measuredWidth = font.widthOfTextAtSize(footerText, baseSize)
    const fontSize = measuredWidth > width - 48 ? baseSize * (width - 48) / measuredWidth : baseSize
    const textWidth = font.widthOfTextAtSize(footerText, fontSize)
    page.drawLine({
      start: { x: 24, y: 28 },
      end: { x: width - 24, y: 28 },
      thickness: 0.6,
      color: rgb(0.55, 0.55, 0.55),
    })
    page.drawText(footerText, {
      x: (width - textWidth) / 2,
      y: 12,
      size: fontSize,
      font,
      color: rgb(0.32, 0.32, 0.32),
    })
  }

  return pdfDoc.save({ useObjectStreams: false })
}

self.addEventListener('message', async (event) => {
  const { pdfBuffer, password, ownerPassword, authorizedName, authorizedEmail } = event.data || {}

  try {
    if (!(pdfBuffer instanceof ArrayBuffer) || typeof password !== 'string' || !password) {
      throw new Error('The protected PDF request is incomplete.')
    }

    const sourceBytes = new Uint8Array(pdfBuffer)
    let bytesToEncrypt = sourceBytes
    try {
      bytesToEncrypt = await addAuthorizedFooter(
        sourceBytes,
        authorizedName || 'Guest',
        authorizedEmail || 'Not available',
      )
    } catch {
      // Preserve downloadability when optional footer parsing fails; encryption
      // below remains responsible for rejecting malformed/already-protected PDFs.
    }

    const encrypted = await encryptPDF(bytesToEncrypt, password, {
      algorithm: 'AES-256',
      ownerPassword,
      allowPrinting: true,
    })
    const encryptedBuffer = encrypted.buffer.slice(
      encrypted.byteOffset,
      encrypted.byteOffset + encrypted.byteLength,
    )

    self.postMessage({ ok: true, encryptedBuffer }, [encryptedBuffer])
  } catch (error) {
    const code = error?.code
    const message = code === 'ALREADY_ENCRYPTED'
      ? 'This source PDF is already password-protected. Please ask support to replace it with an unlocked original.'
      : 'Could not protect this PDF with AES-256. The source file may be malformed or unsupported.'
    self.postMessage({ ok: false, code, error: message })
  }
})
