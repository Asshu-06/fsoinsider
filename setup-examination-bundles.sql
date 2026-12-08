-- ============================================================================
-- EXAMINATION BUNDLES SYSTEM - DATABASE SCHEMA
-- ============================================================================
-- This migration creates tables for Examination Bundle Management System
-- Allows admin to create bundles, upload multiple exam papers in bulk
-- Users can purchase bundles and access all included examinations
-- ============================================================================

-- ============================================================================
-- 1. EXAM BUNDLES TABLE
-- ============================================================================
-- Stores examination bundle information
CREATE TABLE IF NOT EXISTS exam_bundles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  original_price DECIMAL(10,2),
  validity_days INTEGER, -- NULL means lifetime access
  status VARCHAR(50) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_exam_bundles_status ON exam_bundles(status);
CREATE INDEX IF NOT EXISTS idx_exam_bundles_created_by ON exam_bundles(created_by);

-- ============================================================================
-- 2. BUNDLE EXAMS TABLE (Junction Table)
-- ============================================================================
-- Links examinations to bundles (many-to-many relationship)
CREATE TABLE IF NOT EXISTS bundle_exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id UUID NOT NULL REFERENCES exam_bundles(id) ON DELETE CASCADE,
  exam_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(bundle_id, exam_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_bundle_exams_bundle_id ON bundle_exams(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_exams_exam_id ON bundle_exams(exam_id);

-- ============================================================================
-- 3. BUNDLE PURCHASES TABLE
-- ============================================================================
-- Tracks user bundle purchases and access
CREATE TABLE IF NOT EXISTS bundle_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bundle_id UUID NOT NULL REFERENCES exam_bundles(id) ON DELETE CASCADE,
  payment_id UUID, -- Reference to payment_transactions
  amount_paid DECIMAL(10,2) NOT NULL,
  purchase_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (purchase_status IN ('pending', 'completed', 'failed', 'refunded')),
  purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE, -- NULL means lifetime access
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, bundle_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_bundle_purchases_user_id ON bundle_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_bundle_purchases_bundle_id ON bundle_purchases(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_purchases_status ON bundle_purchases(purchase_status);

-- ============================================================================
-- 4. PAYMENT TRANSACTIONS TABLE
-- ============================================================================
-- Tracks payment transactions for bundle purchases
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bundle_id UUID REFERENCES exam_bundles(id) ON DELETE SET NULL,
  gateway_order_id VARCHAR(255), -- Razorpay order_id
  gateway_payment_id VARCHAR(255), -- Razorpay payment_id
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  payment_status VARCHAR(50) NOT NULL DEFAULT 'created' CHECK (payment_status IN ('created', 'pending', 'authorized', 'captured', 'failed', 'refunded')),
  payment_method VARCHAR(100),
  gateway_response JSONB, -- Store full gateway response
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_bundle_id ON payment_transactions(bundle_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_gateway_order_id ON payment_transactions(gateway_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_gateway_payment_id ON payment_transactions(gateway_payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(payment_status);

-- ============================================================================
-- 5. BULK UPLOAD JOBS TABLE
-- ============================================================================
-- Tracks bulk upload operations
CREATE TABLE IF NOT EXISTS bulk_upload_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id UUID REFERENCES exam_bundles(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  total_files INTEGER NOT NULL DEFAULT 0,
  processed_files INTEGER NOT NULL DEFAULT 0,
  failed_files INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bulk_upload_jobs_bundle_id ON bulk_upload_jobs(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bulk_upload_jobs_uploaded_by ON bulk_upload_jobs(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_bulk_upload_jobs_status ON bulk_upload_jobs(status);

-- ============================================================================
-- 6. BULK UPLOAD FILES TABLE
-- ============================================================================
-- Tracks individual files in bulk upload operations
CREATE TABLE IF NOT EXISTS bulk_upload_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES bulk_upload_jobs(id) ON DELETE CASCADE,
  filename VARCHAR(500) NOT NULL,
  storage_path TEXT,
  exam_id UUID REFERENCES examinations(id) ON DELETE SET NULL,
  expected_question_count INTEGER,
  extracted_question_count INTEGER DEFAULT 0,
  processing_status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  error_details TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bulk_upload_files_job_id ON bulk_upload_files(job_id);
CREATE INDEX IF NOT EXISTS idx_bulk_upload_files_exam_id ON bulk_upload_files(exam_id);
CREATE INDEX IF NOT EXISTS idx_bulk_upload_files_status ON bulk_upload_files(processing_status);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE exam_bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_upload_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_upload_files ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- EXAM BUNDLES POLICIES
-- ============================================================================

-- Public can view published bundles
CREATE POLICY "Public can view published bundles" 
ON exam_bundles FOR SELECT
USING (status = 'published');

-- Admin can do everything
CREATE POLICY "Admin can manage all bundles" 
ON exam_bundles FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- BUNDLE EXAMS POLICIES
-- ============================================================================

-- Public can view exams in published bundles
CREATE POLICY "Public can view exams in published bundles" 
ON bundle_exams FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM exam_bundles 
    WHERE exam_bundles.id = bundle_exams.bundle_id 
    AND exam_bundles.status = 'published'
  )
);

-- Admin can manage all bundle exams
CREATE POLICY "Admin can manage bundle exams" 
ON bundle_exams FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- BUNDLE PURCHASES POLICIES
-- ============================================================================

-- Users can view their own purchases
CREATE POLICY "Users can view their own bundle purchases" 
ON bundle_purchases FOR SELECT
USING (user_id = auth.uid());

-- System can insert purchases (via service role)
CREATE POLICY "System can insert bundle purchases" 
ON bundle_purchases FOR INSERT
WITH CHECK (true);

-- Admin can view all purchases
CREATE POLICY "Admin can view all bundle purchases" 
ON bundle_purchases FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Admin can update purchases (for manual access grant/revoke)
CREATE POLICY "Admin can update bundle purchases" 
ON bundle_purchases FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- PAYMENT TRANSACTIONS POLICIES
-- ============================================================================

-- Users can view their own transactions
CREATE POLICY "Users can view their own transactions" 
ON payment_transactions FOR SELECT
USING (user_id = auth.uid());

-- System can insert transactions (via service role)
CREATE POLICY "System can insert transactions" 
ON payment_transactions FOR INSERT
WITH CHECK (true);

-- System can update transactions (via service role for webhook)
CREATE POLICY "System can update transactions" 
ON payment_transactions FOR UPDATE
WITH CHECK (true);

-- Admin can view all transactions
CREATE POLICY "Admin can view all transactions" 
ON payment_transactions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- BULK UPLOAD JOBS POLICIES
-- ============================================================================

-- Admin can manage all bulk upload jobs
CREATE POLICY "Admin can manage bulk upload jobs" 
ON bulk_upload_jobs FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- BULK UPLOAD FILES POLICIES
-- ============================================================================

-- Admin can manage all bulk upload files
CREATE POLICY "Admin can manage bulk upload files" 
ON bulk_upload_files FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to check if user has valid bundle access
CREATE OR REPLACE FUNCTION has_bundle_access(p_user_id UUID, p_bundle_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM bundle_purchases
    WHERE user_id = p_user_id
    AND bundle_id = p_bundle_id
    AND purchase_status = 'completed'
    AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get bundle statistics
CREATE OR REPLACE FUNCTION get_bundle_stats(p_bundle_id UUID)
RETURNS TABLE(
  total_exams BIGINT,
  total_questions BIGINT,
  total_purchases BIGINT,
  total_revenue NUMERIC,
  active_users BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM bundle_exams WHERE bundle_id = p_bundle_id),
    (SELECT COUNT(*) FROM exam_questions eq
     INNER JOIN bundle_exams be ON eq.examination_id = be.exam_id
     WHERE be.bundle_id = p_bundle_id),
    (SELECT COUNT(*) FROM bundle_purchases WHERE bundle_id = p_bundle_id AND purchase_status = 'completed'),
    (SELECT COALESCE(SUM(amount_paid), 0) FROM bundle_purchases WHERE bundle_id = p_bundle_id AND purchase_status = 'completed'),
    (SELECT COUNT(*) FROM bundle_purchases 
     WHERE bundle_id = p_bundle_id 
     AND purchase_status = 'completed'
     AND (expires_at IS NULL OR expires_at > NOW()));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update bundle timestamp on update
CREATE OR REPLACE FUNCTION update_bundle_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_exam_bundles_timestamp
BEFORE UPDATE ON exam_bundles
FOR EACH ROW
EXECUTE FUNCTION update_bundle_timestamp();

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

-- Grant usage on sequences (if any auto-increment columns exist)
-- Note: UUID uses gen_random_uuid() so no sequences needed

-- Grant SELECT on all tables to authenticated users (RLS will control access)
GRANT SELECT ON exam_bundles TO authenticated;
GRANT SELECT ON bundle_exams TO authenticated;
GRANT SELECT ON bundle_purchases TO authenticated;
GRANT SELECT ON payment_transactions TO authenticated;

-- Grant full access to service_role for backend operations
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Add comments for documentation
COMMENT ON TABLE exam_bundles IS 'Stores examination bundle information - collections of multiple exam papers sold together';
COMMENT ON TABLE bundle_exams IS 'Junction table linking examinations to bundles (many-to-many relationship)';
COMMENT ON TABLE bundle_purchases IS 'Tracks user bundle purchases and access validity';
COMMENT ON TABLE payment_transactions IS 'Payment transaction records for bundle purchases';
COMMENT ON TABLE bulk_upload_jobs IS 'Tracks bulk upload operations when admin uploads multiple exam files';
COMMENT ON TABLE bulk_upload_files IS 'Tracks individual files within bulk upload jobs';

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Examination Bundles System schema created successfully!';
  RAISE NOTICE 'Tables created: exam_bundles, bundle_exams, bundle_purchases, payment_transactions, bulk_upload_jobs, bulk_upload_files';
  RAISE NOTICE 'RLS policies and helper functions created';
  RAISE NOTICE 'Next step: Run this SQL in your Supabase SQL Editor';
END $$;
