-- ============================================================================
-- EXAMINATION BUNDLES - STORAGE BUCKET SETUP
-- ============================================================================
-- Creates storage bucket for bundle thumbnails
-- Run this in Supabase SQL Editor OR create manually in Storage UI
-- ============================================================================

-- Create storage bucket for exam bundle thumbnails
-- Note: This may need to be done via Supabase Dashboard UI if SQL doesn't work
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exam-bundles',
  'exam-bundles',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for exam-bundles bucket
CREATE POLICY "Public can view bundle thumbnails"
ON storage.objects FOR SELECT
USING (bucket_id = 'exam-bundles');

CREATE POLICY "Admins can upload bundle thumbnails"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'exam-bundles' AND
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admins can update bundle thumbnails"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'exam-bundles' AND
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Admins can delete bundle thumbnails"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'exam-bundles' AND
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- ============================================================================
-- ALTERNATIVE: Manual Setup Instructions
-- ============================================================================
-- If SQL doesn't work, follow these steps in Supabase Dashboard:
-- 
-- 1. Go to Storage → Create new bucket
-- 2. Bucket name: exam-bundles
-- 3. Public bucket: Yes (checked)
-- 4. File size limit: 5MB
-- 5. Allowed MIME types: image/jpeg, image/jpg, image/png, image/webp
-- 6. Click "Create bucket"
-- 
-- The RLS policies above will handle permissions automatically
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'Exam Bundles storage bucket setup complete!';
  RAISE NOTICE 'Bucket: exam-bundles (public, 5MB limit)';
  RAISE NOTICE 'If bucket creation failed, please create it manually via Supabase Dashboard';
END $$;
