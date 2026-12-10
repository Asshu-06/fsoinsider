-- =============================================
-- COUPON/DISCOUNT CODE SYSTEM
-- =============================================
-- This script sets up a comprehensive coupon system
-- allowing admins to create discount codes with:
-- - Amount or Percentage discounts
-- - Usage limits (number of users or unlimited)
-- - Validity dates
-- - Applicability (specific items or all)
-- =============================================

-- Drop existing tables if they exist
DROP TABLE IF EXISTS coupon_usage CASCADE;
DROP TABLE IF EXISTS coupons CASCADE;

-- =============================================
-- TABLE: coupons
-- =============================================
CREATE TABLE coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Basic Information
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    
    -- Discount Configuration
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'amount')),
    discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),
    
    -- Usage Limits
    usage_limit_type VARCHAR(20) NOT NULL CHECK (usage_limit_type IN ('unlimited', 'limited')),
    max_uses INTEGER, -- NULL means unlimited, otherwise specific number
    current_uses INTEGER DEFAULT 0,
    
    -- Validity Period
    valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    valid_until TIMESTAMPTZ NOT NULL,
    
    -- Applicability (what items can use this coupon)
    applicable_to VARCHAR(20) NOT NULL CHECK (applicable_to IN ('all', 'ebooks', 'examinations', 'bundles', 'courses', 'videos')),
    
    -- Minimum Purchase Amount (optional)
    min_purchase_amount DECIMAL(10, 2) DEFAULT 0,
    max_discount_amount DECIMAL(10, 2), -- Cap for percentage discounts (optional)
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Metadata
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: coupon_usage
-- =============================================
-- Tracks who used which coupon and when
CREATE TABLE coupon_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    coupon_id UUID NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Purchase Details
    item_type VARCHAR(50), -- 'ebook', 'examination', 'bundle', 'course', 'video'
    item_id UUID,
    
    -- Discount Applied
    original_amount DECIMAL(10, 2) NOT NULL,
    discount_amount DECIMAL(10, 2) NOT NULL,
    final_amount DECIMAL(10, 2) NOT NULL,
    
    -- Timestamp
    used_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure one user can't use the same coupon multiple times
    UNIQUE(coupon_id, user_id)
);

-- =============================================
-- INDEXES
-- =============================================
CREATE INDEX idx_coupons_code ON coupons(code);
CREATE INDEX idx_coupons_active ON coupons(is_active);
CREATE INDEX idx_coupons_valid_period ON coupons(valid_from, valid_until);
CREATE INDEX idx_coupons_applicable_to ON coupons(applicable_to);
CREATE INDEX idx_coupon_usage_coupon ON coupon_usage(coupon_id);
CREATE INDEX idx_coupon_usage_user ON coupon_usage(user_id);
CREATE INDEX idx_coupon_usage_item ON coupon_usage(item_type, item_id);

-- =============================================
-- FUNCTION: validate_and_apply_coupon
-- =============================================
-- Validates a coupon code and returns discount details
CREATE OR REPLACE FUNCTION validate_and_apply_coupon(
    p_code VARCHAR,
    p_user_id UUID,
    p_item_type VARCHAR,
    p_item_id UUID,
    p_amount DECIMAL
)
RETURNS JSON AS $$
DECLARE
    v_coupon RECORD;
    v_discount_amount DECIMAL;
    v_final_amount DECIMAL;
    v_already_used BOOLEAN;
BEGIN
    -- Find the coupon
    SELECT * INTO v_coupon
    FROM coupons
    WHERE UPPER(code) = UPPER(p_code)
    AND is_active = true;
    
    -- Check if coupon exists
    IF NOT FOUND THEN
        RETURN json_build_object(
            'valid', false,
            'error', 'Invalid coupon code'
        );
    END IF;
    
    -- Check validity period
    IF NOW() < v_coupon.valid_from THEN
        RETURN json_build_object(
            'valid', false,
            'error', 'Coupon is not yet active'
        );
    END IF;
    
    IF NOW() > v_coupon.valid_until THEN
        RETURN json_build_object(
            'valid', false,
            'error', 'Coupon has expired'
        );
    END IF;
    
    -- Check applicability
    IF v_coupon.applicable_to != 'all' AND v_coupon.applicable_to != p_item_type THEN
        RETURN json_build_object(
            'valid', false,
            'error', 'Coupon is not applicable to this item type'
        );
    END IF;
    
    -- Check minimum purchase amount
    IF p_amount < v_coupon.min_purchase_amount THEN
        RETURN json_build_object(
            'valid', false,
            'error', format('Minimum purchase amount is ₹%s', v_coupon.min_purchase_amount)
        );
    END IF;
    
    -- Check if user already used this coupon
    SELECT EXISTS(
        SELECT 1 FROM coupon_usage
        WHERE coupon_id = v_coupon.id
        AND user_id = p_user_id
    ) INTO v_already_used;
    
    IF v_already_used THEN
        RETURN json_build_object(
            'valid', false,
            'error', 'You have already used this coupon'
        );
    END IF;
    
    -- Check usage limit
    IF v_coupon.usage_limit_type = 'limited' THEN
        IF v_coupon.current_uses >= v_coupon.max_uses THEN
            RETURN json_build_object(
                'valid', false,
                'error', 'Coupon usage limit reached'
            );
        END IF;
    END IF;
    
    -- Calculate discount
    IF v_coupon.discount_type = 'percentage' THEN
        v_discount_amount := (p_amount * v_coupon.discount_value / 100);
        
        -- Apply max discount cap if specified
        IF v_coupon.max_discount_amount IS NOT NULL AND v_discount_amount > v_coupon.max_discount_amount THEN
            v_discount_amount := v_coupon.max_discount_amount;
        END IF;
    ELSE
        v_discount_amount := v_coupon.discount_value;
    END IF;
    
    -- Ensure discount doesn't exceed purchase amount
    IF v_discount_amount > p_amount THEN
        v_discount_amount := p_amount;
    END IF;
    
    v_final_amount := p_amount - v_discount_amount;
    
    -- Return valid coupon details
    RETURN json_build_object(
        'valid', true,
        'coupon_id', v_coupon.id,
        'discount_type', v_coupon.discount_type,
        'discount_value', v_coupon.discount_value,
        'discount_amount', v_discount_amount,
        'final_amount', v_final_amount,
        'original_amount', p_amount
    );
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- FUNCTION: apply_coupon_usage
-- =============================================
-- Records that a user has used a coupon
CREATE OR REPLACE FUNCTION apply_coupon_usage(
    p_coupon_id UUID,
    p_user_id UUID,
    p_item_type VARCHAR,
    p_item_id UUID,
    p_original_amount DECIMAL,
    p_discount_amount DECIMAL,
    p_final_amount DECIMAL
)
RETURNS BOOLEAN AS $$
BEGIN
    -- Insert usage record
    INSERT INTO coupon_usage (
        coupon_id,
        user_id,
        item_type,
        item_id,
        original_amount,
        discount_amount,
        final_amount
    ) VALUES (
        p_coupon_id,
        p_user_id,
        p_item_type,
        p_item_id,
        p_original_amount,
        p_discount_amount,
        p_final_amount
    );
    
    -- Increment usage count
    UPDATE coupons
    SET current_uses = current_uses + 1,
        updated_at = NOW()
    WHERE id = p_coupon_id;
    
    RETURN true;
