-- Fix RLS policies for examinations table to allow admin CRUD operations
-- Run this in Supabase SQL Editor

-- First, check current policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'examinations';

-- Drop restrictive policies if they exist (we'll recreate them properly)
DROP POLICY IF EXISTS "Public can view published examinations" ON examinations;
DROP POLICY IF EXISTS "Admin can manage examinations" ON examinations;
DROP POLICY IF EXISTS "Admin full access to examinations" ON examinations;
DROP POLICY IF EXISTS "Admins can insert examinations" ON examinations;
DROP POLICY IF EXISTS "Admins can update examinations" ON examinations;
DROP POLICY IF EXISTS "Admins can delete examinations" ON examinations;

-- Enable RLS (if not already enabled)
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public can view published examinations
CREATE POLICY "Public can view published examinations" 
ON examinations FOR SELECT
TO public
USING (published = true AND archived = false);

-- Policy 2: Admin can SELECT all examinations
CREATE POLICY "Admin can select all examinations" 
ON examinations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Policy 3: Admin can INSERT examinations
CREATE POLICY "Admin can insert examinations" 
ON examinations FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Policy 4: Admin can UPDATE examinations
CREATE POLICY "Admin can update examinations" 
ON examinations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Policy 5: Admin can DELETE examinations
CREATE POLICY "Admin can delete examinations" 
ON examinations FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Grant necessary permissions to roles
GRANT SELECT ON examinations TO anon;
GRANT SELECT ON examinations TO authenticated;
GRANT ALL ON examinations TO service_role;

-- Verify policies were created
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename = 'examinations'
ORDER BY cmd, policyname;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Examinations RLS policies fixed!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Policies created:';
  RAISE NOTICE '  1. Public can view published examinations (SELECT)';
  RAISE NOTICE '  2. Admin can select all examinations (SELECT)';
  RAISE NOTICE '  3. Admin can insert examinations (INSERT)';
  RAISE NOTICE '  4. Admin can update examinations (UPDATE)';
  RAISE NOTICE '  5. Admin can delete examinations (DELETE)';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Admins can now create, edit, and delete examinations!';
END $$;
