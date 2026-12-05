-- Add Sub-Categories Table for Examinations
-- VERSION: WITH RLS (For Production)

-- Create exam_subcategories table
CREATE TABLE IF NOT EXISTS exam_subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES exam_categories(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(category_id, name)
);

-- Add subcategory_id to examinations table
ALTER TABLE examinations 
ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES exam_subcategories(id) ON DELETE SET NULL;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_exam_subcategories_category_id ON exam_subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_examinations_subcategory_id ON examinations(subcategory_id);

-- Enable Row Level Security
ALTER TABLE exam_subcategories ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Public can view subcategories" ON exam_subcategories;
DROP POLICY IF EXISTS "Admins can insert subcategories" ON exam_subcategories;
DROP POLICY IF EXISTS "Admins can update subcategories" ON exam_subcategories;
DROP POLICY IF EXISTS "Admins can delete subcategories" ON exam_subcategories;

-- RLS Policies for exam_subcategories

-- 1. Everyone can view subcategories (for public examination browsing)
CREATE POLICY "Public can view subcategories"
  ON exam_subcategories
  FOR SELECT
  TO public
  USING (true);

-- 2. Only admins can insert subcategories
CREATE POLICY "Admins can insert subcategories"
  ON exam_subcategories
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- 3. Only admins can update subcategories
CREATE POLICY "Admins can update subcategories"
  ON exam_subcategories
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- 4. Only admins can delete subcategories
CREATE POLICY "Admins can delete subcategories"
  ON exam_subcategories
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Grant basic permissions (RLS policies will control actual access)
GRANT SELECT ON exam_subcategories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON exam_subcategories TO authenticated;

-- Insert some sample subcategories (optional - you can delete these)
-- For Food Safety category
INSERT INTO exam_subcategories (category_id, name, description)
SELECT id, 'Food Handlers Training', 'Basic food safety for handlers'
FROM exam_categories WHERE name = 'Food Safety'
ON CONFLICT DO NOTHING;

INSERT INTO exam_subcategories (category_id, name, description)
SELECT id, 'HACCP Certification', 'Hazard Analysis Critical Control Points'
FROM exam_categories WHERE name = 'Food Safety'
ON CONFLICT DO NOTHING;

INSERT INTO exam_subcategories (category_id, name, description)
SELECT id, 'Food Hygiene', 'General food hygiene practices'
FROM exam_categories WHERE name = 'Food Safety'
ON CONFLICT DO NOTHING;

COMMENT ON TABLE exam_subcategories IS 'Sub-categories for examination categories (WITH RLS - Production)';
COMMENT ON COLUMN examinations.subcategory_id IS 'Optional subcategory for more specific classification';

-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'exam_subcategories';
