-- Enhancement SQL for Testbook-Style Performance Analytics
-- Run this after examination-schema.sql

-- Add subject and topic fields to questions for performance analysis
ALTER TABLE exam_questions 
ADD COLUMN IF NOT EXISTS subject VARCHAR(255),
ADD COLUMN IF NOT EXISTS topic VARCHAR(255);

-- Add rank and percentile fields to exam_results
ALTER TABLE exam_results
ADD COLUMN IF NOT EXISTS rank INTEGER,
ADD COLUMN IF NOT EXISTS percentile DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS average_time_per_question DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS negative_marks_deducted DECIMAL(10,2) DEFAULT 0;

-- Add time tracking to attempt answers
ALTER TABLE exam_attempt_answers
ADD COLUMN IF NOT EXISTS time_spent_seconds INTEGER DEFAULT 0;

-- Function to calculate rank and percentile for an attempt
-- This considers ONLY the best completed attempt per user for fair ranking
CREATE OR REPLACE FUNCTION calculate_rank_and_percentile(p_attempt_id UUID)
RETURNS void AS $$
DECLARE
  v_examination_id UUID;
  v_user_id UUID;
  v_marks_obtained DECIMAL(10,2);
  v_rank INTEGER;
  v_percentile DECIMAL(5,2);
  v_total_eligible_students INTEGER;
  v_students_below INTEGER;
BEGIN
  -- Get result details
  SELECT examination_id, user_id, total_marks_obtained
  INTO v_examination_id, v_user_id, v_marks_obtained
  FROM exam_results
  WHERE attempt_id = p_attempt_id;

  -- Calculate rank based on best attempt per user
  -- Rank = 1 + number of users with higher best scores
  WITH best_scores AS (
    SELECT 
      er.user_id,
      MAX(er.total_marks_obtained) as best_score
    FROM exam_results er
    JOIN exam_attempts ea ON ea.id = er.attempt_id
    WHERE er.examination_id = v_examination_id
      AND ea.status = 'completed'
    GROUP BY er.user_id
  )
  SELECT 
    1 + COUNT(CASE WHEN best_score > v_marks_obtained THEN 1 END)
  INTO v_rank
  FROM best_scores;

  -- Calculate percentile
  -- Percentile = (Number of students scoring below / Total students) * 100
  WITH best_scores AS (
    SELECT 
      er.user_id,
      MAX(er.total_marks_obtained) as best_score
    FROM exam_results er
    JOIN exam_attempts ea ON ea.id = er.attempt_id
    WHERE er.examination_id = v_examination_id
      AND ea.status = 'completed'
    GROUP BY er.user_id
  )
  SELECT 
    COUNT(*),
    COUNT(CASE WHEN best_score < v_marks_obtained THEN 1 END)
  INTO v_total_eligible_students, v_students_below
  FROM best_scores;

  IF v_total_eligible_students > 0 THEN
    v_percentile = (v_students_below::DECIMAL / v_total_eligible_students::DECIMAL) * 100;
  ELSE
    v_percentile = 0;
  END IF;

  -- Update the result with rank and percentile
  UPDATE exam_results
  SET 
    rank = v_rank,
    percentile = v_percentile
  WHERE attempt_id = p_attempt_id;
END;
$$ LANGUAGE plpgsql;

-- Update the calculate_exam_results function to include new metrics
CREATE OR REPLACE FUNCTION calculate_exam_results(p_attempt_id UUID)
RETURNS void AS $$
DECLARE
  v_examination_id UUID;
  v_user_id UUID;
  v_total_questions INTEGER;
  v_attempted_questions INTEGER;
  v_correct_answers INTEGER;
  v_incorrect_answers INTEGER;
  v_unanswered_questions INTEGER;
  v_total_marks_obtained DECIMAL(10,2);
  v_total_marks DECIMAL(10,2);
  v_percentage DECIMAL(5,2);
  v_accuracy DECIMAL(5,2);
  v_time_taken_seconds INTEGER;
  v_pass_status BOOLEAN;
  v_passing_marks INTEGER;
  v_avg_time_per_question DECIMAL(10,2);
  v_negative_marks_deducted DECIMAL(10,2);
