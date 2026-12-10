-- Add sample explanations to questions in a specific exam
-- Replace the examination_id with your exam ID

-- Add placeholder explanations to all questions in this exam that don't have one
UPDATE exam_answer_keys
SET explanation = 'This is the correct answer. Detailed explanation will be added by the instructor.'
WHERE question_id IN (
  SELECT id 
  FROM exam_questions 
  WHERE examination_id = '40d7a87a-c7fb-422d-877c-7271f725ac5a'
)
AND (explanation IS NULL OR explanation = '');

-- Verify the update
SELECT 
  COUNT(*) as updated_questions
FROM exam_answer_keys eak
JOIN exam_questions eq ON eq.id = eak.question_id
WHERE eq.examination_id = '40d7a87a-c7fb-422d-877c-7271f725ac5a'
AND eak.explanation IS NOT NULL;
