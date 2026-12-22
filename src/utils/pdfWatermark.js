import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

/**
 * Add watermark to PDF
 * @param {ArrayBuffer} pdfBytes - Original PDF bytes
 * @param {string} watermarkText - Text to use as watermark (email)
 * @returns {Promise<Uint8Array>} - Watermarked PDF bytes
 */
export async function addWatermarkToPDF(pdfBytes, watermarkText) {
  try {
    // Load the PDF
    const pdfDoc = await PDFDocument.load(pdfBytes)
    
    // Get all pages
    const pages = pdfDoc.getPages()
    
    // Load font
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    
    // Watermark settings
    const fontSize = 10
    const textWidth = font.widthOfTextAtSize(watermarkText, fontSize)
    const textHeight = font.heightAtSize(fontSize)
    const opacity = 0.6
    const padding = 15
    
    // Add watermark to each page
    for (const page of pages) {
      const { width, height } = page.getSize()
      
      // Position: bottom-right corner
      const x = width - textWidth - padding
      const y = padding
      
      // Draw semi-transparent rectangle background
      page.drawRectangle({
        x: x - 5,
        y: y - 3,
        width: textWidth + 10,
        height: textHeight + 6,
        color: rgb(1, 1, 1),
        opacity: 0.8,
        borderColor: rgb(0.8, 0.8, 0.8),
        borderWidth: 1,
      })
      
      // Draw watermark text
      page.drawText(watermarkText, {
        x: x,
        y: y,
        size: fontSize,
        font: font,
        color: rgb(0.3, 0.3, 0.3),
        opacity: opacity,
      })
    }
    
    // Save the PDF
    const watermarkedPdfBytes = await pdfDoc.save()
    return watermarkedPdfBytes
  } catch (error) {
    console.error('Error adding watermark to PDF:', error)
    throw new Error('Failed to add watermark to PDF')
  }
}

/**
 * Prepare PDF for download (watermark only - password protection handled by backend)
 * Note: Password encryption requires backend processing with Node.js libraries
 */
export async function preparePDFForDownload(pdfBytes, userEmail) {
  try {
    // Add watermark only - password protection will be added by backend
    const watermarkedBytes = await addWatermarkToPDF(pdfBytes, userEmail)
    return watermarkedBytes
  } catch (error) {
    console.error('Error preparing PDF for download:', error)
    throw error
  }
}
