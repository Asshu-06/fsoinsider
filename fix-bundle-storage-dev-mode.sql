-- ============================================================================
-- FIX: Bundle Storage RLS for Development Mode
-- ============================================================================
-- This fixes the "new row violates row-level security policy" error
-- when uploading bundle thumbnails in development mode
-- ============================================================================

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Admins can upload bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete bundle thumbnails" ON storage.objects;

-- Create permissive policies for development
-- These allow authenticated users to upload (remove in production if needed)

CREATE POLICY "Anyone authenticated can upload bundle thumbnails"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'exam-bundles' AND
  auth.role() = 'authenticated'
);

CREATE POLICY "Anyone authenticated can update bundle thumbnails"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'exam-bundles' AND
  auth.role() = 'authenticated'
);

CREATE POLICY "Anyone authenticated can delete bundle thumbnails"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'exam-bundles' AND
  auth.role() = 'authenticated'
);

-- Keep the public read policy
DROP POLICY IF EXISTS "Public can view bundle thumbnails" ON storage.objects;

CREATE POLICY "Public can view bundle thumbnails"
ON storage.objects FOR SELECT
USING (bucket_id = 'exam-bundles');

-- ============================================================================
-- VERIFICATION
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '✅ Bundle storage policies updated for development mode';
  RAISE NOTICE '✅ Authenticated users can now upload thumbnails';
  RAISE NOTICE '⚠️  For production, consider restricting to admin role only';
END $$;
