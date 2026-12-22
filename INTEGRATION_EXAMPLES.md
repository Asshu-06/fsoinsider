# Integration Examples for Unified Document Viewer

## Example 1: Integrating with Ebook Detail Page

Replace the existing PDF viewer with the unified viewer:

```jsx
// In src/pages/public/EbookDetail.jsx

import { useState } from 'react'
import UnifiedDocumentViewer from '../../components/UnifiedDocumentViewer'

function EbookDetail() {
  const [viewerOpen, setViewerOpen] = useState(false)
  const [currentEbook, setCurrentEbook] = useState(null)

  const openEbookViewer = async (ebook) => {
    // Get signed URL from Supabase
    const { data, error } = await supabase.storage
      .from('ebooks')
      .createSignedUrl(ebook.pdf_path, 3600)

    if (error) {
      showToast.error('Failed to load ebook')
      return
    }

    setCurrentEbook({
      url: data.signedUrl,
      type: 'pdf',
      title: ebook.title
    })
    setViewerOpen(true)
  }

  return (
    <>
      {/* Your existing ebook detail UI */}
      <button onClick={() => openEbookViewer(ebook)}>
        Read Book
      </button>

      {/* Unified Document Viewer */}
      {viewerOpen && currentEbook && (
        <UnifiedDocumentViewer
          fileUrl={currentEbook.url}
          fileType={currentEbook.type}
          title={currentEbook.title}
          onClose={() => setViewerOpen(false)}
        />
      )}
    </>
  )
}
```

## Example 2: Free Resources with Multiple File Types

```jsx
// In src/pages/public/FreeResources.jsx

import { useState } from 'react'
import UnifiedDocumentViewer from '../../components/UnifiedDocumentViewer'

function FreeResources() {
  const [viewerOpen, setViewerOpen] = useState(false)
  const [currentResource, setCurrentResource] = useState(null)

  // Detect file type from URL or filename
  const getFileType = (filename) => {
    const ext = filename.split('.').pop().toLowerCase()
    if (ext === 'pdf') return 'pdf'
    if (ext === 'doc' || ext === 'docx') return 'docx'
    if (ext === 'xls' || ext === 'xlsx') return 'xlsx'
    return 'pdf' // default
  }

  const openResource = async (resource) => {
    const { data, error } = await supabase.storage
      .from('free-resources')
      .createSignedUrl(resource.file_path, 3600)

    if (error) {
      showToast.error('Failed to load resource')
      return
    }

    setCurrentResource({
      url: data.signedUrl,
      type: getFileType(resource.file_path),
      title: resource.title
    })
    setViewerOpen(true)
  }

  return (
    <>
      {/* Resource cards */}
      {resources.map(resource => (
        <div key={resource.id}>
          <h3>{resource.title}</h3>
          <button onClick={() => openResource(resource)}>
            View Resource
          </button>
        </div>
      ))}

      {/* Unified Document Viewer */}
      {viewerOpen && currentResource && (
        <UnifiedDocumentViewer
          fileUrl={currentResource.url}
          fileType={currentResource.type}
          title={currentResource.title}
          onClose={() => setViewerOpen(false)}
        />
      )}
    </>
  )
}
```

## Example 3: Admin Document Preview

```jsx
// In admin pages for previewing uploaded documents

import UnifiedDocumentViewer from '../../components/UnifiedDocumentViewer'

function AdminResourceManagement() {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewDoc, setPreviewDoc] = useState(null)

  const previewDocument = async (resource) => {
    const { data, error } = await supabase.storage
      .from('admin-uploads')
      .createSignedUrl(resource.path, 3600)

    if (error) {
      showToast.error('Failed to load preview')
      return
    }

    setPreviewDoc({
      url: data.signedUrl,
      type: resource.file_type,
      title: `Preview: ${resource.name}`
    })
    setPreviewOpen(true)
  }

  return (
    <>
      {/* Admin resource table */}
      <table>
        {resources.map(resource => (
          <tr key={resource.id}>
            <td>{resource.name}</td>
            <td>
              <button onClick={() => previewDocument(resource)}>
                Preview
              </button>
            </td>
          </tr>
        ))}
      </table>

      {/* Preview Modal */}
      {previewOpen && previewDoc && (
        <UnifiedDocumentViewer
          fileUrl={previewDoc.url}
          fileType={previewDoc.type}
          title={previewDoc.title}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  )
}
```

## Example 4: Course Material Viewer

```jsx
// In src/pages/public/CourseDetail.jsx

import UnifiedDocumentViewer from '../../components/UnifiedDocumentViewer'

function CourseDetail() {
  const [materialViewer, setMaterialViewer] = useState({ open: false })

  const viewMaterial = async (material) => {
    // Material could be PDF notes, Excel worksheets, or Word documents
    const { data, error } = await supabase.storage
      .from('course-materials')
      .createSignedUrl(material.file_path, 3600)

    if (error) {
      showToast.error('Failed to load material')
      return
    }

    setMaterialViewer({
      open: true,
      url: data.signedUrl,
      type: material.file_type,
      title: material.title
    })
  }

  return (
    <>
      {/* Course materials section */}
      <div className="materials-section">
        <h3>Course Materials</h3>
        {materials.map(material => (
          <div key={material.id} className="material-item">
            <FileIcon type={material.file_type} />
            <span>{material.title}</span>
            <button onClick={() => viewMaterial(material)}>
              View
            </button>
          </div>
        ))}
      </div>

      {/* Material Viewer */}
      {materialViewer.open && (
        <UnifiedDocumentViewer
          fileUrl={materialViewer.url}
          fileType={materialViewer.type}
          title={materialViewer.title}
          onClose={() => setMaterialViewer({ open: false })}
        />
      )}
    </>
  )
}
```

