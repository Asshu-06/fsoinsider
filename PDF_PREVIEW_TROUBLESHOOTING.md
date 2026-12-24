# PDF Preview Troubleshooting Guide

## Issue: "Failed to load PDF preview"

### Common Causes and Solutions

#### 1. **CORS Issues with Supabase Storage**

**Problem**: Supabase storage bucket may not have CORS enabled properly.

**Solution**: 
- Go to Supabase Dashboard
- Navigate to Storage → ebooks bucket
- Check "Public bucket" option
- Verify CORS settings allow PDF access

**SQL Fix** (run in Supabase SQL Editor):
```sql
-- Ensure ebooks bucket is public
UPDATE storage.buckets
SET public = true
WHERE name = 'ebooks';

-- Check current CORS settings
SELECT * FROM storage.buckets WHERE name = 'ebooks';
```

#### 2. **PDF Worker Not Loading**

**Problem**: The PDF.js worker file cannot be found.

**Solution**:
- File already exists at `/public/pdf.worker.min.mjs`
- Restart your dev server: `npm run dev`
- Clear browser cache (Ctrl+Shift+R or Cmd+Shift+R)

#### 3. **No PDF Uploaded**

**Problem**: The ebook doesn't have a PDF file uploaded yet.

**Solution**:
1. Go to Admin → Ebooks → Ebooks List
2. Edit the ebook
3. Upload a PDF file using the "Upload PDF" button
4. Save the ebook
5. Try viewing it again from the user side

#### 4. **Invalid PDF URL Format**

**Problem**: The PDF URL stored in database is not a valid public URL.

**Check**:
- Open browser console (F12)
- Look for logs showing: "Loading PDF from URL: ..."
- The URL should look like: `https://[project-id].supabase.co/storage/v1/object/public/ebooks/[filename].pdf`

**Fix**:
- Re-upload the PDF from admin panel
- The upload function will generate correct public URL

#### 5. **PDF File Corrupted**

**Problem**: The PDF file itself is corrupted or not a valid PDF.

**Solution**:
- Try opening the PDF directly by clicking the URL in console
- If it doesn't open, re-upload a valid PDF file

---

## Testing Steps

1. **Test with Sample PDF**:
   - Upload a small, simple PDF file (not password protected)
   - Try viewing it

2. **Check Browser Console**:
   ```
   Open DevTools (F12) → Console tab
   Look for:
   - "Loading PDF from URL: ..."
   - "PDF loaded successfully, pages: X"
   - Any error messages
   ```

3. **Check Network Tab**:
   ```
   Open DevTools (F12) → Network tab
   - Filter by "pdf"
   - Try to load the preview
   - Check if PDF request is successful (200 status)
   - If 403/404 error, it's a permissions/URL issue
   ```

4. **Verify Storage Bucket**:
   - Go to Supabase Dashboard → Storage
   - Find "ebooks" bucket
   - Verify it shows as "Public"
   - Click on a PDF file and try to open it

---

## Quick Fix Commands

### Reset Dev Server
```bash
# Stop current server (Ctrl+C)
npm run dev
```

### Clear Browser Cache
- **Chrome/Edge**: Ctrl+Shift+Delete (Windows) or Cmd+Shift+Delete (Mac)
- **Firefox**: Ctrl+Shift+Delete (Windows) or Cmd+Shift+Delete (Mac)
- Select "Cached images and files"
- Clear

---

## Alternative: Direct Download Instead of Preview

If preview continues to fail, you can change the button to direct download:

In `src/pages/public/EbookDetail.jsx`, replace the Preview button with:

```jsx
<a
  href={ebook.pdf_url}
  target="_blank"
  rel="noopener noreferrer"
  className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white font-semibold rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
>
  <Eye className="w-5 h-5" />
  View PDF (External)
</a>
```

---

## Still Not Working?

1. Check the console logs for exact error message
2. Verify the PDF URL is accessible by pasting it in a new browser tab
3. Ensure the ebooks bucket in Supabase is set to PUBLIC
4. Try uploading a different PDF file
5. Check if the file size is within limits (max 50MB)