BEGIN
  -- Get attempt details
  SELECT examination_id, user_id, time_spent_seconds
  INTO v_examination_id, v_user_id, v_time_taken_seconds
  FROM exam_attempts
  WHERE id = p_attempt_id;

  -- Calculate statistics
  SELECT 
    COUNT(*) as total_questions,
    COUNT(CASE WHEN selected_option IS NOT NULL THEN 1 END) as attempted_questions,
    COUNT(CASE WHEN is_correct = true THEN 1 END) as correct_answers,
    COUNT(CASE WHEN is_correct = false THEN 1 END) as incorrect_answers,
    COUNT(CASE WHEN selected_option IS NULL THEN 1 END) as unanswered_questions,
    COALESCE(SUM(marks_obtained), 0) as total_marks_obtained,
    COALESCE(SUM(CASE WHEN marks_obtained < 0 THEN ABS(marks_obtained) ELSE 0 END), 0) as negative_marks_deducted
  INTO v_total_questions, v_attempted_questions, v_correct_answers, 
       v_incorrect_answers, v_unanswered_questions, v_total_marks_obtained, v_negative_marks_deducted
  FROM exam_attempt_answers
  WHERE attempt_id = p_attempt_id;

  -- Get total marks and passing marks
  SELECT total_marks, passing_marks
  INTO v_total_marks, v_passing_marks
  FROM examinations
  WHERE id = v_examination_id;

  -- Calculate percentage and accuracy
  v_percentage = (v_total_marks_obtained / v_total_marks) * 100;
  
  IF v_attempted_questions > 0 THEN
    v_accuracy = (v_correct_answers::DECIMAL / v_attempted_questions::DECIMAL) * 100;
  ELSE
    v_accuracy = 0;
  END IF;

  -- Calculate average time per question
  IF v_total_questions > 0 THEN
    v_avg_time_per_question = v_time_taken_seconds::DECIMAL / v_total_questions::DECIMAL;
  ELSE
    v_avg_time_per_question = 0;
  END IF;

  -- Determine pass/fail status
  IF v_passing_marks IS NOT NULL THEN
    v_pass_status = v_total_marks_obtained >= v_passing_marks;
  ELSE
    v_pass_status = NULL;
  END IF;

  -- Insert or update result
  INSERT INTO exam_results (
    attempt_id, examination_id, user_id, total_questions, attempted_questions,
    correct_answers, incorrect_answers, unanswered_questions, total_marks_obtained,
    total_marks, percentage, accuracy, time_taken_seconds, pass_status,
    average_time_per_question, negative_marks_deducted
  ) VALUES (
    p_attempt_id, v_examination_id, v_user_id, v_total_questions, v_attempted_questions,
    v_correct_answers, v_incorrect_answers, v_unanswered_questions, v_total_marks_obtained,
    v_total_marks, v_percentage, v_accuracy, v_time_taken_seconds, v_pass_status,
    v_avg_time_per_question, v_negative_marks_deducted
  )
  ON CONFLICT (attempt_id) DO UPDATE SET
    total_questions = EXCLUDED.total_questions,
    attempted_questions = EXCLUDED.attempted_questions,
    correct_answers = EXCLUDED.correct_answers,
    incorrect_answers = EXCLUDED.incorrect_answers,
    unanswered_questions = EXCLUDED.unanswered_questions,
    total_marks_obtained = EXCLUDED.total_marks_obtained,
    total_marks = EXCLUDED.total_marks,
    percentage = EXCLUDED.percentage,
    accuracy = EXCLUDED.accuracy,
    time_taken_seconds = EXCLUDED.time_taken_seconds,
    pass_status = EXCLUDED.pass_status,
    average_time_per_question = EXCLUDED.average_time_per_question,
    negative_marks_deducted = EXCLUDED.negative_marks_deducted;

  -- Calculate rank and percentile
  PERFORM calculate_rank_and_percentile(p_attempt_id);
END;
$$ LANGUAGE plpgsql;

