-- Fix permissions for ebook_categories table
-- This grants all necessary permissions for development

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public read access to ebook_categories" ON ebook_categories;
DROP POLICY IF EXISTS "Allow authenticated users to insert ebook_categories" ON ebook_categories;
DROP POLICY IF EXISTS "Allow authenticated users to update ebook_categories" ON ebook_categories;
DROP POLICY IF EXISTS "Allow authenticated users to delete ebook_categories" ON ebook_categories;

-- Disable RLS temporarily to create policies
ALTER TABLE ebook_categories DISABLE ROW LEVEL SECURITY;

-- Grant all permissions to authenticated users
GRANT ALL ON ebook_categories TO authenticated;
GRANT ALL ON ebook_categories TO anon;
GRANT ALL ON ebook_categories TO service_role;

-- Grant usage on sequence if it exists
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Re-enable RLS
ALTER TABLE ebook_categories ENABLE ROW LEVEL SECURITY;

-- Create permissive policies for development
CREATE POLICY "Allow all operations for authenticated users on ebook_categories"
  ON ebook_categories
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations for anon users on ebook_categories"
  ON ebook_categories
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);

-- Also fix ebooks table permissions for new columns
GRANT ALL ON ebooks TO authenticated;
GRANT ALL ON ebooks TO anon;
GRANT ALL ON ebooks TO service_role;

-- Drop existing ebooks policies
DROP POLICY IF EXISTS "Allow public read access to ebooks" ON ebooks;
DROP POLICY IF EXISTS "Allow authenticated users to insert ebooks" ON ebooks;
DROP POLICY IF EXISTS "Allow authenticated users to update ebooks" ON ebooks;
DROP POLICY IF EXISTS "Allow authenticated users to delete ebooks" ON ebooks;

-- Disable RLS temporarily
ALTER TABLE ebooks DISABLE ROW LEVEL SECURITY;

-- Re-enable RLS
ALTER TABLE ebooks ENABLE ROW LEVEL SECURITY;

-- Create permissive policies for ebooks
CREATE POLICY "Allow all operations for authenticated users on ebooks"
  ON ebooks
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations for anon users on ebooks"
  ON ebooks
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);

-- Verify table exists and show permissions
SELECT 
  tablename, 
  tableowner,
  rowsecurity
FROM pg_tables 
WHERE tablename IN ('ebook_categories', 'ebooks');

-- Show policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename IN ('ebook_categories', 'ebooks');
