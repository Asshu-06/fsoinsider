-- Safe Enhanced Features Migration
-- This version checks for existing columns and handles missing ones

-- ============================================
-- 1. Add columns to ebooks table
-- ============================================

DO $$ 
BEGIN
    -- Add preview_pages if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='ebooks' AND column_name='preview_pages') THEN
        ALTER TABLE ebooks ADD COLUMN preview_pages INTEGER DEFAULT 0;
    END IF;
    
    -- Add preview_type if not exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='ebooks' AND column_name='preview_type') THEN
        ALTER TABLE ebooks ADD COLUMN preview_type VARCHAR(20) DEFAULT 'pages';
        ALTER TABLE ebooks ADD CONSTRAINT ebooks_preview_type_check 
            CHECK (preview_type IN ('pages', 'percentage'));
    END IF;
END $$;

COMMENT ON COLUMN ebooks.preview_pages IS 'Number of preview pages or percentage';
COMMENT ON COLUMN ebooks.preview_type IS 'Type of preview: pages or percentage';

-- ============================================
-- 2. Add columns to courses table
-- ============================================

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='courses' AND column_name='video_url') THEN
        ALTER TABLE courses ADD COLUMN video_url TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='courses' AND column_name='video_duration') THEN
        ALTER TABLE courses ADD COLUMN video_duration INTEGER;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='courses' AND column_name='video_thumbnail_url') THEN
        ALTER TABLE courses ADD COLUMN video_thumbnail_url TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='courses' AND column_name='is_paid') THEN
        ALTER TABLE courses ADD COLUMN is_paid BOOLEAN DEFAULT true;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='courses' AND column_name='preview_video_url') THEN
        ALTER TABLE courses ADD COLUMN preview_video_url TEXT;
    END IF;
END $$;

-- ============================================
-- 3. Add purchase_type to purchases table if missing
-- ============================================

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='purchases' AND column_name='purchase_type') THEN
        ALTER TABLE purchases ADD COLUMN purchase_type VARCHAR(50) DEFAULT 'ebook';
    END IF;
END $$;

-- ============================================
-- 4. Create user_sessions table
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
-- 5. Create ebook_reading_logs table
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
-- 6. Create helper functions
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
-- 7. Set up RLS policies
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
-- 8. Grant permissions
-- ============================================

GRANT ALL ON user_sessions TO authenticated;
GRANT ALL ON user_sessions TO service_role;
GRANT ALL ON ebook_reading_logs TO authenticated;
GRANT ALL ON ebook_reading_logs TO service_role;
GRANT EXECUTE ON FUNCTION invalidate_old_user_sessions TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions TO authenticated;

-- ============================================
-- Success message
-- ============================================

SELECT '✅ Enhanced features setup complete!' as status;
SELECT '📚 eBook preview controls added' as feature_1;
SELECT '🎥 Course video support added' as feature_2;
SELECT '🔐 Single session management ready' as feature_3;
SELECT '📖 Reading activity logging enabled' as feature_4;
