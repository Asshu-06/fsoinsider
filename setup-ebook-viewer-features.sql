-- Setup eBook Viewer Features
-- This adds: preview pages control, single session login tracking

-- ============================================
-- 1. Add preview pages columns to ebooks table
-- ============================================

ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS preview_pages INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS preview_type VARCHAR(20) DEFAULT 'pages' CHECK (preview_type IN ('pages', 'percentage'));

COMMENT ON COLUMN ebooks.preview_pages IS 'Number of preview pages or percentage (based on preview_type)';
COMMENT ON COLUMN ebooks.preview_type IS 'Type of preview: "pages" for specific page count, "percentage" for percentage of total pages';

-- ============================================
-- 2. Create user_sessions table for single session management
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

COMMENT ON TABLE user_sessions IS 'Tracks active user sessions for single-login enforcement';

-- ============================================
-- 3. Create function to invalidate old sessions
-- ============================================

CREATE OR REPLACE FUNCTION invalidate_old_user_sessions(p_user_id UUID, p_current_session_token TEXT)
RETURNS void AS $$
BEGIN
  -- Mark all other sessions for this user as inactive
  UPDATE user_sessions
  SET is_active = false
  WHERE user_id = p_user_id
    AND session_token != p_current_session_token
    AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. Create function to clean up expired sessions
-- ============================================

CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions
  WHERE expires_at < NOW()
    OR last_active < (NOW() - INTERVAL '7 days');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. Set up RLS policies for user_sessions
-- ============================================

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Users can only view their own sessions
CREATE POLICY "Users can view own sessions"
ON user_sessions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Users can insert their own sessions
CREATE POLICY "Users can create own sessions"
ON user_sessions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can update their own sessions
CREATE POLICY "Users can update own sessions"
ON user_sessions FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Users can delete their own sessions
CREATE POLICY "Users can delete own sessions"
ON user_sessions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- ============================================
-- 6. Grant permissions
-- ============================================

GRANT ALL ON user_sessions TO authenticated;
GRANT ALL ON user_sessions TO service_role;
GRANT EXECUTE ON FUNCTION invalidate_old_user_sessions TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions TO authenticated;

-- ============================================
-- 7. Add ebook reading logs table (track reading activity)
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

ALTER TABLE ebook_reading_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reading logs"
ON ebook_reading_logs FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own reading logs"
ON ebook_reading_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

GRANT ALL ON ebook_reading_logs TO authenticated;
GRANT ALL ON ebook_reading_logs TO service_role;

-- ============================================
-- Success message
-- ============================================

SELECT '✅ eBook viewer features setup complete!' as status;
SELECT '📚 Preview pages columns added to ebooks table' as feature_1;
SELECT '🔐 Single session management tables created' as feature_2;
SELECT '📊 Reading activity logging enabled' as feature_3;
