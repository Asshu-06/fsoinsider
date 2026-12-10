-- Find and fix questions with missing answer keys

-- Step 1: Find questions without answer keys
SELECT 
  eq.id as question_id,
  eq.examination_id,
  eq.question_number,
  eq.question_text,
  e.title as exam_title,
  CASE 
    WHEN eak.id IS NULL THEN 'MISSING'
    ELSE 'EXISTS'
  END as answer_key_status
FROM exam_questions eq
LEFT JOIN exam_answer_keys eak ON eak.question_id = eq.id
LEFT JOIN examinations e ON e.id = eq.examination_id
WHERE eak.id IS NULL
ORDER BY e.title, eq.question_number;

-- Step 2: Count how many are missing
SELECT 
  COUNT(*) as total_questions_missing_answers
FROM exam_questions eq
LEFT JOIN exam_answer_keys eak ON eak.question_id = eq.id
WHERE eak.id IS NULL;

-- Step 3: Create default answer keys for missing ones (set to 'A' as default)
-- WARNING: This sets all missing answers to 'A' - you'll need to edit them manually
INSERT INTO exam_answer_keys (question_id, correct_option)
SELECT 
  eq.id,
  'A' as correct_option
FROM exam_questions eq
LEFT JOIN exam_answer_keys eak ON eak.question_id = eq.id
WHERE eak.id IS NULL
ON CONFLICT (question_id) DO NOTHING;

-- Step 4: Verify all questions now have answer keys
SELECT 
  COUNT(*) as questions_still_missing_answers
FROM exam_questions eq
LEFT JOIN exam_answer_keys eak ON eak.question_id = eq.id
WHERE eak.id IS NULL;

-- Step 5: Show exams with questions that have default 'A' answers (need manual review)
SELECT 
  e.id as exam_id,
  e.title as exam_title,
  COUNT(*) as questions_with_default_a_answer
FROM examinations e
JOIN exam_questions eq ON eq.examination_id = e.id
JOIN exam_answer_keys eak ON eak.question_id = eq.id
WHERE eak.correct_option = 'A'
GROUP BY e.id, e.title
ORDER BY questions_with_default_a_answer DESC;
