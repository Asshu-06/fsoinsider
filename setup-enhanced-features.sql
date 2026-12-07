-- Enhanced Features Migration
-- This adds: course videos, purchase analytics, and enhanced ebook features

-- ============================================
-- 1. Ensure ebook preview features exist
-- ============================================

ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS preview_pages INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS preview_type VARCHAR(20) DEFAULT 'pages' CHECK (preview_type IN ('pages', 'percentage'));

COMMENT ON COLUMN ebooks.preview_pages IS 'Number of preview pages or percentage (based on preview_type)';
COMMENT ON COLUMN ebooks.preview_type IS 'Type of preview: "pages" for specific page count, "percentage" for percentage of total pages';

-- ============================================
-- 2. Add video support to courses table
-- ============================================

ALTER TABLE courses
ADD COLUMN IF NOT EXISTS video_url TEXT,
ADD COLUMN IF NOT EXISTS video_duration INTEGER,
ADD COLUMN IF NOT EXISTS video_thumbnail_url TEXT,
ADD COLUMN IF NOT EXISTS is_paid BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS preview_video_url TEXT;

COMMENT ON COLUMN courses.video_url IS 'URL to the main course video (requires payment)';
COMMENT ON COLUMN courses.video_duration IS 'Video duration in seconds';
COMMENT ON COLUMN courses.video_thumbnail_url IS 'Thumbnail image for the video';
COMMENT ON COLUMN courses.is_paid IS 'Whether the course requires payment to access video';
COMMENT ON COLUMN courses.preview_video_url IS 'Optional preview video URL (accessible without payment)';

-- ============================================
-- 3. Create purchase_analytics view
-- ============================================

CREATE OR REPLACE VIEW purchase_analytics AS
SELECT 
  purchase_type,
  COUNT(*) as total_purchases,
  COUNT(DISTINCT user_id) as unique_users,
  SUM(amount) as total_revenue,
  AVG(amount) as average_purchase,
  DATE_TRUNC('month', created_at) as month
FROM purchases
WHERE payment_status = 'completed'
GROUP BY purchase_type, DATE_TRUNC('month', created_at)
ORDER BY month DESC, purchase_type;

-- ============================================
-- 4. Create ebook purchase stats view
-- ============================================

CREATE OR REPLACE VIEW ebook_purchase_stats AS
SELECT 
  e.id as ebook_id,
  e.title as ebook_title,
  e.category_id,
  COUNT(p.id) as total_purchases,
  COUNT(DISTINCT p.user_id) as unique_buyers,
  SUM(p.amount) as total_revenue,
  MAX(p.created_at) as last_purchase_date
FROM ebooks e
LEFT JOIN purchases p ON p.item_id = e.id::text AND p.purchase_type = 'ebook' AND p.payment_status = 'completed'
GROUP BY e.id, e.title, e.category_id;

-- ============================================
-- 5. Create course purchase stats view
-- ============================================

CREATE OR REPLACE VIEW course_purchase_stats AS
SELECT 
  c.id as course_id,
  c.title as course_title,
  c.category_id,
  COUNT(p.id) as total_purchases,
  COUNT(DISTINCT p.user_id) as unique_buyers,
  SUM(p.amount) as total_revenue,
  MAX(p.created_at) as last_purchase_date
FROM courses c
LEFT JOIN purchases p ON p.item_id = c.id::text AND p.purchase_type = 'course' AND p.payment_status = 'completed'
GROUP BY c.id, c.title, c.category_id;

-- ============================================
-- 6. Create user_sessions table if not exists
-- ============================================

CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_token TEXT NOT NULL UNIQUE,
  device_info JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours'),
  is_active BOOLEAN DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON user_sessions(is_active) WHERE is_active = true;

-- ============================================
-- 7. Create ebook_reading_logs table if not exists
-- ============================================

CREATE TABLE IF NOT EXISTS ebook_reading_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
  page_number INTEGER,
  session_token TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ebook_logs_user_ebook ON ebook_reading_logs(user_id, ebook_id);
CREATE INDEX IF NOT EXISTS idx_ebook_logs_session ON ebook_reading_logs(session_token);

-- ============================================
-- 8. Create functions
-- ============================================

CREATE OR REPLACE FUNCTION invalidate_old_user_sessions(p_user_id UUID, p_current_session_token TEXT)
RETURNS void AS $$
BEGIN
  UPDATE user_sessions
  SET is_active = false
  WHERE user_id = p_user_id
    AND session_token != p_current_session_token
    AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions
  WHERE expires_at < NOW()
    OR last_active < (NOW() - INTERVAL '7 days');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 9. Set up RLS policies
-- ============================================

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ebook_reading_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own sessions" ON user_sessions;
DROP POLICY IF EXISTS "Users can create own sessions" ON user_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON user_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON user_sessions;
DROP POLICY IF EXISTS "Users can view own reading logs" ON ebook_reading_logs;
DROP POLICY IF EXISTS "Users can create own reading logs" ON ebook_reading_logs;

-- User sessions policies
CREATE POLICY "Users can view own sessions"
ON user_sessions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own sessions"
ON user_sessions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
ON user_sessions FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions"
ON user_sessions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Reading logs policies
CREATE POLICY "Users can view own reading logs"
ON ebook_reading_logs FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own reading logs"
ON ebook_reading_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 10. Grant permissions
-- ============================================

GRANT ALL ON user_sessions TO authenticated;
GRANT ALL ON user_sessions TO service_role;
GRANT ALL ON ebook_reading_logs TO authenticated;
GRANT ALL ON ebook_reading_logs TO service_role;
GRANT EXECUTE ON FUNCTION invalidate_old_user_sessions TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions TO authenticated;

-- Grant view permissions
GRANT SELECT ON purchase_analytics TO authenticated;
GRANT SELECT ON ebook_purchase_stats TO authenticated;
GRANT SELECT ON course_purchase_stats TO authenticated;

-- ============================================
-- 11. Create storage bucket for course videos if not exists
-- ============================================

-- Note: This needs to be run in Supabase SQL Editor with proper permissions
-- INSERT INTO storage.buckets (id, name, public) 
-- VALUES ('course-videos', 'course-videos', false)
-- ON CONFLICT (id) DO NOTHING;

-- ============================================
-- Success message
-- ============================================

SELECT '✅ Enhanced features setup complete!' as status;
SELECT '📚 eBook preview controls added' as feature_1;
SELECT '🎥 Course video support added' as feature_2;
SELECT '📊 Purchase analytics views created' as feature_3;
SELECT '🔐 Single session management ready' as feature_4;
SELECT '📖 Reading activity logging enabled' as feature_5;
