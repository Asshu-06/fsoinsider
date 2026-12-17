-- ============================================================================
-- COURSE VIDEOS AND PROGRESS TRACKING SYSTEM
-- ============================================================================
-- Creates tables for course videos and user watch progress tracking
-- Run this script in your Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. COURSE VIDEOS TABLE
-- ============================================================================
-- Stores individual video lessons for each course
CREATE TABLE IF NOT EXISTS course_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration INTEGER, -- Duration in seconds
  order_index INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(course_id, order_index)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_course_videos_course_id ON course_videos(course_id);
CREATE INDEX IF NOT EXISTS idx_course_videos_order ON course_videos(course_id, order_index);

-- ============================================================================
-- 2. COURSE VIDEO PROGRESS TABLE
-- ============================================================================
-- Tracks user's watch progress for each video
CREATE TABLE IF NOT EXISTS course_video_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  video_id UUID NOT NULL REFERENCES course_videos(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  watch_time INTEGER DEFAULT 0, -- Watched time in seconds
  total_duration INTEGER, -- Total video duration in seconds
  last_watched_at TIMESTAMPTZ DEFAULT NOW(),
  completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, video_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_video_progress_user_id ON course_video_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_video_progress_video_id ON course_video_progress(video_id);
CREATE INDEX IF NOT EXISTS idx_video_progress_course_id ON course_video_progress(course_id);
CREATE INDEX IF NOT EXISTS idx_video_progress_user_course ON course_video_progress(user_id, course_id);

-- ============================================================================
-- 3. COURSE OVERALL PROGRESS TABLE (Optional)
-- ============================================================================
-- Tracks overall course completion for each user
CREATE TABLE IF NOT EXISTS course_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  total_videos INTEGER DEFAULT 0,
  completed_videos INTEGER DEFAULT 0,
  total_watch_time INTEGER DEFAULT 0, -- Total time watched across all videos in seconds
  completion_percentage INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_course_progress_user_id ON course_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_course_progress_course_id ON course_progress(course_id);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE course_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_video_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_progress ENABLE ROW LEVEL SECURITY;

-- Course Videos Policies (Public read for purchased courses, admin write)
CREATE POLICY "Anyone can view published course videos"
  ON course_videos FOR SELECT
  TO authenticated
  USING (is_published = true);

CREATE POLICY "Admins can manage course videos"
  ON course_videos FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Video Progress Policies
CREATE POLICY "Users can view their own video progress"
  ON course_video_progress FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own video progress"
  ON course_video_progress FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own video progress"
  ON course_video_progress FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own video progress"
  ON course_video_progress FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Course Progress Policies
CREATE POLICY "Users can view their own course progress"
  ON course_progress FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own course progress"
  ON course_progress FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own course progress"
  ON course_progress FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================================
-- 5. FUNCTIONS TO UPDATE PROGRESS
-- ============================================================================

-- Function to update overall course progress when video progress changes
CREATE OR REPLACE FUNCTION update_course_progress()
RETURNS TRIGGER AS $$
BEGIN
  -- Update or insert course progress
  INSERT INTO course_progress (user_id, course_id, total_videos, completed_videos, total_watch_time, completion_percentage, last_accessed_at, updated_at)
  SELECT 
    NEW.user_id,
    NEW.course_id,
    COUNT(cv.id) as total_videos,
    COUNT(CASE WHEN cvp.completed = true THEN 1 END) as completed_videos,
    COALESCE(SUM(cvp.watch_time), 0) as total_watch_time,
    CASE 
      WHEN COUNT(cv.id) > 0 THEN 
        ROUND((COUNT(CASE WHEN cvp.completed = true THEN 1 END)::DECIMAL / COUNT(cv.id)::DECIMAL) * 100)
      ELSE 0 
    END as completion_percentage,
    NOW(),
    NOW()
  FROM course_videos cv
  LEFT JOIN course_video_progress cvp ON cv.id = cvp.video_id AND cvp.user_id = NEW.user_id
  WHERE cv.course_id = NEW.course_id AND cv.is_published = true
  GROUP BY NEW.user_id, NEW.course_id
  ON CONFLICT (user_id, course_id) 
  DO UPDATE SET
    total_videos = EXCLUDED.total_videos,
    completed_videos = EXCLUDED.completed_videos,
    total_watch_time = EXCLUDED.total_watch_time,
    completion_percentage = EXCLUDED.completion_percentage,
    last_accessed_at = NOW(),
    updated_at = NOW();
    
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update course progress after video progress changes
DROP TRIGGER IF EXISTS trigger_update_course_progress ON course_video_progress;
CREATE TRIGGER trigger_update_course_progress
  AFTER INSERT OR UPDATE ON course_video_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_course_progress();

-- ============================================================================
-- 6. GRANT PERMISSIONS
-- ============================================================================
GRANT ALL ON course_videos TO authenticated;
GRANT ALL ON course_video_progress TO authenticated;
GRANT ALL ON course_progress TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- 7. COMMENTS
-- ============================================================================
COMMENT ON TABLE course_videos IS 'Stores individual video lessons for each course';
COMMENT ON TABLE course_video_progress IS 'Tracks user watch progress for each video';
COMMENT ON TABLE course_progress IS 'Tracks overall course completion progress for users';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
SELECT '✅ Course videos and progress tracking system setup complete!' as status;
