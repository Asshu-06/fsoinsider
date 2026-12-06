-- Add only the missing FSSAI storage bucket

-- Create fssai bucket (used by FSSAI Updates page for images and PDFs)
INSERT INTO storage.buckets (id, name, public)
VALUES ('fssai', 'fssai', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for fssai bucket only if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Anyone can view fssai files'
  ) THEN
    CREATE POLICY "Anyone can view fssai files" 
      ON storage.objects FOR SELECT 
      USING (bucket_id = 'fssai');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Authenticated users can upload fssai files'
  ) THEN
    CREATE POLICY "Authenticated users can upload fssai files" 
      ON storage.objects FOR INSERT 
      WITH CHECK (bucket_id = 'fssai' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Authenticated users can update fssai files'
  ) THEN
    CREATE POLICY "Authenticated users can update fssai files" 
      ON storage.objects FOR UPDATE 
      USING (bucket_id = 'fssai' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'objects' 
    AND policyname = 'Authenticated users can delete fssai files'
  ) THEN
    CREATE POLICY "Authenticated users can delete fssai files" 
      ON storage.objects FOR DELETE 
      USING (bucket_id = 'fssai' AND auth.role() = 'authenticated');
  END IF;
END $$;
