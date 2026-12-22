# How to Run the Database Migration

## Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `xchkvfqjhwciviceuvxv`
3. Navigate to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Copy and paste the entire contents of `add-free-ebook-feature.sql`
6. Click **Run** (or press Ctrl+Enter)
7. You should see: "Success. No rows returned"

## Option 2: Using Supabase CLI

```bash
# If you have Supabase CLI installed
supabase db push

# Or execute the SQL file directly
psql "postgresql://postgres:[password]@db.xchkvfqjhwciviceuvxv.supabase.co:5432/postgres" -f add-free-ebook-feature.sql
```

## Verify Migration Success

Run this query in SQL Editor to verify:

```sql
-- Check if is_free column exists
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'ebooks' AND column_name = 'is_free';

-- Expected result:
-- column_name | data_type | column_default
-- is_free     | boolean   | false

-- Check if function exists
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_name = 'user_has_ebook_access';

-- Expected result:
-- routine_name
-- user_has_ebook_access
```

## What This Migration Does

1. ✅ Adds `is_free` column to `ebooks` table (default: FALSE)
2. ✅ Creates index for better query performance
3. ✅ Creates `user_has_ebook_access()` function that checks:
   - Direct purchase
   - Bundle access
   - Free ebook access

## After Running Migration

You can now:
1. Open admin panel → Ebooks → Add/Edit Ebook
2. See new "🎁 Make this eBook FREE" checkbox
3. Mark ebooks as free
4. Users can access free ebooks without purchase
5. Free ebooks appear automatically in user's "My Books"

## Troubleshooting

**Error: "column already exists"**
- The migration has already been run. Safe to ignore.

**Error: "function already exists"**
- The migration has already been run. Safe to ignore.

**Error: "permission denied"**
- Make sure you're connected to the correct database
- Use service_role key or database password

## Need Help?

Check the main implementation guide: `EBOOK_FREE_AND_PREVIEW_IMPLEMENTATION.md`