EXCEPTION
    WHEN unique_violation THEN
        -- User already used this coupon
        RETURN false;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- FUNCTION: get_coupon_stats
-- =============================================
-- Get statistics for a coupon
CREATE OR REPLACE FUNCTION get_coupon_stats(p_coupon_id UUID)
RETURNS JSON AS $$
DECLARE
    v_stats JSON;
BEGIN
    SELECT json_build_object(
        'total_uses', COUNT(*),
        'total_discount_given', SUM(discount_amount),
        'total_revenue', SUM(final_amount),
        'unique_users', COUNT(DISTINCT user_id)
    ) INTO v_stats
    FROM coupon_usage
    WHERE coupon_id = p_coupon_id;
    
    RETURN v_stats;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- RLS POLICIES
-- =============================================

-- Enable RLS
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_usage ENABLE ROW LEVEL SECURITY;

-- Coupons: Admins can do everything
-- Note: Adjust this policy based on your admin authentication method
CREATE POLICY "Admins can manage coupons"
ON coupons
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Coupons: Users can view active coupons
CREATE POLICY "Users can view active coupons"
ON coupons
FOR SELECT
TO authenticated
USING (is_active = true AND NOW() BETWEEN valid_from AND valid_until);

-- Coupon Usage: Users can view their own usage
CREATE POLICY "Users can view own usage"
ON coupon_usage
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Coupon Usage: Admins can view all usage
-- Note: This allows all authenticated users to view all usage for now
-- TODO: Restrict this to actual admin users once you have admin identification
CREATE POLICY "Admins can view all usage"
ON coupon_usage
FOR SELECT
TO authenticated
USING (true);

-- Coupon Usage: System can insert (via function)
CREATE POLICY "System can insert usage"
ON coupon_usage
FOR INSERT
TO authenticated
WITH CHECK (true);

-- =============================================
-- SAMPLE DATA (Optional - Remove in production)
-- =============================================

-- Example: 10% off on all items, unlimited usage
INSERT INTO coupons (code, description, discount_type, discount_value, usage_limit_type, valid_from, valid_until, applicable_to, is_active)
VALUES ('WELCOME10', 'Welcome discount - 10% off on all items', 'percentage', 10, 'unlimited', NOW(), NOW() + INTERVAL '30 days', 'all', true);

-- Example: ₹100 off on ebooks, limited to 50 users
INSERT INTO coupons (code, description, discount_type, discount_value, usage_limit_type, max_uses, valid_from, valid_until, applicable_to, min_purchase_amount, is_active)
VALUES ('EBOOK100', '₹100 off on ebooks (min purchase ₹500)', 'amount', 100, 'limited', 50, NOW(), NOW() + INTERVAL '7 days', 'ebooks', 500, true);

-- Example: 25% off on bundles with max ₹500 discount
INSERT INTO coupons (code, description, discount_type, discount_value, usage_limit_type, valid_from, valid_until, applicable_to, max_discount_amount, is_active)
VALUES ('BUNDLE25', '25% off on bundles (max discount ₹500)', 'percentage', 25, 'unlimited', NOW(), NOW() + INTERVAL '15 days', 'bundles', 500, true);

COMMENT ON TABLE coupons IS 'Stores discount/coupon codes with validation rules';
COMMENT ON TABLE coupon_usage IS 'Tracks usage of coupons by users';
COMMENT ON FUNCTION validate_and_apply_coupon IS 'Validates a coupon and calculates discount';
COMMENT ON FUNCTION apply_coupon_usage IS 'Records coupon usage and increments counter';
COMMENT ON FUNCTION get_coupon_stats IS 'Returns statistics for a coupon';
