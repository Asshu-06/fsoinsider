-- Setup storage bucket for course images

-- Create courses bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('courses', 'courses', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for courses bucket
CREATE POLICY "Anyone can view course images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'courses');

CREATE POLICY "Authenticated users can upload course images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'courses' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Authenticated users can update course images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'courses' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete course images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'courses' AND auth.role() = 'authenticated');
