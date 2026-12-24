# ⚡ Quick Fix - Bundle Upload Issues

## Problem
Getting these errors when creating bundles:
- ❌ `permission denied for table exam_bundles`
- ❌ `new row violates row-level security policy`
- ❌ `Failed to upload thumbnail`

## Solution (1 Minute)

### Step 1: Run SQL Fix

1. Open **Supabase Dashboard**
2. Click **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy and paste this entire file: `fix-all-bundle-issues-dev.sql`
5. Click **RUN** (or press Ctrl+Enter)
6. ✅ You should see success messages

### Step 2: Test

1. Refresh your bundle creation page
2. Try creating a bundle with thumbnail
3. ✅ Should work now!

---

## What This Fix Does

- ✅ Grants full permissions to bundle tables
- ✅ Disables RLS (Row Level Security) for development
- ✅ Fixes storage upload policies
- ✅ Allows anyone to upload thumbnails

---

## Important Notes

⚠️ **This is for DEVELOPMENT only**
- Not secure for production
- Before going live, run `setup-examination-bundles.sql` to re-enable RLS

---

## Still Having Issues?

### Bucket Doesn't Exist?

1. Go to **Supabase Dashboard > Storage**
2. Click **Create new bucket**
3. Settings:
   - Name: `exam-bundles`
   - Public: ✅ Yes
   - File size limit: 5MB
   - Allowed MIME types: `image/jpeg, image/jpg, image/png, image/webp`
4. Click **Create bucket**
5. Run the SQL fix again

### Tables Don't Exist?

Run these files first:
1. `setup-examination-bundles.sql` (creates tables)
2. `setup-exam-bundles-storage.sql` (creates bucket)
3. `fix-all-bundle-issues-dev.sql` (fixes permissions)

---

## Success Checklist

After running the fix, you should be able to:
- ✅ Create bundles
- ✅ Upload thumbnail images
- ✅ Set bundle price and description
- ✅ View bundles in admin panel
- ✅ Publish bundles (change status)

---

**That's it! Your bundle system should work now.** 🎉
