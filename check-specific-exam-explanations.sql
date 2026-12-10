-- Check explanations for the specific exam you're viewing
SELECT 
  eq.id as question_id,
  eq.question_number,
  LEFT(eq.question_text, 50) as question_preview,
  eak.correct_option,
  CASE 
    WHEN eak.explanation IS NULL THEN 'NULL'
    WHEN eak.explanation = '' THEN 'EMPTY STRING'
    ELSE LEFT(eak.explanation, 50)
  END as explanation_status,
  LENGTH(eak.explanation) as explanation_length
FROM exam_questions eq
LEFT JOIN exam_answer_keys eak ON eak.question_id = eq.id
WHERE eq.examination_id = '40d7a87a-c7fb-422d-877c-7271f725ac5a'
ORDER BY eq.question_number
LIMIT 20;

-- Count questions with/without explanations in this specific exam
SELECT 
  COUNT(*) as total_questions,
  COUNT(eak.explanation) as has_explanation,
  COUNT(*) - COUNT(eak.explanation) as no_explanation
FROM exam_questions eq
LEFT JOIN exam_answer_keys eak ON eak.question_id = eq.id
WHERE eq.examination_id = '40d7a87a-c7fb-422d-877c-7271f725ac5a';
