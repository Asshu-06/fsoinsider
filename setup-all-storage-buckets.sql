-- Setup all storage buckets for the application

-- 1. Create courses bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('courses', 'courses', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Create fssai bucket (used by FSSAI Updates page)
INSERT INTO storage.buckets (id, name, public)
VALUES ('fssai', 'fssai', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Create testimonials bucket (for testimonial images)
INSERT INTO storage.buckets (id, name, public)
VALUES ('testimonials', 'testimonials', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Create blogs bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('blogs', 'blogs', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for courses bucket
CREATE POLICY "Anyone can view course images" ON storage.objects FOR SELECT USING (bucket_id = 'courses');
CREATE POLICY "Authenticated users can upload course images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'courses' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update course images" ON storage.objects FOR UPDATE USING (bucket_id = 'courses' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete course images" ON storage.objects FOR DELETE USING (bucket_id = 'courses' AND auth.role() = 'authenticated');

-- Set up storage policies for fssai bucket
CREATE POLICY "Anyone can view fssai files" ON storage.objects FOR SELECT USING (bucket_id = 'fssai');
CREATE POLICY "Authenticated users can upload fssai files" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'fssai' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update fssai files" ON storage.objects FOR UPDATE USING (bucket_id = 'fssai' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete fssai files" ON storage.objects FOR DELETE USING (bucket_id = 'fssai' AND auth.role() = 'authenticated');

-- Set up storage policies for testimonials bucket
CREATE POLICY "Anyone can view testimonial images" ON storage.objects FOR SELECT USING (bucket_id = 'testimonials');
CREATE POLICY "Authenticated users can upload testimonial images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'testimonials' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update testimonial images" ON storage.objects FOR UPDATE USING (bucket_id = 'testimonials' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete testimonial images" ON storage.objects FOR DELETE USING (bucket_id = 'testimonials' AND auth.role() = 'authenticated');

-- Set up storage policies for blogs bucket
CREATE POLICY "Anyone can view blog images" ON storage.objects FOR SELECT USING (bucket_id = 'blogs');
CREATE POLICY "Authenticated users can upload blog images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'blogs' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update blog images" ON storage.objects FOR UPDATE USING (bucket_id = 'blogs' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete blog images" ON storage.objects FOR DELETE USING (bucket_id = 'blogs' AND auth.role() = 'authenticated');
