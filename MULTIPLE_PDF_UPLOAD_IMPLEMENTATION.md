# Multiple PDF Upload for Ebooks - Implementation Guide

## Overview
Enabled uploading and managing multiple PDF files for a single ebook. Users can now add multiple chapters, volumes, or related PDFs to one ebook.

## Changes Made

### 1. Database Changes
**File:** `add-multiple-pdfs-to-ebooks.sql`

- Added `pdf_urls` column (JSONB array) to store multiple PDFs
- Each PDF object contains: `{url: string, name: string, size: string}`
- Migrated existing `pdf_url` data to `pdf_urls` array format
- Added GIN index for better query performance
- Maintained backward compatibility with `pdf_url` column

**To apply:** Run the SQL file in Supabase SQL Editor

### 2. Admin Panel Updates
**File:** `src/pages/admin/Ebooks.jsx`

**Form Data Structure:**
- Changed from `pdf_url: ''` to `pdf_urls: []`
- Supports both old and new format for editing existing ebooks

**PDF Upload Function:**
- Now accepts multiple PDF files at once
- Validates each file (type, size max 50MB)
- Uploads all files and stores metadata
- Shows progress during upload

**UI Changes:**
- Upload input now accepts `multiple` PDFs
- Displays list of uploaded PDFs with names and sizes
- Each PDF has a remove button (X icon)
- Shows file name, size, and preview link
- File Size and Pages fields separated into their own row

### 3. User Display Updates
**File:** `src/pages/public/MyBooks.jsx`

**Data Fetching:**
- Now selects both `pdf_url` and `pdf_urls` from database
- Backward compatible with existing ebooks

**PDF Viewing/Downloading:**
- Updated `handleViewPDF()` to accept PDF index
- Updated `handleDownloadPDF()` to accept PDF index
- Functions support both old (`pdf_url`) and new (`pdf_urls`) formats
- Downloads include chapter/file name in filename

**UI Changes:**
- **Single PDF:** Shows normal "Read Now" and "Download PDF" buttons
- **Multiple PDFs:** Shows "Select Chapter:" label with individual buttons for each PDF
- Each row has a "Read" button and optional "Download" button (if permission allows)
- PDF names clearly displayed (e.g., "Chapter 1", "Introduction", etc.)

## How to Use

### For Admins (Creating/Editing Ebooks)

1. Go to Admin Panel → Ebooks
2. Click "Create New Ebook" or edit existing ebook
3. In the "Ebook PDF Files" field:
   - Click "Choose Files"
   - Select multiple PDF files (hold Ctrl/Cmd)
   - Or select files one at a time and upload multiple times
4. Each PDF appears in a list with:
   - File name
   - File size
   - Link to view
   - Remove button (X)
5. You can upload more PDFs or remove unwanted ones
6. Save the ebook

### For Users (Reading Ebooks)

**Single PDF:**
- "Read Now" button - Opens the PDF viewer
- "Download PDF" button (if allowed)

**Multiple PDFs:**
- See "Select Chapter:" label
- Each PDF has its own row with:
  - Eye icon + PDF name (e.g., "Chapter 1") - Opens viewer
  - Download icon (if download allowed)
- Click any PDF to read or download

## Backward Compatibility

✅ Existing ebooks with `pdf_url` continue to work
✅ They automatically display as single PDF
✅ Migration script converts old format to new format
✅ No data loss or breaking changes

## Technical Details

### PDF URLs Format (JSONB)
```json
[
  {
    "url": "https://...supabase.co/storage/v1/.../pdf_123.pdf",
    "name": "Chapter 1 - Introduction",
    "size": "5.2 MB"
  },
  {
    "url": "https://...supabase.co/storage/v1/.../pdf_124.pdf",
    "name": "Chapter 2 - Main Content",
    "size": "12.8 MB"
  }
]
```

### Download Key Format
Changed from `downloading[purchase.id]` to `downloading[purchase.id-pdfIndex]` to track individual PDF downloads when multiple exist.

## Benefits

1. **Better Organization:** Group related PDFs under one ebook
2. **Flexible Structure:** Chapters, volumes, supplements, answer keys
3. **User Choice:** Users pick which part to read/download
4. **Backward Compatible:** No impact on existing ebooks
5. **Admin Friendly:** Upload multiple files in one go

## Testing Checklist

- [ ] Run SQL migration script
- [ ] Create new ebook with multiple PDFs
- [ ] Verify PDFs display in admin list
- [ ] Edit ebook and add more PDFs
- [ ] Remove individual PDFs
- [ ] View ebook in "My Books" page
- [ ] Test "Read Now" for each PDF
- [ ] Test "Download" for each PDF (if allowed)
- [ ] Verify existing single-PDF ebooks still work
- [ ] Check that old ebooks migrated correctly

## Future Enhancements

- Reorder PDFs (drag & drop)
- Bulk delete PDFs
- PDF preview thumbnails
- Chapter/section grouping
- Progress tracking per PDF
