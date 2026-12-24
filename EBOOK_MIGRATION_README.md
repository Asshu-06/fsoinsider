# Ebook Migration - Quick Start

## 🎯 What This Does

Migrates ebook data from your old MySQL database to the new Supabase database.

## 📁 Files Created

1. **`migrate-ebooks.js`** - Main migration script
2. **`check-supabase-schema.js`** - Verify Supabase table structure
3. **`MIGRATION_INSTRUCTIONS.md`** - Detailed step-by-step guide
4. **`DATA_MIGRATION_GUIDE.md`** - Overall migration strategy
5. **`MIGRATION_RECOMMENDATION.md`** - Understanding the complexity

## 🚀 Quick Start (3 Steps)

### Step 1: Check if ebooks table is ready

```bash
node check-supabase-schema.js
```

**Expected output:**
```
✅ Ebooks table exists
📊 Found X fields in table
✅ All required fields are present!
   Ready for migration.
```

If you see "Missing fields", you need to add them to Supabase first.

### Step 2: Run the migration

```bash
node migrate-ebooks.js
```

**This will:**
- Read the MySQL SQL file
- Extract ebook data
- Insert into Supabase
- Skip duplicates automatically
- Show progress and summary

### Step 3: Verify on website

Visit: https://fsoinsider.com/ebooks

Check if the ebooks appear correctly.

## ✅ What Happens

**Before:**
- Ebooks only in MySQL database file
- Not visible on new website

**After:**
- Ebooks in Supabase
- Visible on https://fsoinsider.com
- Images and PDFs linked (if accessible)

## ⚠️ Important Notes

### 1. File URLs
- Old files: `uploads/2026/08/file.pdf`
- Converted to: `https://fsoinsider.com/uploads/2026/08/file.pdf`
- **Files must exist on fsoinsider.com** for this to work!

### 2. No Duplicates
- Script checks for existing ebooks by `slug`
- Safe to run multiple times
- Won't create duplicates

### 3. Categories
- If ebooks reference category IDs
- Those categories should exist in Supabase
- Or migration will fail

## 🐛 If Something Goes Wrong

### Migration fails halfway
**Solution**: It's safe to re-run. Script skips already-migrated ebooks.

### Images don't show
**Solution**: Files aren't accessible at the generated URLs
- Check if `https://fsoinsider.com/uploads/...` works
- May need to upload files to Supabase Storage separately

### Some ebooks missing
**Solution**: Check the error summary at end of migration
- Look for specific error messages
- Fix data issues and re-run

## 📊 After Ebook Migration Succeeds

Then you can migrate:
1. **Ebook Categories** - If needed
2. **Courses** - Similar process
3. **Blogs** - Similar process
4. **Users** - More complex (password resets needed)

Each will need its own migration script following the same pattern.

## 🎉 Success Looks Like

```
============================================================
📊 Migration Summary
============================================================
✅ Success: 50
❌ Errors:  0
📚 Total:   50

✨ Migration complete!
```

Then:
- ✅ Ebooks visible on website
- ✅ Images display correctly
- ✅ PDFs open when clicked
- ✅ No duplicates created

## 📞 Need Help?

If migration doesn't work:
1. Run `check-supabase-schema.js` first
2. Copy any error messages
3. Share with me for troubleshooting

---

**Ready?** Start with:
```bash
node check-supabase-schema.js
```
