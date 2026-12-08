-- ============================================================================
-- EBOOK FLIPBOOK READER SETUP
-- ============================================================================
-- Creates tables for reading progress, bookmarks, and security features
-- Run this script in your Supabase SQL Editor

-- ============================================================================
-- 1. READING PROGRESS TABLE
-- ============================================================================
-- Tracks user's reading progress for each ebook
CREATE TABLE IF NOT EXISTS ebook_reading_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  current_page INT NOT NULL DEFAULT 1,
  total_pages INT,
  last_read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, ebook_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_reading_progress_user_id ON ebook_reading_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_reading_progress_ebook_id ON ebook_reading_progress(ebook_id);
CREATE INDEX IF NOT EXISTS idx_reading_progress_last_read ON ebook_reading_progress(last_read_at DESC);

-- ============================================================================
-- 2. BOOKMARKS TABLE
-- ============================================================================
-- Stores user bookmarks for specific pages in ebooks
CREATE TABLE IF NOT EXISTS ebook_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES ebooks(id) ON DELETE CASCADE,
  page_number INT NOT NULL,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, ebook_id, page_number)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON ebook_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_ebook_id ON ebook_bookmarks(ebook_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_ebook ON ebook_bookmarks(user_id, ebook_id);

-- ============================================================================
-- 3. RLS POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE ebook_reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE ebook_bookmarks ENABLE ROW LEVEL SECURITY;

-- Reading Progress Policies
CREATE POLICY "Users can view their own reading progress"
  ON ebook_reading_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reading progress"
  ON ebook_reading_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reading progress"
  ON ebook_reading_progress FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reading progress"
  ON ebook_reading_progress FOR DELETE
  USING (auth.uid() = user_id);

-- Bookmark Policies
CREATE POLICY "Users can view their own bookmarks"
  ON ebook_bookmarks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bookmarks"
  ON ebook_bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookmarks"
  ON ebook_bookmarks FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookmarks"
  ON ebook_bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 4. GRANT PERMISSIONS (FOR DEVELOPMENT MODE)
-- ============================================================================
-- Grant all permissions to authenticated users
GRANT ALL ON ebook_reading_progress TO authenticated;
GRANT ALL ON ebook_bookmarks TO authenticated;

-- Grant usage on sequences if any
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

COMMENT ON TABLE ebook_reading_progress IS 'Stores reading progress for each user and ebook';
COMMENT ON TABLE ebook_bookmarks IS 'Stores user bookmarks for specific pages in ebooks';
