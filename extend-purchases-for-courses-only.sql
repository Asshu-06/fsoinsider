-- Extend purchases table to support courses (without bundles)

-- Step 1: Make ebook_id nullable
ALTER TABLE purchases 
  ALTER COLUMN ebook_id DROP NOT NULL;

-- Step 2: Add course_id column and purchase_type
ALTER TABLE purchases 
  ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS purchase_type VARCHAR(20) DEFAULT 'ebook';

-- Step 3: Drop the old unique constraint
ALTER TABLE purchases 
  DROP CONSTRAINT IF EXISTS purchases_user_id_ebook_id_key;

-- Step 4: Add check constraint to ensure exactly one item type is set
ALTER TABLE purchases
  DROP CONSTRAINT IF EXISTS check_one_item_type;
  
ALTER TABLE purchases
  ADD CONSTRAINT check_one_item_type CHECK (
    (ebook_id IS NOT NULL AND course_id IS NULL) OR
    (ebook_id IS NULL AND course_id IS NOT NULL)
  );

-- Step 5: Create unique constraints for each purchase type
DROP INDEX IF EXISTS idx_unique_ebook_purchase;
CREATE UNIQUE INDEX idx_unique_ebook_purchase 
  ON purchases(user_id, ebook_id) 
  WHERE ebook_id IS NOT NULL;

DROP INDEX IF EXISTS idx_unique_course_purchase;
CREATE UNIQUE INDEX idx_unique_course_purchase 
  ON purchases(user_id, course_id) 
  WHERE course_id IS NOT NULL;

-- Step 6: Create indexes for new column
CREATE INDEX IF NOT EXISTS idx_purchases_course_id ON purchases(course_id) WHERE course_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_purchases_type ON purchases(purchase_type);

-- Step 7: Grant permissions for courses table (if not already granted)
GRANT SELECT ON courses TO authenticated, anon;

-- Done! The purchases table now supports both ebooks and courses
