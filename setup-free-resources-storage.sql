-- Setup Free Resources Storage Bucket and Permissions

-- Step 1: Create the 'resources' storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('resources', 'resources', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Step 2: Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public read access to resources" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload resources" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update resources" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete resources" ON storage.objects;

-- Step 3: Create storage policies for resources bucket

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

-- Step 4: Verify the bucket was created
SELECT * FROM storage.buckets WHERE id = 'resources';
