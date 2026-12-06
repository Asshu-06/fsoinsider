-- Fix all storage bucket permissions (allow all uploads in development)

-- Drop existing policies that might be blocking uploads
DROP POLICY IF EXISTS "Anyone can view fssai files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload fssai files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update fssai files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete fssai files" ON storage.objects;

DROP POLICY IF EXISTS "Anyone can view course images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload course images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update course images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete course images" ON storage.objects;

-- Create permissive policies for FSSAI bucket (allow all operations)
CREATE POLICY "Public Access for fssai bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'fssai');

-- Create permissive policies for courses bucket (allow all operations)
CREATE POLICY "Public Access for courses bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'courses');

-- Create permissive policies for resources bucket (allow all operations)
CREATE POLICY "Public Access for resources bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'resources');

-- Create permissive policies for ebooks bucket (allow all operations)
CREATE POLICY "Public Access for ebooks bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'ebooks');

-- Create permissive policies for testimonials bucket (allow all operations)
CREATE POLICY "Public Access for testimonials bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'testimonials');

-- Create permissive policies for blogs bucket (allow all operations)
CREATE POLICY "Public Access for blogs bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'blogs');
