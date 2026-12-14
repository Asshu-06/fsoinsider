-- =====================================================
-- FIX ADMIN RLS POLICIES FOR ALL TABLES
-- Run this in Supabase SQL Editor
-- =====================================================

-- 1. FIX EXAM_CATEGORIES RLS POLICIES
-- =====================================================
DROP POLICY IF EXISTS "Admin can insert exam_categories" ON exam_categories;
DROP POLICY IF EXISTS "Admin full access to exam_categories" ON exam_categories;

CREATE POLICY "Admin can insert exam_categories"
ON exam_categories
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can update exam_categories"
ON exam_categories
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can delete exam_categories"
ON exam_categories
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- 2. FIX EXAM_SUBCATEGORIES RLS POLICIES
-- =====================================================
DROP POLICY IF EXISTS "Admin can insert exam_subcategories" ON exam_subcategories;
DROP POLICY IF EXISTS "Admin full access to exam_subcategories" ON exam_subcategories;

CREATE POLICY "Admin can insert exam_subcategories"
ON exam_subcategories
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can update exam_subcategories"
ON exam_subcategories
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can delete exam_subcategories"
ON exam_subcategories
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- 3. FIX EXAMINATIONS RLS POLICIES
-- =====================================================
DROP POLICY IF EXISTS "Admin can insert examinations" ON examinations;
DROP POLICY IF EXISTS "Admin full access to examinations" ON examinations;

CREATE POLICY "Admin can insert examinations"
ON examinations
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can update examinations"
ON examinations
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can delete examinations"
ON examinations
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- 4. FIX EXAM_BUNDLES RLS POLICIES
-- =====================================================
DROP POLICY IF EXISTS "Admin can insert exam_bundles" ON exam_bundles;
DROP POLICY IF EXISTS "Admin full access to exam_bundles" ON exam_bundles;

CREATE POLICY "Admin can insert exam_bundles"
ON exam_bundles
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can update exam_bundles"
ON exam_bundles
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admin can delete exam_bundles"
ON exam_bundles
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- 5. VERIFY YOUR ADMIN USER HAS CORRECT ROLE
-- =====================================================
-- Check if your user has admin role
SELECT id, email, role FROM profiles WHERE id = auth.uid();

-- If role is NULL or not 'admin', update it:
-- UPDATE profiles SET role = 'admin' WHERE id = auth.uid();

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check all policies for exam_categories
SELECT schemaname, tablename, policyname, cmd, roles, qual 
FROM pg_policies 
WHERE tablename = 'exam_categories';

-- Check all policies for exam_subcategories
SELECT schemaname, tablename, policyname, cmd, roles, qual 
FROM pg_policies 
WHERE tablename = 'exam_subcategories';

-- Check all policies for examinations
SELECT schemaname, tablename, policyname, cmd, roles, qual 
FROM pg_policies 
WHERE tablename = 'examinations';

-- Check all policies for exam_bundles
SELECT schemaname, tablename, policyname, cmd, roles, qual 
FROM pg_policies 
WHERE tablename = 'exam_bundles';
