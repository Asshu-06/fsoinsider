# Ebook Migration Instructions

## 🎯 Goal
Migrate ebook data from MySQL database (`u306170136_fsoinsider.sql`) to Supabase.

## ✅ Prerequisites

Before running the migration:

1. **Backup your Supabase database** (in case something goes wrong)
2. **SQL file** must be at: `c:\Users\saile\Desktop\fsoooo\u306170136_fsoinsider.sql`
3. **Node.js** must be installed
4. **Environment variables** must be set in `.env` file

## 📋 Step-by-Step Instructions

### Step 1: Verify SQL File Location

Make sure the SQL file is in the correct location:
```
c:\Users\saile\Desktop\fsoooo\u306170136_fsoinsider.sql
```

If it's in a different location, either:
- Move it to the location above, OR
- Edit `migrate-ebooks.js` line 51 to point to your file

### Step 2: Install Dependencies (if not already installed)

```bash
cd c:\Users\saile\Desktop\fsoooo\fsoinsider
npm install
```

### Step 3: Run the Migration Script

```bash
node migrate-ebooks.js
```

**Expected Output:**
```
🚀 Starting Ebook Migration...

📂 Reading SQL file: c:\Users\saile\Desktop\fsoooo\u306170136_fsoinsider.sql
✅ SQL file loaded

🔍 Extracting ebook data...
✅ Found 2 ebook records

📚 Processing ebook 1/2...
   Title: Food Safety Handbook
   Slug: food-safety-handbook
   ✅ Migrated successfully (ID: xxx)

📚 Processing ebook 2/2...
   Title: Eat Right India Guide
   Slug: eat-right-india-guide
   ✅ Migrated successfully (ID: xxx)

============================================================
📊 Migration Summary
============================================================
✅ Success: 2
❌ Errors:  0
📚 Total:   2

✨ Migration complete!
```

### Step 4: Verify in Supabase Dashboard

1. Go to: https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv
2. Click **Table Editor** → `ebooks`
3. Verify the new ebooks appear

### Step 5: Check on Website

1. Go to: https://fsoinsider.com/ebooks
2. Or: https://fsoinsider.vercel.app/ebooks
3. Verify ebooks display correctly

## 🔍 What This Script Does

1. **Reads** the MySQL SQL file
2. **Extracts** ebook INSERT statements
3. **Parses** each ebook record
4. **Transforms** MySQL fields to Supabase format:
   - `ebook_title` → `title`
   - `ebook_slug` → `slug`
   - `featured_image` → `featured_image_url`
   - `ebook_file` → `pdf_url`
   - `ebook_status` (0/1) → `published` (true/false)
5. **Checks** for duplicates (by slug)
6. **Inserts** into Supabase `ebooks` table
7. **Reports** success/errors

## ⚠️ Important Notes

### File URLs
The script converts old file paths like:
```
uploads/2026/08/filename.pdf
```

To:
```
https://fsoinsider.com/uploads/2026/08/filename.pdf
```

**This assumes files are still on fsoinsider.com!**

If files are not accessible:
- You'll see broken images/PDFs
- You'll need to manually upload files to Supabase Storage

### Duplicate Handling
- Script checks for duplicates by `slug`
- If a slug already exists, it skips that ebook
- This allows you to run the script multiple times safely

### Category IDs
- MySQL category IDs are preserved
- **Make sure you migrate categories first** if they don't exist in Supabase

## 🐛 Troubleshooting

### Error: "SQL file not found"
**Solution**: Check the file path in Step 1

### Error: "Failed to parse INSERT statement"
**Solution**: The SQL file format might be different. Send me the error details.

### Error: "insert or update on table 'ebooks' violates foreign key constraint"
**Solution**: Migrate `ebook_categories` table first

### Ebooks migrated but images don't show
**Solution**: Files are not accessible at `https://fsoinsider.com/uploads/...`
- Either keep files on old server
- Or download and upload to Supabase Storage (requires separate script)

### Some ebooks failed to migrate
**Solution**: Check the error details at the end of migration
- Look at the specific error messages
- Fix data issues and re-run migration

## 📊 After Migration

Once ebook migration is successful:

1. ✅ Verify all ebooks visible on website
2. ✅ Test opening a few ebooks
3. ✅ Check if PDFs open correctly
4. ✅ Verify images display

Then you can proceed with:
- Migrating `ebook_categories`
- Migrating `courses`
- Migrating `blogs`
- Migrating `users` (more complex)

## 🆘 Need Help?

If migration fails or you encounter issues:
1. Copy the full error message
2. Take a screenshot if needed
3. Share with me for assistance

---

**Ready to migrate?** Run:
```bash
node migrate-ebooks.js
```
