-- =============================================
-- GRANT BUNDLE TABLE PERMISSIONS
-- =============================================
-- This grants all necessary permissions for bundle functionality

-- Grant permissions on exam_bundles table
GRANT ALL ON public.exam_bundles TO authenticated;
GRANT ALL ON public.exam_bundles TO anon;
GRANT ALL ON public.exam_bundles TO service_role;

-- Grant permissions on bundle_exams table
GRANT ALL ON public.bundle_exams TO authenticated;
GRANT ALL ON public.bundle_exams TO anon;
GRANT ALL ON public.bundle_exams TO service_role;

-- Grant permissions on bundle_ebooks table
GRANT ALL ON public.bundle_ebooks TO authenticated;
GRANT ALL ON public.bundle_ebooks TO anon;
GRANT ALL ON public.bundle_ebooks TO service_role;

-- Grant permissions on bundle_purchases table
GRANT ALL ON public.bundle_purchases TO authenticated;
GRANT ALL ON public.bundle_purchases TO anon;
GRANT ALL ON public.bundle_purchases TO service_role;

-- Verify permissions
SELECT 
    grantee, 
    table_name, 
    privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name IN ('exam_bundles', 'bundle_exams', 'bundle_ebooks', 'bundle_purchases')
AND grantee IN ('authenticated', 'anon', 'service_role')
ORDER BY table_name, grantee;
