# 🔧 Fix Blogs Not Showing - Step by Step

## 📊 Current Status

✅ **Good News:**
- 4 blogs exist in database
- RLS allows public read access
- No permission issues

❌ **Problem:**
- Column `blog_status` doesn't exist
- Frontend expects `blog_title`, `blog_desc`, `blog_img`, `blog_status`
- Database has `title`, `content`, `featured_image_url`, `published`

## 🚀 Quick Fix (5 minutes)

### Step 1: Open Supabase SQL Editor

1. Go to: https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv
2. Click **SQL Editor** in left sidebar
3. Click **New Query**

### Step 2: Run This SQL

Copy and paste this entire block, then click **Run**:

```sql
-- ============================================
-- BLOG SCHEMA FIX
-- Run this SQL in Supabase SQL Editor
-- ============================================

BEGIN;

-- 1. Add blog_title column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_title TEXT;
UPDATE blogs SET blog_title = COALESCE(title, '') WHERE blog_title IS NULL OR blog_title = '';

-- 2. Add blog_desc column  
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_desc TEXT;
UPDATE blogs SET blog_desc = COALESCE(content, '') WHERE blog_desc IS NULL OR blog_desc = '';

-- 3. Add blog_img column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_img TEXT;
UPDATE blogs SET blog_img = COALESCE(featured_image_url, '') WHERE blog_img IS NULL OR blog_img = '';

-- 4. Add blog_status column (1 = Published, 0 = Draft)
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_status INTEGER DEFAULT 0;
UPDATE blogs 
SET blog_status = CASE 
    WHEN published = true THEN 1 
    ELSE 0 
END
WHERE blog_status = 0 OR blog_status IS NULL;

-- 5. Add metadata columns
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_description TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_title TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_keywords TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_slug TEXT;

-- 6. Populate metadata from existing data
UPDATE blogs SET blog_meta_description = description WHERE blog_meta_description IS NULL AND description IS NOT NULL;
UPDATE blogs SET blog_meta_title = title WHERE blog_meta_title IS NULL AND title IS NOT NULL;

-- 7. Generate slugs from titles
UPDATE blogs 
SET blog_slug = lower(
    regexp_replace(
        regexp_replace(COALESCE(title, ''), '[^a-zA-Z0-9\s-]', '', 'g'),
        '\s+', '-', 'g'
    )
)
WHERE (blog_slug IS NULL OR blog_slug = '') AND title IS NOT NULL;

-- 8. Add other expected columns
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_uuid UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS category_id INTEGER;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS updated_by UUID;

COMMIT;

-- Verify the changes
SELECT 
    blog_title,
    blog_status,
    CASE 
        WHEN blog_status = 1 THEN '✅ Published' 
        ELSE '❌ Draft' 
    END as visibility,
    created_at
FROM blogs
ORDER BY created_at DESC;
```

### Step 3: Publish All Blogs

After step 2 completes successfully, run this to make all blogs visible:

```sql
-- Publish all blogs
UPDATE blogs 
SET blog_status = 1 
WHERE blog_status = 0 OR blog_status IS NULL;

-- Verify all are published
SELECT 
    blog_title,
    blog_status,
    '✅ Published' as status
FROM blogs
ORDER BY created_at DESC;
```

You should see all 4 blogs with `blog_status = 1` and status = '✅ Published'.

### Step 4: Verify on Website

1. Open your website
2. Navigate to `/blogs` page
3. Clear cache if needed (Ctrl + Shift + R)
4. **You should see all 4 blogs!** 🎉

## 📋 Expected Results

After running the SQL, your blogs table will have:

| Blog Title | Status | Visible to Users |
|------------|--------|------------------|
| Tukaram Mundhe's Food Safety Crackdown... | Published (1) | ✅ Yes |
| FSSAI on Identical Flavours... | Published (1) | ✅ Yes |
| Fostering Student Growth... | Published (1) | ✅ Yes |
| Why FSSAI Just U-Turned... | Published (1) | ✅ Yes |

## 🎯 What This Does

1. **Adds missing columns** that the frontend expects
2. **Copies data** from old columns to new columns
3. **Converts** `published` (boolean) to `blog_status` (integer)
4. **Publishes** all blogs by setting `blog_status = 1`
5. **Preserves** all existing data

## ✅ Verification Checklist

After running the SQL:

- [ ] SQL executed without errors
- [ ] Verification query shows all blogs with status = "✅ Published"
- [ ] Navigate to `/blogs` on your website
- [ ] All 4 blogs are visible
- [ ] Clicking "Read More" opens the full blog
- [ ] Images display correctly

## 🔧 Alternative: Command Line Method

If you prefer using Node.js, run:

```bash
# Check if pg is installed
npm install pg

# Then you'll need to manually run the SQL above
# The node scripts can't modify schema without direct postgres access
```

## 🆘 Troubleshooting

### SQL Error: "relation blogs does not exist"
- Table name might be different
- Check actual table name in Supabase Table Editor

### Blogs still not showing after migration
Run this verification:
```bash
node check-blog-rls.js
```

### Need to unpublish a blog?
```sql
UPDATE blogs 
SET blog_status = 0 
WHERE blog_title = 'Your Blog Title Here';
```

### Admin panel to manage blogs
Navigate to `/admin/blogs` to:
- Create new blogs
- Edit existing blogs  
- Toggle publish/draft status
- Delete blogs

## 📝 Important Notes

- **No data will be lost** - we're only adding new columns
- **Old columns remain** - `title`, `content`, etc. still exist
- **Reversible** - you can undo by setting `blog_status = 0`
- **Safe to run multiple times** - uses `IF NOT EXISTS` checks

## 🎉 Success!

Once you see blogs on the `/blogs` page, you're all set! The admin panel at `/admin/blogs` will also work correctly for managing future blog posts.
