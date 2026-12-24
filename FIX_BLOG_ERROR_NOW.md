# 🚨 Fix "Error saving blog" - Quick Guide

## What's Happening?

You're seeing this error when trying to create a blog:
```
Error saving blog
null value in column "title" of relation "blogs"
```

**Why?** The database table is missing the required columns.

## Fix It in 2 Minutes ⏱️

### Step 1: Open Supabase SQL Editor

Click this link (opens your project):
👉 **https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv/sql**

### Step 2: Copy This SQL

Open the file: **`fix-blogs.sql`** (in your project root)

Or copy this shortened version:

```sql
BEGIN;

-- Add new columns
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_title TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_desc TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_img TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_status INTEGER DEFAULT 0;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_description TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_title TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_keywords TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_slug TEXT;

-- Copy data from old columns if they exist
UPDATE blogs SET blog_title = title WHERE blog_title IS NULL AND title IS NOT NULL;
UPDATE blogs SET blog_desc = content WHERE blog_desc IS NULL AND content IS NOT NULL;
UPDATE blogs SET blog_img = featured_image_url WHERE blog_img IS NULL AND featured_image_url IS NOT NULL;

-- Make old columns nullable
ALTER TABLE blogs ALTER COLUMN title DROP NOT NULL;
ALTER TABLE blogs ALTER COLUMN content DROP NOT NULL;

COMMIT;
```

### Step 3: Click "Run" in Supabase

The SQL should execute without errors.

### Step 4: Try Creating Blog Again

1. Reload your admin page: `fsoinsider.com/admin/blogs`
2. Click "Create Blog"
3. Fill in the form
4. Upload image
5. Click "Create"

✅ **It should work now!**

---

## Visual Steps

```
1. Click link above
   ↓
2. Paste SQL in editor
   ↓
3. Click green "Run" button
   ↓
4. Wait for "Success" message
   ↓
5. Go back to admin panel
   ↓
6. Create blog ✅
```

## Still Having Issues?

### Error: "column does not exist"
- Run the SQL again (it's safe to run multiple times)

### Error: "permission denied"
- Make sure you're logged into Supabase dashboard
- Check that you're in the correct project

### Image upload fails
- Already fixed! The blogs bucket was created

### Want to publish existing blogs?
After the fix, run this SQL to make all blogs visible:
```sql
UPDATE blogs SET blog_status = 1;
```

---

**Need Help?**
- Full SQL file: `fix-blogs.sql`
- Detailed guide: `BLOG_FIX_STEPS.md`
- Diagnostic tool: Run `node check-blog-status.js`
