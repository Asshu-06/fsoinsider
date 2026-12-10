-- ============================================================================
-- EXTEND EXAM BUNDLES TO INCLUDE EBOOKS
-- ============================================================================
-- This migration extends the exam_bundles system to support ebook packages
-- Now bundles can contain both examinations AND ebooks
-- ============================================================================

-- ============================================================================
-- 1. CREATE BUNDLE_EBOOKS JUNCTION TABLE
-- ============================================================================
-- Links ebooks to bundles (many-to-many relationship)
CREATE TABLE IF NOT EXISTS bundle_ebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id UUID NOT NULL REFERENCES exam_bundles(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(bundle_id, ebook_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_bundle_ebooks_bundle_id ON bundle_ebooks(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_ebooks_ebook_id ON bundle_ebooks(ebook_id);

-- ============================================================================
-- 2. ENABLE RLS ON BUNDLE_EBOOKS TABLE
-- ============================================================================
ALTER TABLE bundle_ebooks ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. RLS POLICIES FOR BUNDLE_EBOOKS
-- ============================================================================

-- Public can view ebooks in published bundles
CREATE POLICY "Public can view ebooks in published bundles" 
ON bundle_ebooks FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM exam_bundles 
    WHERE exam_bundles.id = bundle_ebooks.bundle_id 
    AND exam_bundles.status = 'published'
  )
);

-- Admin can manage all bundle ebooks
CREATE POLICY "Admin can manage bundle ebooks" 
ON bundle_ebooks FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- 4. UPDATE HELPER FUNCTION: GET_BUNDLE_STATS
-- ============================================================================
-- Drop the old function
DROP FUNCTION IF EXISTS get_bundle_stats(UUID);

-- Create updated function with ebook stats
CREATE OR REPLACE FUNCTION get_bundle_stats(p_bundle_id UUID)
RETURNS TABLE(
  total_exams BIGINT,
  total_ebooks BIGINT,
  total_questions BIGINT,
  total_purchases BIGINT,
  total_revenue NUMERIC,
  active_users BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    -- Total exams in bundle
    (SELECT COUNT(*) FROM bundle_exams WHERE bundle_id = p_bundle_id),
    -- Total ebooks in bundle
    (SELECT COUNT(*) FROM bundle_ebooks WHERE bundle_id = p_bundle_id),
    -- Total questions from all exams
    (SELECT COUNT(*) FROM exam_questions eq
     INNER JOIN bundle_exams be ON eq.examination_id = be.exam_id
     WHERE be.bundle_id = p_bundle_id),
    -- Total completed purchases
    (SELECT COUNT(*) FROM bundle_purchases WHERE bundle_id = p_bundle_id AND purchase_status = 'completed'),
    -- Total revenue
    (SELECT COALESCE(SUM(amount_paid), 0) FROM bundle_purchases WHERE bundle_id = p_bundle_id AND purchase_status = 'completed'),
    -- Active users (non-expired)
    (SELECT COUNT(*) FROM bundle_purchases 
     WHERE bundle_id = p_bundle_id 
     AND purchase_status = 'completed'
     AND (expires_at IS NULL OR expires_at > NOW()));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 5. CREATE HELPER FUNCTION: GET_BUNDLE_CONTENTS
-- ============================================================================
-- Returns all content (exams + ebooks) in a bundle
CREATE OR REPLACE FUNCTION get_bundle_contents(p_bundle_id UUID)
RETURNS TABLE(
  content_type TEXT,
  content_id UUID,
  content_title TEXT,
  display_order INTEGER
) AS $$
BEGIN
  RETURN QUERY
  -- Get exams
  SELECT 
    'exam'::TEXT as content_type,
    e.id as content_id,
    e.title as content_title,
    be.display_order
  FROM bundle_exams be
  INNER JOIN examinations e ON e.id = be.exam_id
  WHERE be.bundle_id = p_bundle_id
  
  UNION ALL
  
  -- Get ebooks
  SELECT 
    'ebook'::TEXT as content_type,
    eb.id as content_id,
    eb.title as content_title,
    beb.display_order
  FROM bundle_ebooks beb
  INNER JOIN ebooks eb ON eb.id = beb.ebook_id
  WHERE beb.bundle_id = p_bundle_id
  
  ORDER BY display_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 6. CREATE HELPER FUNCTION: USER_HAS_EBOOK_ACCESS_VIA_BUNDLE
-- ============================================================================
-- Check if user has ebook access through bundle purchase
CREATE OR REPLACE FUNCTION user_has_ebook_access_via_bundle(p_user_id UUID, p_ebook_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM bundle_purchases bp
    INNER JOIN bundle_ebooks be ON be.bundle_id = bp.bundle_id
    WHERE bp.user_id = p_user_id
    AND be.ebook_id = p_ebook_id
    AND bp.purchase_status = 'completed'
    AND (bp.expires_at IS NULL OR bp.expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 7. CREATE HELPER FUNCTION: USER_HAS_EXAM_ACCESS_VIA_BUNDLE
-- ============================================================================
-- Check if user has exam access through bundle purchase
CREATE OR REPLACE FUNCTION user_has_exam_access_via_bundle(p_user_id UUID, p_exam_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM bundle_purchases bp
    INNER JOIN bundle_exams be ON be.bundle_id = bp.bundle_id
    WHERE bp.user_id = p_user_id
    AND be.exam_id = p_exam_id
    AND bp.purchase_status = 'completed'
    AND (bp.expires_at IS NULL OR bp.expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 8. GRANT PERMISSIONS
-- ============================================================================

-- Grant SELECT on bundle_ebooks to authenticated users (RLS will control access)
GRANT SELECT ON bundle_ebooks TO authenticated;

-- Grant full access to service_role for backend operations
GRANT ALL ON bundle_ebooks TO service_role;
GRANT EXECUTE ON FUNCTION get_bundle_stats(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_bundle_contents(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_ebook_access_via_bundle(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_exam_access_via_bundle(UUID, UUID) TO authenticated;

-- ============================================================================
-- 9. ADD COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE bundle_ebooks IS 'Junction table linking ebooks to bundles (many-to-many relationship)';
COMMENT ON FUNCTION get_bundle_stats(UUID) IS 'Returns statistics for a bundle including exams, ebooks, purchases, and revenue';
COMMENT ON FUNCTION get_bundle_contents(UUID) IS 'Returns all content (exams and ebooks) in a bundle with display order';
COMMENT ON FUNCTION user_has_ebook_access_via_bundle(UUID, UUID) IS 'Checks if user has access to an ebook through bundle purchase';
COMMENT ON FUNCTION user_has_exam_access_via_bundle(UUID, UUID) IS 'Checks if user has access to an exam through bundle purchase';

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Bundle system extended successfully!';
  RAISE NOTICE 'New table created: bundle_ebooks';
  RAISE NOTICE 'Helper functions created for bundle content management';
  RAISE NOTICE 'Bundles can now contain both examinations and ebooks';
  RAISE NOTICE '';
  RAISE NOTICE '📌 Next Steps:';
  RAISE NOTICE '1. Run this SQL in your Supabase SQL Editor';
  RAISE NOTICE '2. Update admin UI to allow adding ebooks to bundles';
  RAISE NOTICE '3. Update bundle display to show ebooks + exams';
  RAISE NOTICE '4. Update access control to check bundle purchases';
END $$;
