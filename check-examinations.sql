-- Check if examinations exist and are accessible
-- Run this in Supabase SQL Editor

-- 1. Count total examinations
SELECT COUNT(*) as total_examinations FROM examinations;

-- 2. Show all examinations (basic info)
SELECT 
  id,
  title,
  published,
  archived,
  created_at,
  category_id
FROM examinations
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check RLS policies on examinations table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'examinations';

-- 4. Check if service_role can access (this should work)
SET ROLE service_role;
SELECT COUNT(*) as count_as_service_role FROM examinations;
RESET ROLE;

-- 5. Check categories
SELECT id, name FROM exam_categories ORDER BY name;
