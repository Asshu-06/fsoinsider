# File Upload to Supabase Storage Guide

## 🎯 Goal
Upload all files from `uploads.zip` to Supabase Storage so images and PDFs work on the new website.

---

## 📦 What You Have

**uploads.zip** contains all the uploaded files from your old system:
- `uploads/2026/08/` - August 2026 files
- `uploads/2026/09/` - September 2026 files
- etc.

These include:
- 📄 PDF files (ebooks)
- 🖼️ Images (featured images, thumbnails)
- 📹 Videos (if any)
- 📝 Documents

---

## 🚀 Upload Process (2 Steps)

### Step 1: Upload Files to Supabase Storage

```bash
node upload-files-to-supabase.js
```

**What this does:**
1. ✅ Extracts `uploads.zip`
2. ✅ Creates `uploads` bucket in Supabase (if doesn't exist)
3. ✅ Uploads all files preserving folder structure
4. ✅ Skips duplicates (safe to re-run)
5. ✅ Shows progress and summary

**Expected output:**
```
🚀 Starting File Upload to Supabase Storage...

📦 Extracting uploads.zip...
✅ Extracted to: C:\Users\saile\Desktop\fsoooo\fsoinsider\uploads_extracted

📂 Scanning for files...
   Found 150 files

🪣 Checking if storage bucket exists...
   ✅ Bucket already exists

📤 Uploading files to Supabase Storage...

[1/150] 2026/08/file1.pdf
   ✅ Uploaded: 2026/08/file1.pdf
[2/150] 2026/08/image1.png
   ✅ Uploaded: 2026/08/image1.png
...

============================================================
📊 Upload Summary
============================================================
📦 Files extracted: 150
✅ Files uploaded:  150
⏭️  Files skipped:   0
❌ Errors:          0
============================================================

✨ Upload complete!
```

**Time:** 5-10 minutes depending on file count and size

---

### Step 2: Update Database URLs

After files are uploaded, update database to use new Supabase URLs:

```bash
node update-database-urls.js
```

**What this does:**
1. ✅ Finds all ebook records
2. ✅ Finds all course records
3. ✅ Finds all blog records
4. ✅ Converts old URLs to Supabase Storage URLs
5. ✅ Updates database

**Before:**
```
featured_image_url: https://fsoinsider.com/uploads/2026/08/image.png
pdf_url: https://fsoinsider.com/uploads/2026/08/file.pdf
```

**After:**
```
featured_image_url: https://xchkvfqjhwciviceuvxv.supabase.co/storage/v1/object/public/uploads/2026/08/image.png
pdf_url: https://xchkvfqjhwciviceuvxv.supabase.co/storage/v1/object/public/uploads/2026/08/file.pdf
```

**Expected output:**
```
🔄 Updating Database URLs to Supabase Storage...

📚 Updating Ebook URLs...
   Found 50 ebooks
   ✅ Updated: Food Safety Handbook
   ✅ Updated: Eat Right India Guide
   ...
   Updated 50/50 ebooks

🎓 Updating Course URLs...
   Found 30 courses
   Updated 30/30 courses

📰 Updating Blog URLs...
   Found 25 blogs
   Updated 25/25 blogs

============================================================
📊 Update Summary
============================================================
Ebooks:  50/50 updated
Courses: 30/30 updated
Blogs:   25/25 updated
============================================================

✨ URL update complete!
```

**Time:** 1-2 minutes

---

## ✅ Verification

After completing both steps:

### 1. Check Supabase Dashboard
1. Go to: https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv
2. Click **Storage**
3. Click **uploads** bucket
4. Verify files are there with correct folder structure

### 2. Check Website
1. Visit: https://fsoinsider.com/ebooks
2. Click on an ebook
3. **Verify:**
   - ✅ Featured image displays
   - ✅ PDF opens when clicked
   - ✅ No broken images

### 3. Test Multiple Items
- Test 5-10 random ebooks
- Test a few courses
- Test a few blog posts
- Verify all images and PDFs work

---

## 📁 File Structure in Supabase

After upload, your Supabase Storage will look like:

```
uploads/
├── 2026/
│   ├── 08/
│   │   ├── file1.pdf
│   │   ├── image1.png
│   │   └── ...
│   ├── 09/
│   │   ├── file2.pdf
│   │   └── ...
│   └── 10/
│       └── ...
```

**URLs will be:**
```
https://xchkvfqjhwciviceuvxv.supabase.co/storage/v1/object/public/uploads/2026/08/file1.pdf
```

---

## ⚠️ Important Notes

### Bucket Settings
The script creates a **public** bucket with:
- Max file size: 50MB
- Allowed types: Images, PDFs, Videos, Documents

### Duplicates
- Script checks if file already exists
- Won't re-upload duplicates
- Safe to run multiple times

### Rate Limiting
- Script adds 100ms delay between uploads
- Prevents Supabase API rate limits
- Let it run without interruption

### Cleanup
- Script automatically deletes temporary extracted files
- Original `uploads.zip` remains untouched

---

## 🐛 Troubleshooting

### "uploads.zip not found"
**Fix:** Place `uploads.zip` at:
```
c:\Users\saile\Desktop\fsoooo\uploads.zip
```

### "Bucket creation failed"
**Fix:** Create bucket manually:
1. Supabase Dashboard → Storage
2. Click "New bucket"
3. Name: `uploads`
4. Public: Yes
5. Click Create

### "Some files failed to upload"
**Solution:**
- Check error messages
- Verify file isn't corrupted
- Re-run script (it will skip successful uploads)

### URLs not updating in database
**Solution:**
- Verify files uploaded successfully first
- Check that table names match (ebooks, courses, blogs)
- Run script with `--verbose` flag for details

### Images still broken after update
**Possible causes:**
1. Files didn't upload successfully
2. File paths in database don't match uploaded files
3. Bucket is not public

**Fix:**
- Verify files in Supabase Dashboard
- Check one record manually in database
- Ensure bucket is public

---

## 📊 Expected Statistics

For a typical FSO Insider installation:

| Item | Count |
|------|-------|
| Total files | 100-200 |
| PDF files | 50-100 |
| Images | 50-100 |
| Upload time | 5-10 min |
| URL updates | 1-2 min |
| **Total time** | **10-15 min** |

---

## 🎯 Success Criteria

**Upload is successful when:**
- ✅ All files in Supabase Storage
- ✅ Folder structure preserved
- ✅ Database URLs updated
- ✅ Images display on website
- ✅ PDFs open correctly
- ✅ No 404 or broken links

---

## 🔄 Complete Migration Order

If you're doing the full migration:

```bash
# 1. Check Supabase schema
node check-supabase-schema.js

# 2. Migrate data
node migrate-ebooks.js
node migrate-all-data.js

# 3. Upload files (THIS STEP)
node upload-files-to-supabase.js
node update-database-urls.js

# 4. Send password resets
node send-password-resets.js

# 5. Verify everything works!
```

---

## 📞 Need Help?

If upload fails:
1. Check console error messages
2. Verify `uploads.zip` is not corrupted
3. Try extracting zip manually first
4. Contact with error logs

---

## 🚀 Ready to Upload?

**Run these commands:**

```bash
# Step 1: Upload files
node upload-files-to-supabase.js

# Step 2: Update database
node update-database-urls.js

# Step 3: Test website
# Visit: https://fsoinsider.com/ebooks
```

Good luck! 🎉
