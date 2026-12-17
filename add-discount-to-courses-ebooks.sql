-- Add Original Price for Discount Calculations
-- This enables showing discount badges on courses and ebooks

-- =====================================================
-- 1. ADD ORIGINAL_PRICE TO COURSES TABLE
-- =====================================================

ALTER TABLE courses
ADD COLUMN IF NOT EXISTS original_price DECIMAL(10,2);

-- Add comment
COMMENT ON COLUMN courses.original_price IS 'Original price before discount (MRP). If NULL or less than price, no discount shown';

-- =====================================================
-- 2. VERIFY EBOOKS ALREADY HAS DISCOUNT FIELDS
-- =====================================================

-- Ebooks table already has:
-- - original_price (MRP)
-- - sale_price (or use 'price' field)

-- Add comments if needed
COMMENT ON COLUMN ebooks.original_price IS 'Original price before discount (MRP). If NULL or less than price, no discount shown';

-- =====================================================
-- 3. SAMPLE DATA FOR TESTING
-- =====================================================

-- Example: Set original prices for existing courses (optional)
-- UPDATE courses SET original_price = price * 1.5 WHERE original_price IS NULL;

-- =====================================================
-- USAGE INSTRUCTIONS
-- =====================================================

/*
Admin Panel:
1. When creating/editing courses, set both:
   - Price: Selling price (e.g., ₹499)
   - Original Price: MRP (e.g., ₹999)

2. Discount calculation:
   - Discount % = ((Original Price - Price) / Original Price) * 100
   - If original_price <= price or NULL, no discount shown

3. Badge display:
   - Shows "X% OFF" badge on course/ebook cards
   - Red circular badge in top-right corner
   - Only shows when discount > 0

Frontend:
- Automatically calculates and displays discount
- Shows strikethrough original price
- Prominent discount badge
*/
