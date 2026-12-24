const MAX_SOURCE_BYTES = 40 * 1024 * 1024
const ENCRYPTION_TIMEOUT_MS = 120_000

function toBytes(buffer) {
  return new Uint8Array(buffer)
}

async function readPdfResponse(response) {
  if (!response.ok) {
    if (response.status === 404) throw new Error('The ebook PDF could not be found in private storage.')
    if (response.status === 403 || response.status === 401) throw new Error('The temporary PDF link expired. Please try downloading again.')
    throw new Error('Could not download the source PDF. Please try again.')
  }

  const declaredSize = Number(response.headers.get('content-length'))
  if (Number.isFinite(declaredSize) && declaredSize > MAX_SOURCE_BYTES) {
    throw new Error('This PDF is larger than the 40 MB protected-download limit. Please contact support for help.')
  }

  let pdfBytes
  if (response.body?.getReader) {
    const reader = response.body.getReader()
    const chunks = []
    let totalBytes = 0

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        totalBytes += value.byteLength
        if (totalBytes > MAX_SOURCE_BYTES) {
          await reader.cancel()
          throw new Error('This PDF is larger than the 40 MB protected-download limit. Please contact support for help.')
        }
        chunks.push(value)
      }
    } finally {
      reader.releaseLock()
    }

    pdfBytes = new Uint8Array(totalBytes)
    let offset = 0
    for (const chunk of chunks) {
      pdfBytes.set(chunk, offset)
      offset += chunk.byteLength
    }
  } else {
    const buffer = await response.arrayBuffer()
    if (buffer.byteLength > MAX_SOURCE_BYTES) {
      throw new Error('This PDF is larger than the 40 MB protected-download limit. Please contact support for help.')
    }
    pdfBytes = toBytes(buffer)
  }

  if (pdfBytes.byteLength < 5 || new TextDecoder().decode(pdfBytes.subarray(0, 5)) !== '%PDF-') {
    throw new Error('The downloaded source is not a valid PDF. Please contact support if the problem continues.')
  }

  return pdfBytes
}

function createOwnerPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(48))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function encryptInWorker(pdfBytes, password, authorizedName, authorizedEmail) {
  if (typeof Worker === 'undefined' || !globalThis.crypto?.subtle) {
    throw new Error('This browser cannot perform AES-256 PDF protection. Please use an up-to-date browser over HTTPS.')
  }

  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./ebookPdfEncryption.worker.js', import.meta.url), { type: 'module' })
    const timeout = window.setTimeout(() => {
      worker.terminate()
      reject(new Error('PDF protection is taking too long. Try again with a smaller PDF or another browser.'))
    }, ENCRYPTION_TIMEOUT_MS)

    const finish = (callback, value) => {
      window.clearTimeout(timeout)
      worker.terminate()
      callback(value)
    }

    worker.addEventListener('message', (event) => {
      if (!event.data?.ok) {
        finish(reject, new Error(event.data?.error || 'Could not protect this PDF with AES-256.'))
        return
      }
      finish(resolve, new Uint8Array(event.data.encryptedBuffer))
    }, { once: true })

    worker.addEventListener('error', () => {
      finish(reject, new Error('The browser could not protect this PDF. Please retry in a modern browser.'))
    }, { once: true })

    worker.postMessage({
      pdfBuffer: pdfBytes.buffer,
      password,
      ownerPassword: createOwnerPassword(),
      authorizedName,
      authorizedEmail,
    }, [pdfBytes.buffer])
  })
}

export async function downloadProtectedEbookPdf({ sourceUrl, password, fileName, authorizedName, authorizedEmail }) {
  if (!sourceUrl || typeof password !== 'string' || !password) {
    throw new Error('The protected download details are incomplete. Please try again.')
  }

  let response
  try {
    response = await fetch(sourceUrl, { cache: 'no-store', credentials: 'omit' })
  } catch {
    throw new Error('Could not reach private PDF storage. Check your connection and try again.')
  }

  const sourceBytes = await readPdfResponse(response)
  const encryptedBytes = await encryptInWorker(sourceBytes, password, authorizedName, authorizedEmail)
  if (encryptedBytes.byteLength < 6 || new TextDecoder().decode(encryptedBytes.subarray(0, 5)) !== '%PDF-') {
    throw new Error('AES-256 protection did not produce a valid PDF. Please try again.')
  }

  const downloadUrl = URL.createObjectURL(new Blob([encryptedBytes], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = downloadUrl
  const downloadFileName = fileName || 'ebook.pdf'
  link.download = downloadFileName
  link.style.display = 'none'
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000)
  }

  return { fileName: downloadFileName }
}
