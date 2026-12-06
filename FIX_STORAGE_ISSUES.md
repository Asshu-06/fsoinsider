# Fix Ebook Storage Upload Issues

## 🔧 Problem
Error uploading featured images, cover images, or PDF files to Supabase Storage.

## ✅ Solution (3 Steps)

### Step 1: Verify/Create Storage Bucket

1. Open **Supabase Dashboard**
2. Go to **Storage** (left sidebar)
3. Check if **`ebooks`** bucket exists
4. If NOT, create it:
   - Click **New bucket**
   - Name: `ebooks`
   - **Important:** Make it **Public** ✅
   - Click **Create bucket**

### Step 2: Fix Storage Policies

**Option A: Via Supabase Dashboard (Recommended)**

1. In Supabase Dashboard → **Storage** → Click on **`ebooks`** bucket
2. Click **Policies** tab
3. Click **New Policy**
4. Choose **"For full customization"**
5. Create these policies:

**Policy 1: Public Read Access**
```
Policy name: Public Access
Allowed operation: SELECT
Target roles: public
USING expression: true
```

**Policy 2: Public Upload Access**
```
Policy name: Public Upload
Allowed operation: INSERT
Target roles: public
WITH CHECK expression: true
```

**Policy 3: Public Update Access**
```
Policy name: Public Update
Allowed operation: UPDATE
Target roles: public
USING expression: true
```

**Policy 4: Public Delete Access**
```
Policy name: Public Delete
Allowed operation: DELETE
Target roles: public
USING expression: true
```

**Option B: Via SQL (Faster)**

1. Go to **SQL Editor**
2. Copy content from `fix-ebook-storage.sql`
3. Paste and click **RUN**

### Step 3: Verify Bucket Settings

1. In Storage → `ebooks` bucket
2. Click **Configuration**
3. Ensure:
   - ✅ **Public bucket** is enabled
   - File size limit: At least 50MB (for PDFs)
   - Allowed MIME types: Include `image/*` and `application/pdf`

## 🧪 Test Uploads

After fixing:

1. Refresh your app (Ctrl+F5)
2. Try uploading:
   - Featured image (should work)
   - Cover image (should work)
   - PDF file (should work)
   - Gallery images (should work)

You should see success alerts and the files should appear in Supabase Storage.

## 🔍 Debug Upload Issues

The updated code now includes:
- ✅ File type validation
- ✅ File size validation
- ✅ Detailed error messages
- ✅ Console logging
- ✅ Success alerts

**Check Browser Console (F12):**
- Look for "Uploading..." messages
- Check for error details
- Verify public URLs are generated

## 📋 Common Errors & Solutions

### Error: "new row violates row-level security policy"
**Solution:** Run `fix-ebook-storage.sql` to create proper policies

### Error: "Bucket not found"
**Solution:** Create the `ebooks` bucket in Supabase Dashboard → Storage

### Error: "Failed to upload"
**Solution:** 
1. Check bucket is **public**
2. Verify file size limits
3. Check internet connection

### Error: "CORS error"
**Solution:** 
1. Check Supabase project settings
2. Verify CORS configuration allows your localhost
3. Try using the Supabase URL correctly in .env file

## 📝 File Size Limits

Current limits set in code:
- **Images:** 5MB max
- **PDFs:** 50MB max

To change, edit the validation in `Ebooks.jsx`:
```javascript
// For images (line ~90)
if (file.size > 5 * 1024 * 1024) {
  // Change 5 to your desired MB
}

// For PDFs (line ~180)
if (file.size > 50 * 1024 * 1024) {
  // Change 50 to your desired MB
}
```

## 🎯 Bucket Structure

After uploads, your Storage should look like:
```
ebooks/
├── cover_1234567890_abc123.jpg
├── featured_1234567890_def456.jpg
├── pdf_1234567890_ghi789.pdf
├── gallery_1234567890_jkl012.jpg
└── gallery_1234567890_mno345.jpg
```

Each file has a unique timestamp + random string to avoid conflicts.

## ✨ What Changed in Code

### Enhanced Error Handling:
- File type validation (images must be image/*, PDFs must be application/pdf)
- File size validation with user-friendly messages
- Better error messages showing actual error details
- Console logging for debugging
- Success alerts on upload

### Improved Upload Function:
- Uses `Date.now()` for unique timestamps
- Adds random string to prevent conflicts
- Uses `upsert: true` to allow re-uploads
- Removed nested `ebooks/` folder (files in root)
- Returns detailed error messages

## 🔐 Security Notes

**Current Setup:** Public bucket with public policies

✅ **Good for:**
- Development
- Testing
- Quick prototyping

⚠️ **For Production:**
- Consider authenticated-only uploads
- Add file scanning for malware
- Implement storage quotas
- Add rate limiting
- Validate file contents server-side

## 🚀 Quick Fix Command

If you just want to get it working now:

**Run this in Supabase SQL Editor:**
```sql
-- Make everything public (DEVELOPMENT ONLY)
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
CREATE POLICY "Public Access" ON storage.objects FOR ALL USING (bucket_id = 'ebooks');
```

This single policy allows all operations on the ebooks bucket.

## ✅ Verification Checklist

After completing all steps:

- [ ] `ebooks` bucket exists in Supabase Storage
- [ ] Bucket is marked as **Public**
- [ ] Storage policies created (4 policies or 1 permissive policy)
- [ ] File size limit set appropriately (50MB+)
- [ ] Code updated with error handling (already done)
- [ ] App refreshed (Ctrl+F5)
- [ ] Test upload successful
- [ ] Success alert appears
- [ ] File visible in Supabase Storage
- [ ] Public URL generated and working

## 📞 Still Not Working?

1. **Check Browser Console:**
   - Press F12
   - Look at Console tab
   - Find the upload error
   - Share the exact error message

2. **Check Network Tab:**
   - Press F12 → Network tab
   - Try uploading
   - Look for failed requests
   - Check the response

3. **Verify .env file:**
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
   - Both should be correct
   - No extra spaces
   - Restart dev server after changes

4. **Check Supabase Project:**
   - Is project active (not paused)?
   - Is storage enabled?
   - Any billing issues?

---

**After fixing, uploads should work perfectly with detailed error messages and success alerts!**
