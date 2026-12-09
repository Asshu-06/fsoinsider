# Unified Document Viewer

A full-featured document viewer component that supports PDF, DOC/DOCX, and Excel files with full-screen display and left sidebar minimap navigation.

## Features

✅ **Multi-Format Support**
- PDF documents with full page rendering
- DOC/DOCX documents (converted to HTML)
- Excel spreadsheets (XLS/XLSX) with sheet tabs

✅ **Full-Screen Display**
- Documents occupy the entire screen
- Dark theme for comfortable viewing
- Maximum document viewing area

✅ **Left Sidebar Minimap**
- PDF: Page thumbnails for quick navigation
- Excel: Sheet tabs for switching between sheets
- DOC: Scroll navigation indicators
- Toggle on/off for maximum viewing space

✅ **Zoom Controls**
- Zoom in/out buttons (50% - 200%)
- Keyboard shortcuts: `+` to zoom in, `-` to zoom out
- Zoom level indicator

✅ **Keyboard Navigation**
- Arrow keys: Navigate pages (PDF only)
- `+` / `-`: Zoom in/out
- `Escape`: Close viewer

✅ **Optimized Performance**
- Page caching for smooth navigation
- Thumbnail generation for quick preview
- Efficient memory management

## Installation

The component uses these dependencies (already in your project):
```json
{
  "pdfjs-dist": "^3.11.174",
  "mammoth": "^1.13.0",
  "xlsx": "^0.18.5"
}
```

## Usage

### Basic Example

```jsx
import UnifiedDocumentViewer from './components/UnifiedDocumentViewer'

function MyComponent() {
  const [viewerOpen, setViewerOpen] = useState(false)

  return (
    <>
      <button onClick={() => setViewerOpen(true)}>
        Open Document
      </button>

      {viewerOpen && (
        <UnifiedDocumentViewer
          fileUrl="https://example.com/document.pdf"
          fileType="pdf"
          title="My Document"
          onClose={() => setViewerOpen(false)}
        />
      )}
    </>
  )
}
```

### Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `fileUrl` | string | Yes | URL of the document to display |
| `fileType` | string | Yes | File type: 'pdf', 'doc', 'docx', 'xls', 'xlsx' |
| `title` | string | Yes | Document title shown in header |
| `onClose` | function | Yes | Callback when user closes the viewer |

### File Types

#### PDF Documents
```jsx
<UnifiedDocumentViewer
  fileUrl="/path/to/document.pdf"
  fileType="pdf"
  title="Sample PDF"
  onClose={handleClose}
/>
```

Features:
- Page-by-page navigation
- Thumbnail minimap
- Page counter
- Full keyboard navigation

#### Word Documents (DOC/DOCX)
```jsx
<UnifiedDocumentViewer
  fileUrl="/path/to/document.docx"
  fileType="docx"
  title="Sample Document"
  onClose={handleClose}
/>
```

Features:
- Converted to HTML for display
- Scroll navigation
- Maintains formatting
- Zoom support

#### Excel Spreadsheets (XLS/XLSX)
```jsx
<UnifiedDocumentViewer
  fileUrl="/path/to/spreadsheet.xlsx"
  fileType="xlsx"
  title="Sample Spreadsheet"
  onClose={handleClose}
/>
```

Features:
- Sheet tab navigation
- Table display with borders
- Zoom support
- Responsive layout

## Integration with Supabase Storage

If you're using Supabase storage, here's how to integrate:

```jsx
import { supabase } from './lib/supabase'

async function openDocument(storagePath, fileType) {
  // Get signed URL from Supabase
  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(storagePath, 3600) // 1 hour expiry

  if (error) {
    console.error('Error getting signed URL:', error)
    return
  }

  // Open viewer with signed URL
  setViewerConfig({
    fileUrl: data.signedUrl,
    fileType: fileType,
    title: 'My Document'
  })
  setViewerOpen(true)
}
```

## Example Implementation

Visit `/document-preview` route to see a working example with sample documents.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` / `↑` | Previous page (PDF only) |
| `→` / `↓` | Next page (PDF only) |
| `+` | Zoom in |
| `-` | Zoom out |
| `Escape` | Close viewer |

## Styling

The component uses Tailwind CSS classes. The theme is:
- Background: Dark gray (`bg-gray-900`)
- Sidebar: Medium gray (`bg-gray-800`)
- Text: White for high contrast
- Accent: Blue (`bg-blue-600`)

## Performance Tips

1. **For PDFs**: Pages are cached as you navigate. First load may take a moment.
2. **For Excel**: Large spreadsheets may take time to render initially.
3. **For Word**: Complex documents with many images may be slower to convert.

## Troubleshooting

### PDF not loading
- Check CORS settings on your storage bucket
- Verify the PDF URL is accessible
- Check browser console for detailed errors

### DOC/DOCX conversion issues
- Ensure the file is a valid Word document
- Complex formatting may not render perfectly
- Tables and images are supported

### Excel display problems
- Very large spreadsheets may cause performance issues
- Formula values are displayed (not formulas themselves)
- Cell formatting is basic (no colors, borders are added)

## Browser Support

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support (may need PDF.js worker URL adjustment)

## Future Enhancements

Potential additions:
- [ ] Download document button
- [ ] Print functionality
- [ ] Text search within documents
- [ ] Annotations and highlights
- [ ] Multi-page view for PDFs
- [ ] Excel cell editing
- [ ] Comment support

## License

Part of the FSO Insider project.
