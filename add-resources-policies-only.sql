-- Add Storage Policies for Resources Bucket (Run this if upload still fails)

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public read access to resources" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload resources" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update resources" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete resources" ON storage.objects;

-- Create storage policies for resources bucket

-- Allow public read access (so users can view free resources)
CREATE POLICY "Allow public read access to resources"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'resources');

-- Allow authenticated users to upload
CREATE POLICY "Allow authenticated users to upload resources"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'resources');

-- Allow authenticated users to update
CREATE POLICY "Allow authenticated users to update resources"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'resources')
WITH CHECK (bucket_id = 'resources');

-- Allow authenticated users to delete
CREATE POLICY "Allow authenticated users to delete resources"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'resources');

-- Verify policies were created
SELECT * FROM pg_policies WHERE tablename = 'objects' AND policyname LIKE '%resources%';
