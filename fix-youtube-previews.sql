-- Fix YouTube Previews Table and Permissions

-- Ensure the table exists with correct structure
CREATE TABLE IF NOT EXISTS youtube_previews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  description TEXT,
  published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Grant full permissions for development
GRANT ALL ON public.youtube_previews TO anon, authenticated, service_role;

-- Disable RLS for development
ALTER TABLE youtube_previews DISABLE ROW LEVEL SECURITY;

-- Create updated_at trigger if not exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_youtube_previews_updated_at ON youtube_previews;
CREATE TRIGGER update_youtube_previews_updated_at 
  BEFORE UPDATE ON youtube_previews
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_youtube_previews_published ON youtube_previews(published);
CREATE INDEX IF NOT EXISTS idx_youtube_previews_created_at ON youtube_previews(created_at DESC);
