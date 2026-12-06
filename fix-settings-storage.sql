-- Fix Website Settings Storage Bucket

-- Create settings storage bucket for logo and founder images
INSERT INTO storage.buckets (id, name, public)
VALUES ('settings', 'settings', true)
ON CONFLICT (id) DO NOTHING;

-- Grant full permissions for development
CREATE POLICY "Public Access for settings bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'settings');
