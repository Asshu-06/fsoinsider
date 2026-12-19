-- Fix permissions for course_ebooks table

-- Enable RLS if not already enabled
ALTER TABLE course_ebooks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Anyone can view course_ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can manage course_ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Public can view course ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can insert course ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can update course ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can delete course ebooks" ON course_ebooks;

-- Create new policies

-- Allow everyone to SELECT (view) course_ebooks
CREATE POLICY "Public can view course ebooks"
ON course_ebooks
FOR SELECT
TO public
USING (true);

-- Allow authenticated admin users to INSERT
CREATE POLICY "Admins can insert course ebooks"
ON course_ebooks
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- Allow authenticated admin users to UPDATE
CREATE POLICY "Admins can update course ebooks"
ON course_ebooks
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- Allow authenticated admin users to DELETE
CREATE POLICY "Admins can delete course ebooks"
ON course_ebooks
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);
