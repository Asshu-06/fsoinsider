# Flipbook Reader Setup Guide

## ✅ What's Been Fixed

1. **PDF.js Worker Initialization** - Fixed the PDF.js worker configuration to use CDN
2. **Signed URL Generation** - Added automatic signed URL generation for secure PDF access
3. **Better Error Messages** - Enhanced error display with troubleshooting tips
4. **Console Logging** - Added detailed logging to help diagnose issues

## 🔧 Steps to Complete Setup

### Step 1: Run SQL Migration in Supabase

1. Go to your Supabase Dashboard → SQL Editor
2. Open the file: `setup-ebook-flipbook-reader.sql`
3. Copy all the SQL code
4. Paste it in Supabase SQL Editor
5. Click **RUN**

This will create:
- `ebook_reading_progress` table (saves user's last page)
- `ebook_bookmarks` table (saves user bookmarks)
- RLS policies for secure access
- Proper indexes for performance

### Step 2: Configure Supabase Storage Bucket

Go to Supabase Dashboard → Storage → ebooks bucket:

**Option A: Make bucket public (simpler, less secure)**
```
1. Click on the 'ebooks' bucket
2. Go to Configuration
3. Set "Public bucket" to ON
```

**Option B: Keep bucket private (more secure, recommended)**
```
The app now generates signed URLs automatically, so private buckets work fine!
Just ensure RLS policies allow authenticated users to read their purchased ebooks.
```

### Step 3: Configure CORS (if needed)

If you still get CORS errors after Step 2, add CORS configuration:

1. Go to Supabase Dashboard → Storage → Configuration
2. Add CORS policy:

```json
{
  "allowedOrigins": ["http://localhost:5173", "https://your-domain.com"],
  "allowedMethods": ["GET", "HEAD"],
  "allowedHeaders": ["*"],
  "maxAge": 3600
}
```

Replace `your-domain.com` with your actual deployed domain.

### Step 4: Test the Reader

1. Make sure you have at least one ebook with a PDF uploaded
2. Make sure you have a purchase record for that ebook (or bypass auth in dev mode)
3. Go to "My Books" page
4. Click "Read Now (Flipbook)" button
5. Check browser console (F12) for any error messages

## 🐛 Debugging

### Check Browser Console

Open browser console (F12) and look for:
```
Loading PDF from URL: https://...
PDF loaded successfully: X pages
```

If you see errors, they will show:
- CORS issues → Fix CORS configuration
- 404 Not Found → PDF file doesn't exist in storage
- Access Denied → Check RLS policies and signed URL generation

### Common Issues

**Issue: "PDF URL is not provided"**
- Solution: The ebook doesn't have a pdf_url in database. Upload PDF via admin panel.

**Issue: "PDF file not found or access denied"**
- Solution: 
  1. Check if file exists in Supabase Storage → ebooks bucket
  2. Verify the file path in database matches the actual file
  3. Try making bucket public temporarily to test

**Issue: "PDF access blocked by CORS policy"**
- Solution: Add CORS configuration (see Step 3 above)

**Issue: "Failed to load PDF. Please try again."**
- Solution: Check browser console for specific error message and troubleshoot accordingly

## 📋 Features Included

✅ Realistic book-style reading experience
✅ Single page view on mobile, double page on desktop
✅ Zoom in/out/reset controls
✅ Fullscreen mode
✅ Page navigation (arrows, keyboard, jump to page)
✅ Bookmarks with add/remove
✅ Reading progress auto-save
✅ Resume from last page
✅ Thumbnails sidebar
✅ Watermark with user email (subtle, bottom-left)
✅ Keyboard shortcuts (arrows, Home, End, Escape)
✅ Performance optimization (lazy loading, preloading nearby pages)

## 🎯 Next Steps

After basic reader works:
1. Test on mobile devices
2. Test with large PDFs (100+ pages)
3. Add more features if needed:
   - 3D page-turning animations (using turn.js or react-pageflip)
   - URL-based page navigation (#p=5)
   - Admin preview in ebook management
   - Standalone reader page at /read/:ebookId
   - Text search within PDF
   - Notes on bookmarks

## 📧 Support

If you encounter issues:
1. Check browser console for errors
2. Verify all SQL tables were created
3. Test with a small PDF first (< 5MB)
4. Make sure the PDF is not corrupted
