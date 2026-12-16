-- Fix permissions for user_exam_access table
-- Run this in Supabase SQL Editor

-- Grant SELECT permissions to authenticated users
GRANT SELECT ON public.user_exam_access TO authenticated;
GRANT SELECT ON public.user_exam_access TO anon;
GRANT ALL ON public.user_exam_access TO service_role;

-- Enable RLS if not already enabled
ALTER TABLE user_exam_access ENABLE ROW LEVEL SECURITY;

-- Create RLS policy to allow users to see their own access records
CREATE POLICY "Users can view their own exam access" 
ON user_exam_access FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Admin can view all
CREATE POLICY "Admin can view all exam access" 
ON user_exam_access FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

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
  RAISE NOTICE '✅ Permissions granted on user_exam_access table';
  RAISE NOTICE 'Users can now access their exam access records';
END $$;
