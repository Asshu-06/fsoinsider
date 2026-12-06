-- ============================================
-- FIX ALL EBOOK ISSUES - Run this in Supabase
-- ============================================
-- This fixes both table permissions AND storage permissions

-- ============================================
-- PART 1: Fix Table Permissions
-- ============================================

-- Fix ebook_categories table
DROP POLICY IF EXISTS "Allow public read access to ebook_categories" ON ebook_categories;
DROP POLICY IF EXISTS "Allow authenticated users to insert ebook_categories" ON ebook_categories;
DROP POLICY IF EXISTS "Allow authenticated users to update ebook_categories" ON ebook_categories;
DROP POLICY IF EXISTS "Allow authenticated users to delete ebook_categories" ON ebook_categories;

ALTER TABLE ebook_categories DISABLE ROW LEVEL SECURITY;
GRANT ALL ON ebook_categories TO authenticated;
GRANT ALL ON ebook_categories TO anon;
GRANT ALL ON ebook_categories TO service_role;
ALTER TABLE ebook_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations for all users on ebook_categories"
  ON ebook_categories FOR ALL
  USING (true)
  WITH CHECK (true);

-- Fix ebooks table
DROP POLICY IF EXISTS "Allow public read access to ebooks" ON ebooks;
DROP POLICY IF EXISTS "Allow authenticated users to insert ebooks" ON ebooks;
DROP POLICY IF EXISTS "Allow authenticated users to update ebooks" ON ebooks;
DROP POLICY IF EXISTS "Allow authenticated users to delete ebooks" ON ebooks;

ALTER TABLE ebooks DISABLE ROW LEVEL SECURITY;
GRANT ALL ON ebooks TO authenticated;
GRANT ALL ON ebooks TO anon;
GRANT ALL ON ebooks TO service_role;
ALTER TABLE ebooks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations for all users on ebooks"
  ON ebooks FOR ALL
  USING (true)
  WITH CHECK (true);

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- ============================================
-- PART 2: Fix Storage Permissions
-- ============================================

-- Drop existing storage policies
DROP POLICY IF EXISTS "Public can view ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Anon users can upload ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Anon users can update ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Anon users can delete ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Public Access" ON storage.objects;

-- Create single permissive policy for ebooks bucket (easiest for development)
CREATE POLICY "Public Access to ebooks bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'ebooks')
WITH CHECK (bucket_id = 'ebooks');

-- ============================================
-- PART 3: Verify Setup
-- ============================================

-- Show table permissions
SELECT 
  'ebook_categories' as table_name,
  tablename, 
  tableowner,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'ebook_categories'
UNION ALL
SELECT 
  'ebooks' as table_name,
  tablename, 
  tableowner,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'ebooks';

-- Show table policies
SELECT 
  tablename,
  policyname,
  cmd as operation
FROM pg_policies 
WHERE tablename IN ('ebook_categories', 'ebooks')
ORDER BY tablename, policyname;

-- Show storage bucket (if exists)
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'storage' AND tablename = 'buckets') THEN
    RAISE NOTICE 'Storage bucket info:';
    PERFORM * FROM storage.buckets WHERE name = 'ebooks';
  ELSE
    RAISE NOTICE 'Storage buckets table not found - create bucket via Supabase Dashboard';
  END IF;
END $$;

-- ============================================
-- SUCCESS MESSAGE
-- ============================================
SELECT '✅ All table permissions fixed!' as status;
SELECT '⚠️  Now create the ebooks storage bucket via Supabase Dashboard → Storage' as next_step;
SELECT '⚠️  Make sure to set the bucket as PUBLIC' as important;
