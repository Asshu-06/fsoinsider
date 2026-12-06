-- ============================================
-- SIMPLE FIX - Run this in Supabase SQL Editor
-- ============================================

-- Fix ebook_categories table permissions
ALTER TABLE ebook_categories DISABLE ROW LEVEL SECURITY;
GRANT ALL ON ebook_categories TO authenticated, anon, service_role;
ALTER TABLE ebook_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on ebook_categories" ON ebook_categories;
CREATE POLICY "Allow all on ebook_categories"
  ON ebook_categories FOR ALL
  USING (true) WITH CHECK (true);

-- Fix ebooks table permissions
ALTER TABLE ebooks DISABLE ROW LEVEL SECURITY;
GRANT ALL ON ebooks TO authenticated, anon, service_role;
ALTER TABLE ebooks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on ebooks" ON ebooks;
CREATE POLICY "Allow all on ebooks"
  ON ebooks FOR ALL
  USING (true) WITH CHECK (true);

-- Fix storage permissions for ebooks bucket
DROP POLICY IF EXISTS "Public ebooks access" ON storage.objects;
CREATE POLICY "Public ebooks access"
  ON storage.objects FOR ALL
  USING (bucket_id = 'ebooks')
  WITH CHECK (bucket_id = 'ebooks');

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;

-- Done!
SELECT '✅ Permissions fixed!' as status;
