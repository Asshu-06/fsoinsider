# ⚠️ IMPORTANT - Run This SQL First! ⚠️

## The Problem

Your admin panel is getting this error when trying to save blogs:
```
Error saving blog: null value in column "title" of relation "blogs" violates not-null constraint
```

This means the database schema doesn't have the columns the frontend expects.

## The Solution (2 Steps)

### Step 1: Run the SQL Migration

**Go to Supabase SQL Editor:**
https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv/sql

**Copy and paste this SQL, then click "Run":**

```sql
-- ============================================
-- BLOG SCHEMA FIX - Run this FIRST
-- ============================================

BEGIN;

-- 1. Add new columns that the frontend expects
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_title TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_desc TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_img TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_status INTEGER DEFAULT 0;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_description TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_title TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_keywords TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_slug TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_uuid UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS category_id INTEGER;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS updated_by UUID;

-- 2. If old columns exist, copy their data
UPDATE blogs SET blog_title = title WHERE blog_title IS NULL AND title IS NOT NULL;
UPDATE blogs SET blog_desc = content WHERE blog_desc IS NULL AND content IS NOT NULL;
UPDATE blogs SET blog_img = featured_image_url WHERE blog_img IS NULL AND featured_image_url IS NOT NULL;
UPDATE blogs SET blog_meta_description = description WHERE blog_meta_description IS NULL AND description IS NOT NULL;
UPDATE blogs SET blog_meta_title = title WHERE blog_meta_title IS NULL AND title IS NOT NULL;

-- 3. Convert published boolean to blog_status integer
UPDATE blogs 
SET blog_status = CASE 
    WHEN published = true THEN 1 
    ELSE 0 
END
WHERE blog_status = 0 AND published IS NOT NULL;

-- 4. Generate slugs if missing
UPDATE blogs 
SET blog_slug = lower(
    regexp_replace(
        regexp_replace(COALESCE(title, blog_title, 'blog'), '[^a-zA-Z0-9\\s-]', '', 'g'),
        '\\s+', '-', 'g'
    )
)
WHERE (blog_slug IS NULL OR blog_slug = '');

-- 5. OPTIONAL: Make old columns nullable (so they don't cause errors)
ALTER TABLE blogs ALTER COLUMN title DROP NOT NULL;
ALTER TABLE blogs ALTER COLUMN content DROP NOT NULL;

COMMIT;

-- Verify the changes
SELECT 
    id,
    blog_title,
    blog_status,
    CASE 
        WHEN blog_status = 1 THEN '✅ Published' 
        ELSE '⚪ Draft' 
    END as status,
    created_at
FROM blogs
ORDER BY created_at DESC;
```

### Step 2: Verify It Worked

After running the SQL, you should see output showing your blogs with the correct columns.

Expected output:
```
id                                   | blog_title              | blog_status | status        | created_at
-------------------------------------|-------------------------|-------------|---------------|------------
099775b2-a737-5d6f-8ec2-5af5454f9673 | Tukaram Mundhe's Food...| 0           | ⚪ Draft      | 2026-08-23...
```

## Step 3: Try Creating a Blog Again

1. Go back to your admin panel: `fsoinsider.com/admin/blogs`
2. Click "Create Blog"
3. Fill in the details
4. Upload an image
5. Click "Create"
6. It should work now! ✅

## Troubleshooting

### Still getting errors?

Run this diagnostic:
```bash
node check-blog-status.js
```

This will show you the current state of your database.

### Need to publish existing blogs?

After the migration, run this SQL to make all blogs visible:
```sql
UPDATE blogs SET blog_status = 1 WHERE blog_status = 0;
```

---

**Files Reference:**
- Full SQL: `fix-blogs.sql`
- Detailed guide: `BLOG_FIX_STEPS.md`
- This guide: `RUN_THIS_FIRST.md`
