-- Fix Admin Purchases Access
-- This script ensures admin users can see all purchases with related data

-- 1. Grant admin SELECT access to purchases table
GRANT SELECT ON purchases TO authenticated;

-- 2. Grant admin SELECT access to profiles table (for user information)
GRANT SELECT ON profiles TO authenticated;

-- 3. Update RLS policies for purchases table to allow admin access
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admin full access to purchases" ON purchases;
DROP POLICY IF EXISTS "Users can view own purchases" ON purchases;

-- Create new policies
-- Policy 1: Users can view their own purchases
CREATE POLICY "Users can view own purchases" ON purchases
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy 2: Admins can view all purchases
CREATE POLICY "Admin full access to purchases" ON purchases
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- 4. Update RLS policies for profiles table to allow viewing user details
DROP POLICY IF EXISTS "Admin can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;

-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admin can view all profiles" ON profiles
  FOR ALL
  USING (
    role = 'admin'
  );

-- 5. Ensure the purchases table has the necessary columns
-- Check if purchase_type column exists, add if not
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'purchases' AND column_name = 'purchase_type'
  ) THEN
    ALTER TABLE purchases ADD COLUMN purchase_type VARCHAR(50) DEFAULT 'ebook';
  END IF;
END $$;

-- 6. Update existing purchases to set purchase_type based on existing data
UPDATE purchases
SET purchase_type = CASE
  WHEN ebook_id IS NOT NULL THEN 'ebook'
  WHEN course_id IS NOT NULL THEN 'course'
  ELSE 'ebook'
END
WHERE purchase_type IS NULL;

-- 7. Grant permissions for related tables
GRANT SELECT ON ebooks TO authenticated;
GRANT SELECT ON courses TO authenticated;

-- Note: If examination_bundles table exists, run this separately:
-- GRANT SELECT ON examination_bundles TO authenticated;

COMMENT ON TABLE purchases IS 'Stores all purchases made by users for ebooks and courses';
COMMENT ON COLUMN purchases.purchase_type IS 'Type of purchase: ebook or course';
