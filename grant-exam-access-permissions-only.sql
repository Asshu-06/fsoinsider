-- Simple permission grant for user_exam_access table
-- Run this in Supabase SQL Editor

-- Grant SELECT permissions to authenticated users
GRANT SELECT ON public.user_exam_access TO authenticated;
GRANT SELECT ON public.user_exam_access TO anon;
GRANT ALL ON public.user_exam_access TO service_role;

-- Verify permissions
SELECT 
    grantee, 
    table_name, 
    privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name = 'user_exam_access'
AND grantee IN ('authenticated', 'anon', 'service_role')
ORDER BY grantee;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Permissions granted successfully';
  RAISE NOTICE 'Table: user_exam_access';
  RAISE NOTICE 'Granted to: authenticated, anon, service_role';
END $$;
