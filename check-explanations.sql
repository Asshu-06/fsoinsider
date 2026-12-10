-- Check if explanation column exists and view sample data

-- 1. Check table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'exam_answer_keys'
ORDER BY ordinal_position;

-- 2. Check if any explanations exist
SELECT 
  eak.id,
  eak.question_id,
  eak.correct_option,
  eak.explanation,
  eq.question_text
FROM exam_answer_keys eak
JOIN exam_questions eq ON eq.id = eak.question_id
WHERE eak.explanation IS NOT NULL
LIMIT 10;

-- 3. Count records with and without explanations
SELECT 
  COUNT(*) as total_records,
  COUNT(explanation) as records_with_explanation,
  COUNT(*) - COUNT(explanation) as records_without_explanation
FROM exam_answer_keys;
