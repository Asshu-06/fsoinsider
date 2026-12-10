-- =============================================
-- FIX COUPON RLS FOR DEVELOPMENT
-- =============================================
-- This disables RLS completely for development
-- Run this in Supabase SQL Editor

-- Disable RLS completely for development
ALTER TABLE coupons DISABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_usage DISABLE ROW LEVEL SECURITY;

-- Verify the sample data exists
SELECT COUNT(*) as coupon_count FROM coupons;

-- If no data, insert sample coupons
INSERT INTO coupons (code, description, discount_type, discount_value, usage_limit_type, max_uses, valid_from, valid_until, applicable_to, min_purchase_amount, max_discount_amount, is_active)
VALUES 
('WELCOME10', 'Welcome discount - 10% off on all items', 'percentage', 10, 'unlimited', NULL, NOW(), NOW() + INTERVAL '30 days', 'all', 0, NULL, true),
('EBOOK100', '₹100 off on ebooks (min purchase ₹500)', 'amount', 100, 'limited', 50, NOW(), NOW() + INTERVAL '7 days', 'ebooks', 500, NULL, true),
('BUNDLE25', '25% off on bundles (max discount ₹500)', 'percentage', 25, 'unlimited', NULL, NOW(), NOW() + INTERVAL '15 days', 'bundles', 0, 500, true)
ON CONFLICT (code) DO NOTHING;

-- Show all coupons
SELECT * FROM coupons;
