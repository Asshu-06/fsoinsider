-- ============================================================================
-- FIX COURSE VIDEOS RLS POLICIES
-- ============================================================================
-- This fixes the Row Level Security policies for course_videos table
-- Run this in your Supabase SQL Editor
-- ============================================================================

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view published course videos" ON course_videos;
DROP POLICY IF EXISTS "Admins can manage course videos" ON course_videos;

-- ============================================================================
-- SIMPLER POLICIES (For Development)
-- ============================================================================

-- Allow all authenticated users to view published videos
CREATE POLICY "Anyone can view published course videos"
  ON course_videos FOR SELECT
  TO authenticated
  USING (is_published = true);

-- Allow all authenticated users to manage videos (simplified for dev)
-- In production, you should check for admin role
CREATE POLICY "Authenticated users can insert course videos"
  ON course_videos FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update course videos"
  ON course_videos FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can delete course videos"
  ON course_videos FOR DELETE
  TO authenticated
  USING (true);

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================
GRANT ALL ON course_videos TO authenticated;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
SELECT '✅ Course videos RLS policies fixed!' as status;
SELECT 'All authenticated users can now manage course videos' as note;
SELECT 'Consider adding admin role check in production' as security_note;
