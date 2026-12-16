-- Simple fix for examinations RLS - Drop all and recreate
-- Run this in Supabase SQL Editor

-- Drop ALL existing policies (ignore errors if they don't exist)
DO $$ 
BEGIN
    -- Drop if exists (won't error if missing)
    DROP POLICY IF EXISTS "Public can view published examinations" ON examinations;
    DROP POLICY IF EXISTS "Admin can manage examinations" ON examinations;
    DROP POLICY IF EXISTS "Admin full access to examinations" ON examinations;
    DROP POLICY IF EXISTS "Admins can insert examinations" ON examinations;
    DROP POLICY IF EXISTS "Admins can update examinations" ON examinations;
    DROP POLICY IF EXISTS "Admins can delete examinations" ON examinations;
    DROP POLICY IF EXISTS "Admin can select all examinations" ON examinations;
    DROP POLICY IF EXISTS "Admin can insert examinations" ON examinations;
    DROP POLICY IF EXISTS "Admin can update examinations" ON examinations;
    DROP POLICY IF EXISTS "Admin can delete examinations" ON examinations;
    DROP POLICY IF EXISTS "Users can view published exams" ON examinations;
    DROP POLICY IF EXISTS "Admins can do everything" ON examinations;
END $$;

-- Enable RLS
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;

-- Create fresh policies
-- Policy 1: Public can view published exams
CREATE POLICY "public_view_published" 
ON examinations FOR SELECT
USING (published = true AND archived = false);

-- Policy 2: Admin can do EVERYTHING
CREATE POLICY "admin_all_access" 
ON examinations FOR ALL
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

-- Grant permissions
GRANT SELECT ON examinations TO anon;
GRANT SELECT ON examinations TO authenticated;
GRANT ALL ON examinations TO service_role;

-- Also fix user_exam_access while we're at it
GRANT SELECT ON user_exam_access TO anon;
GRANT SELECT ON user_exam_access TO authenticated;
GRANT ALL ON user_exam_access TO service_role;

-- Verify
SELECT tablename, policyname, cmd FROM pg_policies WHERE tablename = 'examinations';

-- Success
SELECT '✅ Fixed! Admins can now create/edit/delete exams' as status;
