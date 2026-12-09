import { useState } from 'react'
import UnifiedDocumentViewer from '../components/UnifiedDocumentViewer'
import { FileText, Upload } from 'lucide-react'

const DocumentPreview = () => {
  const [viewerOpen, setViewerOpen] = useState(false)
  const [currentDoc, setCurrentDoc] = useState(null)

  // Example documents - replace with your actual file URLs
  const exampleDocuments = [
    {
      id: 1,
      title: 'Sample PDF Document',
      url: '/path/to/sample.pdf',
      type: 'pdf'
    },
    {
      id: 2,
      title: 'Sample Word Document',
      url: '/path/to/sample.docx',
      type: 'docx'
    },
    {
      id: 3,
      title: 'Sample Excel Spreadsheet',
      url: '/path/to/sample.xlsx',
      type: 'xlsx'
    }
  ]

  const openDocument = (doc) => {
    setCurrentDoc(doc)
    setViewerOpen(true)
  }

  const closeViewer = () => {
    setViewerOpen(false)
    setCurrentDoc(null)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Document Preview</h1>
          <p className="text-gray-600">
            View PDF, Word, and Excel documents with full-screen display and minimap navigation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {exampleDocuments.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-200 overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-center justify-center w-16 h-16 bg-blue-100 rounded-lg mb-4">
                  <FileText className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{doc.title}</h3>
                <p className="text-sm text-gray-500 mb-4">Type: {doc.type.toUpperCase()}</p>
                <button
                  onClick={() => openDocument(doc)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Open Document
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Features List */}
        <div className="mt-12 bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Features</h2>
          <ul className="space-y-3 text-gray-700">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">✓</span>
              <span><strong>Full-Screen Display:</strong> Documents occupy the entire screen for optimal viewing</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">✓</span>
              <span><strong>Left Sidebar Minimap:</strong> Quick navigation with page/sheet thumbnails</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">✓</span>
              <span><strong>Multi-Format Support:</strong> PDF, DOC, DOCX, XLS, XLSX files</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">✓</span>
              <span><strong>Zoom Controls:</strong> Zoom in/out with buttons or keyboard shortcuts (+/-)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">✓</span>
              <span><strong>Keyboard Navigation:</strong> Arrow keys for page navigation, ESC to close</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">✓</span>
              <span><strong>Excel Sheet Tabs:</strong> Navigate between multiple sheets in Excel files</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Unified Document Viewer */}
      {viewerOpen && currentDoc && (
        <UnifiedDocumentViewer
          fileUrl={currentDoc.url}
          fileType={currentDoc.type}
          title={currentDoc.title}
          onClose={closeViewer}
        />
      )}
    </div>
  )
}

export default DocumentPreview
