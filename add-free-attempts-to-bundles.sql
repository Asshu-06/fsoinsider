-- Add free attempts feature to exam bundles
-- This allows admin to offer free attempts for specific exams in bundles

-- Add free_attempts column to exam_bundles table
ALTER TABLE exam_bundles 
ADD COLUMN IF NOT EXISTS free_attempts INTEGER DEFAULT 0;

-- Add free_exam_ids column to store which exams are free (array of exam IDs)
ALTER TABLE exam_bundles 
ADD COLUMN IF NOT EXISTS free_exam_ids UUID[] DEFAULT '{}';

-- Add comments for documentation
COMMENT ON COLUMN exam_bundles.free_attempts IS 'Number of free attempts allowed per exam in this bundle (0, 1, or 2)';
COMMENT ON COLUMN exam_bundles.free_exam_ids IS 'Array of examination IDs that are free in this bundle';

-- Update existing bundles to have 0 free attempts by default
UPDATE exam_bundles 
SET free_attempts = 0, free_exam_ids = '{}' 
WHERE free_attempts IS NULL;
