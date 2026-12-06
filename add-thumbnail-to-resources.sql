-- Add thumbnail_url column to free_resources table

ALTER TABLE free_resources 
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'free_resources' 
ORDER BY ordinal_position;
