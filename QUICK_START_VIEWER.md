# Quick Start Guide - Unified Document Viewer

## 🚀 Fastest Way to Use the Viewer

### Step 1: Import Components

```jsx
import { useState } from 'react'
import UnifiedDocumentViewer from '../components/UnifiedDocumentViewer'
import { supabase } from '../lib/supabase'
```

### Step 2: Add State

```jsx
const [viewerOpen, setViewerOpen] = useState(false)
const [currentDoc, setCurrentDoc] = useState(null)
```

### Step 3: Create Open Function

```jsx
const openDocument = async (filePath, fileName, bucket = 'ebooks') => {
  // Get signed URL
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, 3600)

  if (error) {
    alert('Failed to open document')
    return
  }

  // Detect file type from extension
  const ext = filePath.split('.').pop().toLowerCase()
  let type = 'pdf'
  if (ext === 'docx' || ext === 'doc') type = 'docx'
  if (ext === 'xlsx' || ext === 'xls') type = 'xlsx'

  setCurrentDoc({
    url: data.signedUrl,
    type: type,
    title: fileName
  })
  setViewerOpen(true)
}
```

### Step 4: Add Viewer Component

```jsx
return (
  <>
    {/* Your button to open document */}
    <button onClick={() => openDocument('path/to/file.pdf', 'My Document')}>
      Open Document
    </button>

    {/* Document Viewer */}
    {viewerOpen && currentDoc && (
      <UnifiedDocumentViewer
        fileUrl={currentDoc.url}
        fileType={currentDoc.type}
        title={currentDoc.title}
        onClose={() => setViewerOpen(false)}
      />
    )}
  </>
)
```

## ✨ Complete Example

```jsx
import { useState } from 'react'
import UnifiedDocumentViewer from '../components/UnifiedDocumentViewer'
import { supabase } from '../lib/supabase'

function MyComponent() {
  const [viewerOpen, setViewerOpen] = useState(false)
  const [currentDoc, setCurrentDoc] = useState(null)

  const openDocument = async (filePath, fileName, bucket = 'ebooks') => {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, 3600)

    if (error) {
      alert('Failed to open document')
      return
    }

    const ext = filePath.split('.').pop().toLowerCase()
    let type = 'pdf'
    if (ext === 'docx' || ext === 'doc') type = 'docx'
    if (ext === 'xlsx' || ext === 'xls') type = 'xlsx'

    setCurrentDoc({
      url: data.signedUrl,
      type: type,
      title: fileName
    })
    setViewerOpen(true)
  }

  return (
    <>
      <div className="p-4">
        <h1>My Documents</h1>
        
        {/* Example: Open PDF */}
        <button 
          onClick={() => openDocument('documents/sample.pdf', 'Sample PDF')}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          Open PDF
        </button>

        {/* Example: Open Word Doc */}
        <button 
          onClick={() => openDocument('documents/sample.docx', 'Sample Document')}
          className="px-4 py-2 bg-green-600 text-white rounded ml-2"
        >
          Open Word Doc
        </button>

        {/* Example: Open Excel */}
        <button 
          onClick={() => openDocument('documents/sample.xlsx', 'Sample Spreadsheet')}
          className="px-4 py-2 bg-purple-600 text-white rounded ml-2"
        >
          Open Excel
        </button>
      </div>

      {/* Document Viewer */}
      {viewerOpen && currentDoc && (
        <UnifiedDocumentViewer
          fileUrl={currentDoc.url}
          fileType={currentDoc.type}
          title={currentDoc.title}
          onClose={() => setViewerOpen(false)}
        />
      )}
    </>
  )
}

export default MyComponent
```

## 🎯 Even Simpler with Helper Hook

Use the provided helper hook for cleaner code:

```jsx
import { useDocumentViewer } from '../utils/documentViewer'
import UnifiedDocumentViewer from '../components/UnifiedDocumentViewer'
import { supabase } from '../lib/supabase'

function MyComponent() {
  const { viewerState, openDocument, closeDocument } = useDocumentViewer()

  const handleOpenDoc = () => {
    openDocument({
      supabase,
      bucket: 'ebooks',
      path: 'documents/sample.pdf',
      title: 'My Document'
    })
  }

  return (
    <>
      <button onClick={handleOpenDoc}>
        Open Document
      </button>

      {viewerState.open && (
        <UnifiedDocumentViewer
          fileUrl={viewerState.fileUrl}
          fileType={viewerState.fileType}
          title={viewerState.title}
          onClose={closeDocument}
        />
      )}
    </>
  )
}
```

## 📋 Common Use Cases

### Opening an Ebook

```jsx
const openEbook = async (ebook) => {
  const { data } = await supabase.storage
    .from('ebooks')
    .createSignedUrl(ebook.pdf_path, 3600)

  setCurrentDoc({
    url: data.signedUrl,
    type: 'pdf',
    title: ebook.title
  })
  setViewerOpen(true)
}
```

### Opening a Free Resource

```jsx
const openResource = async (resource) => {
  const { data } = await supabase.storage
    .from('free-resources')
    .createSignedUrl(resource.file_path, 3600)

  // Auto-detect type
  const ext = resource.file_path.split('.').pop()
  
  setCurrentDoc({
    url: data.signedUrl,
    type: ext,
    title: resource.title
  })
  setViewerOpen(true)
}
```

### Opening Course Material

```jsx
const openMaterial = async (material) => {
  const { data } = await supabase.storage
    .from('course-materials')
    .createSignedUrl(material.file_path, 3600)

  setCurrentDoc({
    url: data.signedUrl,
    type: material.file_type,
    title: material.title
  })
  setViewerOpen(true)
}
```

## 🎨 Styling Tips

The viewer uses full-screen overlay. It automatically:
- Covers entire viewport
- Has dark theme
- Provides close button
- Supports keyboard shortcuts

No additional styling needed!

## ⚡ Performance Tips

1. **Cache signed URLs** if opening same document multiple times
2. **Set appropriate expiry** (3600 seconds = 1 hour is good)
3. **Close viewer properly** to free memory
4. **Preload thumbnails** happen automatically for PDFs

## 🐛 Troubleshooting

### Document won't load
- Check CORS settings on Supabase storage bucket
- Verify file exists at the path
- Check browser console for errors

### Wrong file type
- Make sure fileType matches actual file: 'pdf', 'docx', 'xlsx'
- Use lowercase for file types

### Viewer not closing
- Make sure onClose prop is properly set
- Verify setViewerOpen(false) is called

## 🎯 Test It Now!

Visit **http://localhost:5173/document-preview** to see the viewer in action with example documents.

## 📚 More Examples

See `INTEGRATION_EXAMPLES.md` for detailed integration patterns with existing components.

See `UNIFIED_DOCUMENT_VIEWER.md` for complete API documentation.
