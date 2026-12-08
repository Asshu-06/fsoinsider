-- ============================================================================
-- QUICK FIX: Disable RLS on Bundle Storage for Development
-- ============================================================================
-- ⚠️ WARNING: This disables security checks - USE ONLY FOR DEVELOPMENT
-- ⚠️ RE-ENABLE RLS in production for security
-- ============================================================================

-- Drop all existing policies on exam-bundles bucket
DROP POLICY IF EXISTS "Public can view bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone authenticated can upload bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone authenticated can update bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone authenticated can delete bundle thumbnails" ON storage.objects;

-- Create wide-open policies for development (NO authentication required)
CREATE POLICY "Dev: Anyone can view bundle thumbnails"
ON storage.objects FOR SELECT
USING (bucket_id = 'exam-bundles');

CREATE POLICY "Dev: Anyone can upload bundle thumbnails"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'exam-bundles');

CREATE POLICY "Dev: Anyone can update bundle thumbnails"
ON storage.objects FOR UPDATE
USING (bucket_id = 'exam-bundles');

CREATE POLICY "Dev: Anyone can delete bundle thumbnails"
ON storage.objects FOR DELETE
USING (bucket_id = 'exam-bundles');

-- ============================================================================
-- VERIFICATION & WARNINGS
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '⚠️  ========================================';
  RAISE NOTICE '⚠️  DEVELOPMENT MODE STORAGE POLICIES ACTIVE';
  RAISE NOTICE '⚠️  ========================================';
  RAISE NOTICE '✅ Anyone can upload to exam-bundles bucket';
  RAISE NOTICE '⚠️  DISABLE THIS IN PRODUCTION!';
  RAISE NOTICE '⚠️  Run setup-exam-bundles-storage.sql for production';
END $$;
