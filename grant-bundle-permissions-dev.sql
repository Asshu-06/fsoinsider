-- ============================================================================
-- GRANT ALL BUNDLE PERMISSIONS FOR DEVELOPMENT MODE
-- ============================================================================
-- This grants full permissions to authenticated users for all bundle tables
-- ⚠️ Use only in development - production should use RLS policies
-- ============================================================================

-- Grant all permissions on exam_bundles table
GRANT ALL ON public.exam_bundles TO authenticated;
GRANT ALL ON public.exam_bundles TO anon;

-- Grant all permissions on bundle_exams table
GRANT ALL ON public.bundle_exams TO authenticated;
GRANT ALL ON public.bundle_exams TO anon;

-- Grant all permissions on bundle_purchases table
GRANT ALL ON public.bundle_purchases TO authenticated;
GRANT ALL ON public.bundle_purchases TO anon;

-- Grant all permissions on payment_transactions table
GRANT ALL ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO anon;

-- Grant all permissions on bulk_upload_jobs table
GRANT ALL ON public.bulk_upload_jobs TO authenticated;
GRANT ALL ON public.bulk_upload_jobs TO anon;

-- Grant all permissions on bulk_upload_files table
GRANT ALL ON public.bulk_upload_files TO authenticated;
GRANT ALL ON public.bulk_upload_files TO anon;

-- Grant usage on sequences (for auto-increment IDs if any)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Disable RLS on bundle tables for development
ALTER TABLE exam_bundles DISABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_upload_jobs DISABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_upload_files DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- VERIFICATION
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '✅ ========================================';
  RAISE NOTICE '✅ BUNDLE PERMISSIONS GRANTED';
  RAISE NOTICE '✅ ========================================';
  RAISE NOTICE '✅ All bundle tables: Full access granted';
  RAISE NOTICE '✅ RLS disabled on all bundle tables';
  RAISE NOTICE '⚠️  DEVELOPMENT MODE ONLY';
  RAISE NOTICE '⚠️  Re-enable RLS for production!';
END $$;
