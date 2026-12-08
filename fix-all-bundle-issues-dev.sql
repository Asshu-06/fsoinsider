-- ============================================================================
-- ALL-IN-ONE FIX: Bundle System Development Mode
-- ============================================================================
-- This script fixes ALL permission issues for bundle system in development
-- Run this ONCE in Supabase SQL Editor to fix everything
-- ============================================================================

-- ============================================================================
-- 1. GRANT TABLE PERMISSIONS
-- ============================================================================
GRANT ALL ON public.exam_bundles TO authenticated;
GRANT ALL ON public.exam_bundles TO anon;
GRANT ALL ON public.bundle_exams TO authenticated;
GRANT ALL ON public.bundle_exams TO anon;
GRANT ALL ON public.bundle_purchases TO authenticated;
GRANT ALL ON public.bundle_purchases TO anon;
GRANT ALL ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO anon;
GRANT ALL ON public.bulk_upload_jobs TO authenticated;
GRANT ALL ON public.bulk_upload_jobs TO anon;
GRANT ALL ON public.bulk_upload_files TO authenticated;
GRANT ALL ON public.bulk_upload_files TO anon;

-- ============================================================================
-- 2. GRANT SEQUENCE USAGE
-- ============================================================================
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;

-- ============================================================================
-- 3. DISABLE RLS ON BUNDLE TABLES
-- ============================================================================
ALTER TABLE exam_bundles DISABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_upload_jobs DISABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_upload_files DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4. FIX STORAGE POLICIES
-- ============================================================================
-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Public can view bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone authenticated can upload bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone authenticated can update bundle thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone authenticated can delete bundle thumbnails" ON storage.objects;

-- Create permissive policies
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
-- 5. VERIFICATION
-- ============================================================================
DO $$
DECLARE
  bundle_count INTEGER;
BEGIN
  -- Count existing bundles
  SELECT COUNT(*) INTO bundle_count FROM exam_bundles;
  
  RAISE NOTICE '';
  RAISE NOTICE '✅ ================================================';
  RAISE NOTICE '✅ BUNDLE SYSTEM - DEVELOPMENT MODE ACTIVATED';
  RAISE NOTICE '✅ ================================================';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Table Permissions: GRANTED';
  RAISE NOTICE '✅ Row Level Security: DISABLED';
  RAISE NOTICE '✅ Storage Policies: PERMISSIVE';
  RAISE NOTICE '✅ Sequence Usage: GRANTED';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Current bundles in database: %', bundle_count;
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  WARNING: DEVELOPMENT MODE ONLY';
  RAISE NOTICE '⚠️  For production, run setup-examination-bundles.sql';
  RAISE NOTICE '⚠️  to re-enable proper RLS policies';
  RAISE NOTICE '';
  RAISE NOTICE '✅ You can now:';
  RAISE NOTICE '   - Create bundles';
  RAISE NOTICE '   - Upload thumbnails';
  RAISE NOTICE '   - Manage bundle exams';
  RAISE NOTICE '   - Purchase bundles';
  RAISE NOTICE '';
END $$;
