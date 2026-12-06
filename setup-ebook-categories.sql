-- Create ebook_categories table
CREATE TABLE IF NOT EXISTS ebook_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  meta_title VARCHAR(255),
  meta_keywords TEXT,
  meta_description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add new columns to ebooks table
ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES ebook_categories(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS featured_image_url TEXT,
ADD COLUMN IF NOT EXISTS gallery JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS file_size VARCHAR(50),
ADD COLUMN IF NOT EXISTS pages INTEGER,
ADD COLUMN IF NOT EXISTS language VARCHAR(50) DEFAULT 'English',
ADD COLUMN IF NOT EXISTS original_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS sale_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS short_description TEXT,
ADD COLUMN IF NOT EXISTS meta_title VARCHAR(255),
ADD COLUMN IF NOT EXISTS meta_keywords TEXT,
ADD COLUMN IF NOT EXISTS meta_description TEXT,
ADD COLUMN IF NOT EXISTS faq JSONB DEFAULT '[]';

-- Enable RLS on ebook_categories
ALTER TABLE ebook_categories ENABLE ROW LEVEL SECURITY;

-- Create policies for ebook_categories
DROP POLICY IF EXISTS "Allow public read access to ebook_categories" ON ebook_categories;
CREATE POLICY "Allow public read access to ebook_categories"
  ON ebook_categories FOR SELECT
  TO public
  USING (true);

DROP POLICY IF EXISTS "Allow authenticated users to insert ebook_categories" ON ebook_categories;
CREATE POLICY "Allow authenticated users to insert ebook_categories"
  ON ebook_categories FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated users to update ebook_categories" ON ebook_categories;
CREATE POLICY "Allow authenticated users to update ebook_categories"
  ON ebook_categories FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated users to delete ebook_categories" ON ebook_categories;
CREATE POLICY "Allow authenticated users to delete ebook_categories"
  ON ebook_categories FOR DELETE
  TO authenticated
  USING (true);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_ebooks_category_id ON ebooks(category_id);
CREATE INDEX IF NOT EXISTS idx_ebook_categories_name ON ebook_categories(name);

-- Update existing ebooks price column if needed (rename price to sale_price logic)
-- Note: Run this only if you want to migrate existing price data
-- UPDATE ebooks SET sale_price = price WHERE sale_price IS NULL;