-- Function to get performance statistics for an examination
CREATE OR REPLACE FUNCTION get_exam_performance_stats(p_examination_id UUID)
RETURNS TABLE (
  avg_score DECIMAL(10,2),
  highest_score DECIMAL(10,2),
  lowest_score DECIMAL(10,2),
  avg_percentage DECIMAL(5,2),
  total_attempts INTEGER,
  unique_students INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH best_attempts AS (
    SELECT DISTINCT ON (er.user_id)
      er.user_id,
      er.total_marks_obtained,
      er.percentage
    FROM exam_results er
    JOIN exam_attempts ea ON ea.id = er.attempt_id
    WHERE er.examination_id = p_examination_id
      AND ea.status = 'completed'
    ORDER BY er.user_id, er.total_marks_obtained DESC
  )
  SELECT
    COALESCE(AVG(total_marks_obtained), 0)::DECIMAL(10,2) as avg_score,
    COALESCE(MAX(total_marks_obtained), 0)::DECIMAL(10,2) as highest_score,
    COALESCE(MIN(total_marks_obtained), 0)::DECIMAL(10,2) as lowest_score,
    COALESCE(AVG(percentage), 0)::DECIMAL(5,2) as avg_percentage,
    (SELECT COUNT(*) FROM exam_results WHERE examination_id = p_examination_id)::INTEGER as total_attempts,
    COUNT(DISTINCT user_id)::INTEGER as unique_students
  FROM best_attempts;
END;
$$ LANGUAGE plpgsql;

-- Function to get subject-wise performance for an attempt
CREATE OR REPLACE FUNCTION get_subject_wise_performance(p_attempt_id UUID)
RETURNS TABLE (
  subject VARCHAR(255),
  total_questions INTEGER,
  correct_answers INTEGER,
  incorrect_answers INTEGER,
  unanswered INTEGER,
  marks_obtained DECIMAL(10,2),
  accuracy DECIMAL(5,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(eq.subject, 'General') as subject,
    COUNT(*)::INTEGER as total_questions,
    COUNT(CASE WHEN eaa.is_correct = true THEN 1 END)::INTEGER as correct_answers,
    COUNT(CASE WHEN eaa.is_correct = false THEN 1 END)::INTEGER as incorrect_answers,
    COUNT(CASE WHEN eaa.selected_option IS NULL THEN 1 END)::INTEGER as unanswered,
    COALESCE(SUM(eaa.marks_obtained), 0)::DECIMAL(10,2) as marks_obtained,
    CASE 
      WHEN COUNT(CASE WHEN eaa.selected_option IS NOT NULL THEN 1 END) > 0 
      THEN (COUNT(CASE WHEN eaa.is_correct = true THEN 1 END)::DECIMAL / 
            COUNT(CASE WHEN eaa.selected_option IS NOT NULL THEN 1 END)::DECIMAL * 100)
      ELSE 0 
    END::DECIMAL(5,2) as accuracy
  FROM exam_attempt_answers eaa
  JOIN exam_questions eq ON eq.id = eaa.question_id
  WHERE eaa.attempt_id = p_attempt_id
  GROUP BY eq.subject
  ORDER BY marks_obtained DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get topic-wise performance for an attempt
CREATE OR REPLACE FUNCTION get_topic_wise_performance(p_attempt_id UUID)
RETURNS TABLE (
  subject VARCHAR(255),
  topic VARCHAR(255),
  total_questions INTEGER,
  correct_answers INTEGER,
  incorrect_answers INTEGER,
  marks_obtained DECIMAL(10,2),
  accuracy DECIMAL(5,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(eq.subject, 'General') as subject,
    COALESCE(eq.topic, 'General') as topic,
    COUNT(*)::INTEGER as total_questions,
    COUNT(CASE WHEN eaa.is_correct = true THEN 1 END)::INTEGER as correct_answers,
    COUNT(CASE WHEN eaa.is_correct = false THEN 1 END)::INTEGER as incorrect_answers,
    COALESCE(SUM(eaa.marks_obtained), 0)::DECIMAL(10,2) as marks_obtained,
    CASE 
      WHEN COUNT(CASE WHEN eaa.selected_option IS NOT NULL THEN 1 END) > 0 
      THEN (COUNT(CASE WHEN eaa.is_correct = true THEN 1 END)::DECIMAL / 
            COUNT(CASE WHEN eaa.selected_option IS NOT NULL THEN 1 END)::DECIMAL * 100)
      ELSE 0 
    END::DECIMAL(5,2) as accuracy
  FROM exam_attempt_answers eaa
  JOIN exam_questions eq ON eq.id = eaa.question_id
  WHERE eaa.attempt_id = p_attempt_id
  GROUP BY eq.subject, eq.topic
  ORDER BY subject, marks_obtained DESC;
END;
$$ LANGUAGE plpgsql;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_exam_questions_subject ON exam_questions(subject);
CREATE INDEX IF NOT EXISTS idx_exam_questions_topic ON exam_questions(topic);
CREATE INDEX IF NOT EXISTS idx_exam_results_rank ON exam_results(examination_id, rank);
CREATE INDEX IF NOT EXISTS idx_exam_results_percentile ON exam_results(examination_id, percentile);

COMMENT ON FUNCTION calculate_rank_and_percentile IS 'Calculates rank and percentile based on best attempt per user for fair competitive ranking';
COMMENT ON FUNCTION get_exam_performance_stats IS 'Returns aggregated performance statistics for an examination';
COMMENT ON FUNCTION get_subject_wise_performance IS 'Returns subject-wise breakdown of performance for a specific attempt';
COMMENT ON FUNCTION get_topic_wise_performance IS 'Returns topic-wise breakdown of performance for a specific attempt';