## Example 5: Replacing EbookFlipbookReader

If you want to completely replace the existing EbookFlipbookReader component:

```jsx
// In src/pages/public/MyBooks.jsx

import UnifiedDocumentViewer from '../../components/UnifiedDocumentViewer'
// Remove: import EbookFlipbookReader from '../../components/EbookFlipbookReader'

function MyBooks() {
  const [readerOpen, setReaderOpen] = useState(false)
  const [currentBook, setCurrentBook] = useState(null)

  const openBook = async (ebook) => {
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      showToast.error('Please login to read books')
      return
    }

    // Get signed URL
    const { data, error } = await supabase.storage
      .from('ebooks')
      .createSignedUrl(ebook.pdf_path, 3600)

    if (error) {
      showToast.error('Failed to open book')
      return
    }

    setCurrentBook({
      url: data.signedUrl,
      title: ebook.title,
      id: ebook.id
    })
    setReaderOpen(true)
  }

  return (
    <>
      {/* Book grid */}
      {purchasedBooks.map(book => (
        <div key={book.id} className="book-card">
          <img src={book.cover_image} alt={book.title} />
          <h3>{book.title}</h3>
          <button onClick={() => openBook(book)}>
            Read Now
          </button>
        </div>
      ))}

      {/* Unified Document Viewer replacing EbookFlipbookReader */}
      {readerOpen && currentBook && (
        <UnifiedDocumentViewer
          fileUrl={currentBook.url}
          fileType="pdf"
          title={currentBook.title}
          onClose={() => setReaderOpen(false)}
        />
      )}
    </>
  )
}
```

## Example 6: Handling Multiple Document Types

```jsx
// Generic helper function for opening any document type

export const openDocumentViewer = async (file, supabase, setViewerState) => {
  try {
    // Determine file type
    const extension = file.path.split('.').pop().toLowerCase()
    let fileType = 'pdf' // default
    
    if (['doc', 'docx'].includes(extension)) {
      fileType = 'docx'
    } else if (['xls', 'xlsx'].includes(extension)) {
      fileType = 'xlsx'
    } else if (extension === 'pdf') {
      fileType = 'pdf'
    } else {
      throw new Error('Unsupported file type')
    }

    // Get signed URL from appropriate bucket
    const { data, error } = await supabase.storage
      .from(file.bucket)
      .createSignedUrl(file.path, 3600)

    if (error) throw error

    // Set viewer state
    setViewerState({
      open: true,
      fileUrl: data.signedUrl,
      fileType: fileType,
      title: file.title || file.name
    })
  } catch (error) {
    console.error('Error opening document:', error)
    showToast.error('Failed to open document')
  }
}

// Usage in any component:
import { openDocumentViewer } from './utils/documentViewer'

function MyComponent() {
  const [viewer, setViewer] = useState({ open: false })

  const handleOpenDoc = (file) => {
    openDocumentViewer(file, supabase, setViewer)
  }

  return (
    <>
      <button onClick={() => handleOpenDoc(myFile)}>Open</button>
      
      {viewer.open && (
        <UnifiedDocumentViewer
          fileUrl={viewer.fileUrl}
          fileType={viewer.fileType}
          title={viewer.title}
          onClose={() => setViewer({ open: false })}
        />
      )}
    </>
  )
}
```

## Tips for Integration

1. **Always use signed URLs** for Supabase Storage files
2. **Set appropriate expiry times** (3600 = 1 hour is usually sufficient)
3. **Handle errors gracefully** and show user-friendly messages
4. **Close viewer on unmount** to prevent memory leaks
5. **Detect file types automatically** from file extensions
6. **Cache signed URLs** if opening the same document multiple times
7. **Consider adding loading states** while generating signed URLs

## Common Patterns

### Pattern 1: Modal-style viewer
```jsx
{viewerOpen && (
  <UnifiedDocumentViewer
    fileUrl={docUrl}
    fileType="pdf"
    title="Document"
    onClose={() => setViewerOpen(false)}
  />
)}
```

### Pattern 2: Conditional rendering with state
```jsx
const [viewer, setViewer] = useState({ 
  open: false, 
  fileUrl: null, 
  fileType: null, 
  title: null 
})

{viewer.open && (
  <UnifiedDocumentViewer
    fileUrl={viewer.fileUrl}
    fileType={viewer.fileType}
    title={viewer.title}
    onClose={() => setViewer({ open: false })}
  />
)}
```

### Pattern 3: With loading state
```jsx
const [loading, setLoading] = useState(false)
const [viewer, setViewer] = useState({ open: false })

const openDoc = async (file) => {
  setLoading(true)
  try {
    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrl(file.path, 3600)
    
    if (error) throw error
    
    setViewer({
      open: true,
      fileUrl: data.signedUrl,
      fileType: file.type,
      title: file.name
    })
  } catch (error) {
    showToast.error('Failed to open document')
  } finally {
    setLoading(false)
  }
}
```
