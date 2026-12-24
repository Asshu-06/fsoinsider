# Fix Blogs Not Showing - Complete Guide

## Problem Summary

Your blogs are not showing on the user side because:

1. **Schema Mismatch**: Database has columns `title`, `content`, `featured_image_url`, `published` but frontend expects `blog_title`, `blog_desc`, `blog_img`, `blog_status`
2. **All Blogs Unpublished**: All 4 blogs have `published: false`, but frontend filters by `blog_status = 1`

## Solution: Run SQL Migration in Supabase

### Step 1: Open Supabase SQL Editor

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `xchkvfqjhwciviceuvxv`
3. Click on **SQL Editor** in the left sidebar
4. Click **New Query**

### Step 2: Copy and Execute This SQL

```sql
-- ============================================
-- Blog Schema Migration
-- Adds missing columns expected by frontend
-- ============================================

-- Add blog_title column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_title TEXT;
UPDATE blogs SET blog_title = title WHERE blog_title IS NULL OR blog_title = '';

-- Add blog_desc column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_desc TEXT;
UPDATE blogs SET blog_desc = content WHERE blog_desc IS NULL OR blog_desc = '';

-- Add blog_img column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_img TEXT;
UPDATE blogs SET blog_img = featured_image_url WHERE blog_img IS NULL OR blog_img = '';

-- Add blog_status column (INTEGER: 1 = Published, 0 = Draft)
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_status INTEGER DEFAULT 0;
UPDATE blogs 
SET blog_status = CASE 
    WHEN published = true THEN 1 
    ELSE 0 
END;

-- Add blog_meta_description column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_description TEXT;
UPDATE blogs SET blog_meta_description = description WHERE description IS NOT NULL;

-- Add blog_meta_title column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_title TEXT;
UPDATE blogs SET blog_meta_title = title WHERE title IS NOT NULL;

-- Add blog_meta_keywords column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_keywords TEXT;

-- Add blog_slug column
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_slug TEXT;
UPDATE blogs 
SET blog_slug = lower(
    regexp_replace(
        regexp_replace(title, '[^a-zA-Z0-9\s-]', '', 'g'),
        '\s+',
        '-',
        'g'
    )
)
WHERE (blog_slug IS NULL OR blog_slug = '') AND title IS NOT NULL;

-- Add other expected columns
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_uuid UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS category_id INTEGER;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS created_by UUID;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS updated_by UUID;

-- Verify the migration
SELECT 
    id,
    blog_title,
    blog_status,
    CASE 
        WHEN blog_status = 1 THEN '🟢 Published' 
        ELSE '⚪ Draft' 
    END as status,
    created_at
FROM blogs
ORDER BY created_at DESC;
```

### Step 3: Publish All Blogs (Optional)

If you want all blogs to be visible immediately, run this additional SQL:

```sql
-- Publish all blogs
UPDATE blogs SET blog_status = 1 WHERE blog_status = 0;

-- Verify
SELECT 
    blog_title,
    CASE 
        WHEN blog_status = 1 THEN '🟢 Published' 
        ELSE '⚪ Draft' 
    END as status
FROM blogs
ORDER BY created_at DESC;
```

### Step 4: Verify on Frontend

1. Clear your browser cache (Ctrl + Shift + Delete)
2. Navigate to `/blogs` page
3. You should now see all published blogs

## Alternative: Use Node.js Script (If SQL Editor Doesn't Work)

If you prefer to run from command line:

```bash
# Install pg if not already installed
npm install pg

# Edit execute-blog-migration.js and add your database password
# Get password from: Supabase Dashboard > Project Settings > Database > Connection string

# Run the migration
node execute-blog-migration.js

# Then publish all blogs
node publish-all-blogs.js
```

## Current Blog Status

You have **4 blogs** in the database:

1. Tukaram Mundhe's Food Safety Crackdown: Strong Enforcement or Overreach?
2. FSSAI on Identical Flavours in Alcoholic Beverages: Rules, Labelling & Enforcement
3. Fostering Student Growth through Mindful for Your Mentoring Students
4. Why FSSAI Just U-Turned on Warning Labels And What "HIGH SUGAR" in a Red Hexagon Means for You

All currently have `published: false` → will become `blog_status: 0` (Draft)

## Admin Panel Access

After migration, you can manage blog publication status from the admin panel:

- Navigate to: `/admin/blogs`
- Toggle the publish status for each blog
- Published blogs will immediately appear on the user side

## Technical Details

### Frontend Expectations
The React component at `src/pages/public/Blogs.jsx` queries:
```javascript
supabase
  .from('blogs')
  .select('*')
  .eq('blog_status', 1) // Only published blogs
  .order('created_at', { ascending: false })
```

### Schema Mapping
| Old Column | New Column | Frontend Usage |
|------------|------------|----------------|
| `title` | `blog_title` | Blog heading |
| `content` | `blog_desc` | Blog content (HTML) |
| `featured_image_url` | `blog_img` | Featured image |
| `published` (boolean) | `blog_status` (integer) | 1 = Published, 0 = Draft |
| `description` | `blog_meta_description` | SEO & preview text |

## Troubleshooting

### Blogs still not showing?

1. **Check blog_status values:**
   ```sql
   SELECT blog_title, blog_status FROM blogs;
   ```
   Should be `1` for published blogs

2. **Check RLS policies:**
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'blogs';
   ```
   Ensure anonymous users can read published blogs

3. **Clear frontend cache:**
   - Hard refresh: Ctrl + Shift + R
   - Clear cache and reload

4. **Check browser console:**
   - Open DevTools (F12)
   - Look for errors in Console tab
   - Check Network tab for failed API calls

## Success Indicators

✅ SQL runs without errors  
✅ Verification query shows correct blog_status values  
✅ Blogs appear on `/blogs` page  
✅ Blog detail pages load correctly  
✅ Admin panel can toggle publish status  

## Need Help?

Run this diagnostic script:
```bash
node check-blog-status.js
```

This will show you the current state of all blogs and their status.
