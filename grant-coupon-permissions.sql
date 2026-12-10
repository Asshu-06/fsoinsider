-- =============================================
-- GRANT COUPON TABLE PERMISSIONS
-- =============================================
-- This grants all necessary permissions to authenticated users

-- Grant full permissions on coupons table
GRANT ALL ON public.coupons TO authenticated;
GRANT ALL ON public.coupons TO anon;
GRANT ALL ON public.coupons TO service_role;

-- Grant full permissions on coupon_usage table
GRANT ALL ON public.coupon_usage TO authenticated;
GRANT ALL ON public.coupon_usage TO anon;
GRANT ALL ON public.coupon_usage TO service_role;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.validate_and_apply_coupon TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_and_apply_coupon TO anon;
GRANT EXECUTE ON FUNCTION public.apply_coupon_usage TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_coupon_usage TO anon;
GRANT EXECUTE ON FUNCTION public.get_coupon_stats TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_coupon_stats TO anon;

-- Verify permissions
SELECT 
    grantee, 
    table_name, 
    privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name IN ('coupons', 'coupon_usage')
ORDER BY table_name, grantee;
