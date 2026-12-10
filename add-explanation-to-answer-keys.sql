-- Add explanation column to exam_answer_keys table
-- This allows storing explanations for why an answer is correct

-- Add the explanation column
ALTER TABLE exam_answer_keys 
ADD COLUMN IF NOT EXISTS explanation TEXT;

-- Add a comment to document the purpose
COMMENT ON COLUMN exam_answer_keys.explanation IS 'Explanation of why this answer is correct - helps students learn';
