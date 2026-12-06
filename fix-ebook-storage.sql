-- Fix Supabase Storage permissions for ebooks bucket
-- Run this in Supabase SQL Editor

-- Create storage bucket if it doesn't exist (this needs to be done via Supabase Dashboard UI)
-- But we can set up the policies

-- First, check if bucket exists
SELECT * FROM storage.buckets WHERE name = 'ebooks';

-- Create policies for the ebooks storage bucket
-- Allow public read access
INSERT INTO storage.policies (name, bucket_id, definition, check_definition)
VALUES (
  'Public Access for ebooks bucket',
  'ebooks',
  '(bucket_id = ''ebooks'')',
  NULL
)
ON CONFLICT DO NOTHING;

-- Allow authenticated users to upload
INSERT INTO storage.policies (name, bucket_id, definition, check_definition)
VALUES (
  'Authenticated users can upload to ebooks',
  'ebooks',
  '(bucket_id = ''ebooks'')',
  '(bucket_id = ''ebooks'')'
)
ON CONFLICT DO NOTHING;

-- Alternative: Use storage.objects table policies
-- Drop existing policies
DROP POLICY IF EXISTS "Public can view ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update ebooks" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete ebooks" ON storage.objects;

-- Create new permissive policies
CREATE POLICY "Public can view ebooks"
ON storage.objects FOR SELECT
USING (bucket_id = 'ebooks');

CREATE POLICY "Authenticated users can upload ebooks"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'ebooks');

CREATE POLICY "Anon users can upload ebooks"
ON storage.objects FOR INSERT
TO anon
WITH CHECK (bucket_id = 'ebooks');

CREATE POLICY "Authenticated users can update ebooks"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'ebooks');

CREATE POLICY "Anon users can update ebooks"
ON storage.objects FOR UPDATE
TO anon
USING (bucket_id = 'ebooks');

CREATE POLICY "Authenticated users can delete ebooks"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'ebooks');

CREATE POLICY "Anon users can delete ebooks"
ON storage.objects FOR DELETE
TO anon
USING (bucket_id = 'ebooks');
