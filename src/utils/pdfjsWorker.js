// These workers are shipped from this app's own public assets, avoiding a
// network dependency on third-party CDNs and matching each installed PDF.js.
export const pdfJsV3WorkerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.js`
export const reactPdfV6WorkerSrc = `${import.meta.env.BASE_URL}pdf.worker.v6.5.438.min.mjs`

export const configurePdfJsWorker = (pdfjs, workerSrc = pdfJsV3WorkerSrc) => {
  if (pdfjs?.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
  }
}
