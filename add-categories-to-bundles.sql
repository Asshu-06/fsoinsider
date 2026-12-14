-- Add category_id and subcategory_id to exam_bundles table
ALTER TABLE exam_bundles 
ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES exam_categories(id),
ADD COLUMN IF NOT EXISTS subcategory_id UUID REFERENCES exam_subcategories(id);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_exam_bundles_category ON exam_bundles(category_id);
CREATE INDEX IF NOT EXISTS idx_exam_bundles_subcategory ON exam_bundles(subcategory_id);

-- Add comments for documentation
COMMENT ON COLUMN exam_bundles.category_id IS 'Main category for bundle (e.g., Exam Tests, Subject Tests)';
COMMENT ON COLUMN exam_bundles.subcategory_id IS 'Optional subcategory for bundle (e.g., Full Length Mocks)';
