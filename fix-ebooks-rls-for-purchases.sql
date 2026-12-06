-- Fix Row Level Security for ebooks table to allow viewing purchased ebooks
-- This ensures users can see ebook details when fetching their purchases

-- Enable RLS on ebooks table if not already enabled
ALTER TABLE ebooks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Anyone can view published ebooks" ON ebooks;
DROP POLICY IF EXISTS "Public can view published ebooks" ON ebooks;

-- Policy: Anyone can view published ebooks
CREATE POLICY "Anyone can view published ebooks"
ON ebooks
FOR SELECT
TO anon, authenticated
USING (published = true);

-- Verify policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename = 'ebooks';
