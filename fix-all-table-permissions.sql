-- Comprehensive fix for all table permissions

-- 1. FIX USERS TABLE
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view users" ON users;
DROP POLICY IF EXISTS "Users can view their own data" ON users;
DROP POLICY IF EXISTS "Admins can manage users" ON users;

CREATE POLICY "Public can view basic user info"
ON users FOR SELECT
TO public
USING (true);

CREATE POLICY "Users can update their own data"
ON users FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can manage all users"
ON users FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- 2. FIX COURSE_EBOOKS TABLE
ALTER TABLE course_ebooks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view course ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can insert course ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can update course ebooks" ON course_ebooks;
DROP POLICY IF EXISTS "Admins can delete course ebooks" ON course_ebooks;

CREATE POLICY "Public can view course ebooks"
ON course_ebooks FOR SELECT
TO public
USING (true);

CREATE POLICY "Admins can insert course ebooks"
ON course_ebooks FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

CREATE POLICY "Admins can update course ebooks"
ON course_ebooks FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

CREATE POLICY "Admins can delete course ebooks"
ON course_ebooks FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- 3. FIX COURSES TABLE
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view courses" ON courses;
DROP POLICY IF EXISTS "Admins can manage courses" ON courses;

CREATE POLICY "Public can view courses"
ON courses FOR SELECT
TO public
USING (true);

CREATE POLICY "Admins can manage courses"
ON courses FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- 4. FIX EBOOKS TABLE
ALTER TABLE ebooks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view ebooks" ON ebooks;
DROP POLICY IF EXISTS "Admins can manage ebooks" ON ebooks;

CREATE POLICY "Public can view ebooks"
ON ebooks FOR SELECT
TO public
USING (true);

CREATE POLICY "Admins can manage ebooks"
ON ebooks FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- Grant necessary permissions to authenticated and anon roles
GRANT SELECT ON users TO anon, authenticated;
GRANT SELECT ON courses TO anon, authenticated;
GRANT SELECT ON ebooks TO anon, authenticated;
GRANT SELECT ON course_ebooks TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON users TO authenticated;
GRANT INSERT, UPDATE, DELETE ON courses TO authenticated;
GRANT INSERT, UPDATE, DELETE ON ebooks TO authenticated;
GRANT INSERT, UPDATE, DELETE ON course_ebooks TO authenticated;
