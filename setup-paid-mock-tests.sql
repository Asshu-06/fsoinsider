-- Paid Mock Tests System with Access Duration
-- This adds payment and access duration features to the examination system

-- Step 1: Add access duration fields to examinations table
ALTER TABLE examinations 
ADD COLUMN IF NOT EXISTS access_duration_days INTEGER DEFAULT NULL,
ADD COLUMN IF NOT EXISTS requires_payment BOOLEAN DEFAULT false;

COMMENT ON COLUMN examinations.access_duration_days IS 'Number of days user has access after purchase (NULL = lifetime access)';
COMMENT ON COLUMN examinations.requires_payment IS 'Whether this exam requires payment (locked by default)';

-- Step 2: Create user exam access table to track purchases and access
CREATE TABLE IF NOT EXISTS user_exam_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
  access_granted_at TIMESTAMPTZ DEFAULT NOW(),
  access_expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, examination_id)
);

CREATE INDEX idx_user_exam_access_user ON user_exam_access(user_id);
CREATE INDEX idx_user_exam_access_exam ON user_exam_access(examination_id);
CREATE INDEX idx_user_exam_access_active ON user_exam_access(is_active);
CREATE INDEX idx_user_exam_access_expires ON user_exam_access(access_expires_at);

COMMENT ON TABLE user_exam_access IS 'Tracks user access to paid mock tests with expiry dates';

