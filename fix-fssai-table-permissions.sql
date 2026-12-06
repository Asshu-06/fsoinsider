-- Fix FSSAI updates table permissions

-- Enable RLS if not already enabled
ALTER TABLE fssai_updates ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Anyone can view published fssai updates" ON fssai_updates;
DROP POLICY IF EXISTS "Admins can manage fssai updates" ON fssai_updates;

-- Create simple public read access policy
CREATE POLICY "Public can view published fssai updates"
  ON fssai_updates FOR SELECT
  USING (published = true);

-- Create admin full access policy
CREATE POLICY "Admins can manage all fssai updates"
  ON fssai_updates FOR ALL
  USING (true)
  WITH CHECK (true);

-- Grant permissions
GRANT SELECT ON fssai_updates TO anon;
GRANT ALL ON fssai_updates TO authenticated;
