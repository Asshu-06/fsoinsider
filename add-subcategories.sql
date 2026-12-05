-- Add Sub-Categories Table for Examinations
-- VERSION: WITHOUT RLS (For Development)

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

-- Grant permissions (for development - NO RLS)
GRANT ALL ON exam_subcategories TO anon, authenticated;

-- Disable RLS for development
ALTER TABLE exam_subcategories DISABLE ROW LEVEL SECURITY;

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

COMMENT ON TABLE exam_subcategories IS 'Sub-categories for examination categories (NO RLS - Development)';
COMMENT ON COLUMN examinations.subcategory_id IS 'Optional subcategory for more specific classification';