-- Step 3: Enable RLS on user_exam_access
ALTER TABLE user_exam_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own exam access" ON user_exam_access 
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all exam access" ON user_exam_access 
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Only system can manage exam access" ON user_exam_access 
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Step 4: Add trigger to update updated_at
CREATE TRIGGER update_user_exam_access_updated_at 
  BEFORE UPDATE ON user_exam_access
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Step 5: Function to check if user has active access to exam
CREATE OR REPLACE FUNCTION check_user_exam_access(p_user_id UUID, p_examination_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_exam_requires_payment BOOLEAN;
  v_exam_is_free BOOLEAN;
  v_has_access BOOLEAN;
  v_access_expires_at TIMESTAMPTZ;
BEGIN
  -- Get exam payment requirements
  SELECT requires_payment, is_free
  INTO v_exam_requires_payment, v_exam_is_free
  FROM examinations
  WHERE id = p_examination_id;

  -- If exam is free, everyone has access
  IF v_exam_is_free = true OR v_exam_requires_payment = false THEN
    RETURN true;
  END IF;

  -- Check if user has active access
  SELECT 
    is_active,
    access_expires_at
  INTO v_has_access, v_access_expires_at
  FROM user_exam_access
  WHERE user_id = p_user_id 
    AND examination_id = p_examination_id
    AND is_active = true;

  -- If no access record found, no access
  IF v_has_access IS NULL THEN
    RETURN false;
  END IF;

  -- If access expires at is NULL, it's lifetime access
  IF v_access_expires_at IS NULL THEN
    RETURN true;
  END IF;

  -- Check if access has not expired
  IF v_access_expires_at > NOW() THEN
    RETURN true;
  ELSE
    -- Mark as inactive if expired
    UPDATE user_exam_access
    SET is_active = false
    WHERE user_id = p_user_id AND examination_id = p_examination_id;
    
    RETURN false;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 6: Function to grant exam access after purchase
CREATE OR REPLACE FUNCTION grant_exam_access(
  p_user_id UUID,
  p_examination_id UUID,
  p_purchase_id UUID DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_access_duration_days INTEGER;
  v_access_expires_at TIMESTAMPTZ;
BEGIN
  -- Get access duration from examination
  SELECT access_duration_days
  INTO v_access_duration_days
  FROM examinations
  WHERE id = p_examination_id;

  -- Calculate expiry date
  IF v_access_duration_days IS NOT NULL THEN
    v_access_expires_at = NOW() + (v_access_duration_days || ' days')::INTERVAL;
  ELSE
    v_access_expires_at = NULL; -- Lifetime access
  END IF;

  -- Insert or update access record
  INSERT INTO user_exam_access (
    user_id, 
    examination_id, 
    purchase_id,
    access_granted_at,
    access_expires_at,
    is_active
  ) VALUES (
    p_user_id,
    p_examination_id,
    p_purchase_id,
    NOW(),
    v_access_expires_at,
    true
  )
  ON CONFLICT (user_id, examination_id) 
  DO UPDATE SET
    purchase_id = EXCLUDED.purchase_id,
    access_granted_at = EXCLUDED.access_granted_at,
    access_expires_at = EXCLUDED.access_expires_at,
    is_active = true,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Function to get user's active exam accesses
CREATE OR REPLACE FUNCTION get_user_active_exam_accesses(p_user_id UUID)
RETURNS TABLE (
  examination_id UUID,
  examination_title TEXT,
  access_granted_at TIMESTAMPTZ,
  access_expires_at TIMESTAMPTZ,
  days_remaining INTEGER,
  is_expired BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    uea.examination_id,
    e.title::TEXT,
    uea.access_granted_at,
    uea.access_expires_at,
    CASE 
      WHEN uea.access_expires_at IS NULL THEN NULL
      WHEN uea.access_expires_at > NOW() THEN 
        EXTRACT(DAY FROM (uea.access_expires_at - NOW()))::INTEGER
      ELSE 0
    END as days_remaining,
    CASE 
      WHEN uea.access_expires_at IS NULL THEN false
      WHEN uea.access_expires_at > NOW() THEN false
      ELSE true
    END as is_expired
  FROM user_exam_access uea
  JOIN examinations e ON e.id = uea.examination_id
  WHERE uea.user_id = p_user_id
    AND uea.is_active = true
  ORDER BY uea.access_granted_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Update purchases table to support exam purchases (if column doesn't exist)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'purchases' AND column_name = 'examination_id'
  ) THEN
    ALTER TABLE purchases 
    ADD COLUMN examination_id UUID REFERENCES examinations(id) ON DELETE SET NULL;
    
    CREATE INDEX idx_purchases_examination ON purchases(examination_id);
  END IF;
END $$;

-- Step 9: Trigger to automatically grant access after exam purchase
CREATE OR REPLACE FUNCTION auto_grant_exam_access_on_purchase()
RETURNS TRIGGER AS $$
BEGIN
  -- Only process if it's an exam purchase and payment is completed
  IF NEW.examination_id IS NOT NULL AND NEW.payment_status = 'completed' THEN
    PERFORM grant_exam_access(NEW.user_id, NEW.examination_id, NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS trigger_auto_grant_exam_access ON purchases;
CREATE TRIGGER trigger_auto_grant_exam_access
  AFTER INSERT OR UPDATE OF payment_status ON purchases
  FOR EACH ROW
  EXECUTE FUNCTION auto_grant_exam_access_on_purchase();

-- Step 10: Update exam attempts policy to check access
-- Drop existing policy and recreate with access check
DROP POLICY IF EXISTS "Users can create their own attempts" ON exam_attempts;
CREATE POLICY "Users can create their own attempts" ON exam_attempts 
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    check_user_exam_access(auth.uid(), examination_id) = true
  );

-- Step 11: Create view for admin to see all exam access records
CREATE OR REPLACE VIEW admin_exam_access_overview AS
SELECT 
  uea.id,
  uea.user_id,
  p.email as user_email,
  p.full_name as user_name,
  uea.examination_id,
  e.title as examination_title,
  e.price as examination_price,
  uea.access_granted_at,
  uea.access_expires_at,
  CASE 
    WHEN uea.access_expires_at IS NULL THEN 'Lifetime'
    WHEN uea.access_expires_at > NOW() THEN 
      EXTRACT(DAY FROM (uea.access_expires_at - NOW()))::TEXT || ' days remaining'
    ELSE 'Expired'
  END as access_status,
  uea.is_active,
  uea.purchase_id,
  pur.amount as purchase_amount,
  pur.payment_status
FROM user_exam_access uea
JOIN profiles p ON p.id = uea.user_id
JOIN examinations e ON e.id = uea.examination_id
LEFT JOIN purchases pur ON pur.id = uea.purchase_id
ORDER BY uea.access_granted_at DESC;

-- Grant access to admins
GRANT SELECT ON admin_exam_access_overview TO authenticated;

-- Step 12: Create materialized view for exam access summary (for admin dashboard)
CREATE MATERIALIZED VIEW IF NOT EXISTS exam_access_summary AS
SELECT 
  e.id as examination_id,
  e.title,
  e.requires_payment,
  e.price,
  e.access_duration_days,
  COUNT(DISTINCT uea.user_id) as total_users_with_access,
  COUNT(DISTINCT CASE WHEN uea.is_active = true AND (uea.access_expires_at IS NULL OR uea.access_expires_at > NOW()) THEN uea.user_id END) as active_users,
  COUNT(DISTINCT CASE WHEN uea.access_expires_at < NOW() THEN uea.user_id END) as expired_users,
  COALESCE(SUM(pur.amount), 0) as total_revenue
FROM examinations e
LEFT JOIN user_exam_access uea ON uea.examination_id = e.id
LEFT JOIN purchases pur ON pur.id = uea.purchase_id AND pur.payment_status = 'completed'
WHERE e.requires_payment = true
GROUP BY e.id, e.title, e.requires_payment, e.price, e.access_duration_days;

CREATE UNIQUE INDEX idx_exam_access_summary_exam ON exam_access_summary(examination_id);

-- Function to refresh the materialized view (call this periodically or after purchases)
CREATE OR REPLACE FUNCTION refresh_exam_access_summary()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY exam_access_summary;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 13: Sample data - Convert one exam to paid with access duration
-- Uncomment and modify as needed
/*
UPDATE examinations 
SET 
  requires_payment = true,
  is_free = false,
  price = 299,
  access_duration_days = 90
WHERE title ILIKE '%mock test%'
LIMIT 1;
*/

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✓ Paid Mock Tests System installed successfully!';
  RAISE NOTICE '✓ Admins can now set exams as paid with access duration';
  RAISE NOTICE '✓ Users will see locked exams and need to purchase access';
  RAISE NOTICE '✓ Access expiry tracking is automatic';
  RAISE NOTICE '✓ User profiles will show active exam accesses';
END $$;
