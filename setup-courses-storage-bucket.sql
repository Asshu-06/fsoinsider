-- ============================================================================
-- COURSES STORAGE BUCKET SETUP
-- ============================================================================
-- Creates and configures the 'courses' storage bucket for video uploads
-- Run this in your Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- 1. CREATE STORAGE BUCKET
-- ============================================================================
-- Note: You may need to create this bucket manually in Supabase Dashboard
-- Go to: Storage -> Create a new bucket -> Name: "courses"
-- Set as: Public bucket (for video streaming)
-- File size limit: 52428800 (50MB for free tier, increase for Pro)

-- Insert bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'courses',
  'courses',
  true, -- Public bucket for video streaming
  524288000, -- 500MB limit (adjust based on your plan)
  ARRAY[
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif'
  ]
)
ON CONFLICT (id) 
DO UPDATE SET
  public = true,
  file_size_limit = 524288000,
  allowed_mime_types = ARRAY[
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif'
  ];

-- ============================================================================
-- 2. STORAGE POLICIES
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can upload course videos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update course videos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete course videos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view course videos" ON storage.objects;

-- Allow authenticated users (admins) to upload files
CREATE POLICY "Admins can upload course videos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'courses' 
  AND EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Allow authenticated users (admins) to update files
CREATE POLICY "Admins can update course videos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'courses'
  AND EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Allow authenticated users (admins) to delete files
CREATE POLICY "Admins can delete course videos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'courses'
  AND EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Allow everyone to read/view files (public access for video streaming)
CREATE POLICY "Anyone can view course videos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'courses');

-- ============================================================================
-- 3. COMMENTS
-- ============================================================================
COMMENT ON COLUMN storage.buckets.file_size_limit IS 'File size limit in bytes (500MB = 524288000)';
COMMENT ON COLUMN storage.buckets.allowed_mime_types IS 'Allowed MIME types for uploads';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
SELECT '✅ Courses storage bucket configured successfully!' as status;
SELECT 'Bucket: courses' as bucket_name;
SELECT 'File size limit: 500MB (adjust if needed)' as file_limit;
SELECT 'Public access: Enabled for video streaming' as access;
SELECT 'Upload access: Admin only' as upload_policy;
