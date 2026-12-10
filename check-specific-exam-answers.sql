-- Check answer keys for the examination ID from the URL
-- Replace 1816facb-0fa0-45ea-a95c-b7ea298665 with actual ID from URL

-- First, get the examination details
SELECT 
  id,
  title,
  (SELECT COUNT(*) FROM exam_questions WHERE examination_id = examinations.id) as total_questions,
  (SELECT COUNT(*) FROM exam_questions eq 
   WHERE eq.examination_id = examinations.id 
   AND EXISTS (SELECT 1 FROM exam_answer_keys WHERE question_id = eq.id)) as questions_with_answers,
  (SELECT COUNT(*) FROM exam_questions eq 
   WHERE eq.examination_id = examinations.id 
   AND NOT EXISTS (SELECT 1 FROM exam_answer_keys WHERE question_id = eq.id)) as missing_answers
FROM examinations
WHERE id = '1816facb-0fa0-45ea-a95c-b7ea29866567'::uuid;

-- Get list of questions missing answer keys
SELECT 
  q.id,
  q.question_number,
  LEFT(q.question_text, 100) as question_preview,
  CASE 
    WHEN ak.id IS NULL THEN 'MISSING ANSWER KEY'
    ELSE ak.correct_option
  END as answer_status
FROM exam_questions q
LEFT JOIN exam_answer_keys ak ON ak.question_id = q.id
WHERE q.examination_id = '1816facb-0fa0-45ea-a95c-b7ea29866567'::uuid
ORDER BY q.question_number;

-- Fix: Add missing answer keys (you'll need to know the correct answers)
-- This creates answer keys with 'A' as default - UPDATE THESE WITH CORRECT ANSWERS!
/*
INSERT INTO exam_answer_keys (question_id, correct_option)
SELECT 
  q.id,
  'A' -- CHANGE THIS TO CORRECT ANSWER
FROM exam_questions q
WHERE q.examination_id = '1816facb-0fa0-45ea-a95c-b7ea29866567'::uuid
AND NOT EXISTS (SELECT 1 FROM exam_answer_keys WHERE question_id = q.id);
*/
