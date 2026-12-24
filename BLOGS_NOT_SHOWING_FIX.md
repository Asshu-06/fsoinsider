# 🚨 Blogs Not Showing - QUICK FIX

## Problem
Your 4 blogs exist in the database but don't show on the `/blogs` page because:
1. Database columns don't match what frontend expects
2. All blogs are marked as unpublished

## Solution (2 minutes)

### 1️⃣ Open Supabase SQL Editor
Go to: https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv/editor

### 2️⃣ Run This File
Copy everything from: **`fix-blogs.sql`**

### 3️⃣ Click "Run"

### 4️⃣ Verify
You should see output showing all 4 blogs with status "✅ Published"

### 5️⃣ Check Your Website
Navigate to `/blogs` - all 4 blogs should now be visible! 🎉

## What It Does
- Adds missing database columns (`blog_title`, `blog_desc`, `blog_img`, `blog_status`)
- Copies data from old columns to new ones
- Publishes all blogs automatically

## Need Help?
See detailed guide: **`BLOG_FIX_STEPS.md`**

---

**Files to use:**
- `fix-blogs.sql` ← Run this in Supabase SQL Editor
- `BLOG_FIX_STEPS.md` ← Detailed instructions
- `check-blog-rls.js` ← Diagnostic tool
