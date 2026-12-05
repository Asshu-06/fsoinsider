-- Examination Module Database Schema
-- Drop existing tables if they exist (for clean installation)
DROP TABLE IF EXISTS exam_attempt_answers CASCADE;
DROP TABLE IF EXISTS exam_results CASCADE;
DROP TABLE IF EXISTS exam_attempts CASCADE;
DROP TABLE IF EXISTS exam_answer_keys CASCADE;
DROP TABLE IF EXISTS exam_question_options CASCADE;
DROP TABLE IF EXISTS exam_questions CASCADE;
DROP TABLE IF EXISTS exam_import_files CASCADE;
DROP TABLE IF EXISTS examinations CASCADE;
DROP TABLE IF EXISTS exam_categories CASCADE;

-- Exam Categories Table
CREATE TABLE exam_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Examinations Table
CREATE TABLE examinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES exam_categories(id) ON DELETE SET NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  instructions TEXT,
  duration_minutes INTEGER NOT NULL,
  total_marks INTEGER NOT NULL,
  marks_per_question DECIMAL(5,2) NOT NULL,
  negative_marks DECIMAL(5,2) DEFAULT 0,
  passing_marks INTEGER,
  max_attempts INTEGER DEFAULT 1,
  is_free BOOLEAN DEFAULT true,
  price DECIMAL(10,2) DEFAULT 0,
  published BOOLEAN DEFAULT false,
  archived BOOLEAN DEFAULT false,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exam Import Files Table
CREATE TABLE exam_import_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID REFERENCES examinations(id) ON DELETE CASCADE,
  file_name VARCHAR(500) NOT NULL,
  file_url TEXT NOT NULL,
  file_type VARCHAR(50) NOT NULL,
  file_size INTEGER,
  import_status VARCHAR(50) DEFAULT 'pending',
  questions_extracted INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exam Questions Table
CREATE TABLE exam_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  explanation TEXT,
  marks DECIMAL(5,2) NOT NULL,
  display_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(examination_id, question_number)
);

-- Exam Question Options Table
CREATE TABLE exam_question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
  option_key CHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  display_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(question_id, option_key)
);

-- Exam Answer Keys Table
CREATE TABLE exam_answer_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE UNIQUE,
  correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exam Attempts Table
CREATE TABLE exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL,
  status VARCHAR(50) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned', 'expired')),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  time_spent_seconds INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(examination_id, user_id, attempt_number)
);

-- Exam Attempt Answers Table
CREATE TABLE exam_attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
  selected_option CHAR(1) CHECK (selected_option IN ('A', 'B', 'C', 'D')),
  is_correct BOOLEAN,
  marks_obtained DECIMAL(5,2) DEFAULT 0,
  is_marked_for_review BOOLEAN DEFAULT false,
  answered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(attempt_id, question_id)
);

-- Exam Results Table
CREATE TABLE exam_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE UNIQUE,
  examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_questions INTEGER NOT NULL,
  attempted_questions INTEGER NOT NULL,
  correct_answers INTEGER NOT NULL,
  incorrect_answers INTEGER NOT NULL,
  unanswered_questions INTEGER NOT NULL,
  total_marks_obtained DECIMAL(10,2) NOT NULL,
  total_marks DECIMAL(10,2) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  accuracy DECIMAL(5,2),
  time_taken_seconds INTEGER NOT NULL,
  pass_status BOOLEAN,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_examinations_category ON examinations(category_id);
CREATE INDEX idx_examinations_published ON examinations(published);
CREATE INDEX idx_examinations_created_by ON examinations(created_by);
CREATE INDEX idx_exam_questions_examination ON exam_questions(examination_id);
CREATE INDEX idx_exam_question_options_question ON exam_question_options(question_id);
CREATE INDEX idx_exam_answer_keys_question ON exam_answer_keys(question_id);
CREATE INDEX idx_exam_attempts_examination ON exam_attempts(examination_id);
CREATE INDEX idx_exam_attempts_user ON exam_attempts(user_id);
CREATE INDEX idx_exam_attempts_status ON exam_attempts(status);
CREATE INDEX idx_exam_attempt_answers_attempt ON exam_attempt_answers(attempt_id);
CREATE INDEX idx_exam_attempt_answers_question ON exam_attempt_answers(question_id);
CREATE INDEX idx_exam_results_examination ON exam_results(examination_id);
CREATE INDEX idx_exam_results_user ON exam_results(user_id);

-- Row Level Security Policies

-- Exam Categories
ALTER TABLE exam_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view exam categories" ON exam_categories FOR SELECT USING (true);
CREATE POLICY "Only admins can manage exam categories" ON exam_categories FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Examinations
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published examinations" ON examinations FOR SELECT USING (published = true OR archived = false);
CREATE POLICY "Admins can view all examinations" ON examinations FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Only admins can manage examinations" ON examinations FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Questions
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view questions of published exams they're attempting" ON exam_questions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM examinations WHERE id = exam_questions.examination_id AND published = true
  )
);
CREATE POLICY "Admins can manage all exam questions" ON exam_questions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Question Options
ALTER TABLE exam_question_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view options of questions they can access" ON exam_question_options FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM exam_questions eq
    JOIN examinations e ON e.id = eq.examination_id
    WHERE eq.id = exam_question_options.question_id AND e.published = true
  )
);
CREATE POLICY "Admins can manage all question options" ON exam_question_options FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Answer Keys (Critical - Users should NOT see correct answers during exam)
ALTER TABLE exam_answer_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only admins can view answer keys" ON exam_answer_keys FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Only admins can manage answer keys" ON exam_answer_keys FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Attempts
ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own attempts" ON exam_attempts FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create their own attempts" ON exam_attempts FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own attempts" ON exam_attempts FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Admins can view all attempts" ON exam_attempts FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Attempt Answers
ALTER TABLE exam_attempt_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own attempt answers" ON exam_attempt_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM exam_attempts WHERE id = exam_attempt_answers.attempt_id AND user_id = auth.uid())
);
CREATE POLICY "Users can insert their own attempt answers" ON exam_attempt_answers FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM exam_attempts WHERE id = exam_attempt_answers.attempt_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update their own attempt answers" ON exam_attempt_answers FOR UPDATE USING (
  EXISTS (SELECT 1 FROM exam_attempts WHERE id = exam_attempt_answers.attempt_id AND user_id = auth.uid())
);
CREATE POLICY "Admins can view all attempt answers" ON exam_attempt_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Results
ALTER TABLE exam_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own results" ON exam_results FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "System can insert results" ON exam_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view all results" ON exam_results FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Import Files
ALTER TABLE exam_import_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only admins can manage import files" ON exam_import_files FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Storage Buckets
-- Create storage bucket for examination files
INSERT INTO storage.buckets (id, name, public) VALUES ('examinations', 'examinations', false);

-- Storage policies for examinations bucket
CREATE POLICY "Admins can upload examination files" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'examinations' AND
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Admins can view examination files" ON storage.objects FOR SELECT USING (
  bucket_id = 'examinations' AND
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Admins can delete examination files" ON storage.objects FOR DELETE USING (
  bucket_id = 'examinations' AND
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Trigger functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_exam_categories_updated_at BEFORE UPDATE ON exam_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_examinations_updated_at BEFORE UPDATE ON examinations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_questions_updated_at BEFORE UPDATE ON exam_questions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_attempt_answers_updated_at BEFORE UPDATE ON exam_attempt_answers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to get user's attempt count for an examination
CREATE OR REPLACE FUNCTION get_user_attempt_count(exam_id UUID, uid UUID)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER FROM exam_attempts
  WHERE examination_id = exam_id AND user_id = uid AND status = 'completed';
$$ LANGUAGE SQL STABLE;

-- Function to calculate exam results (called after submission)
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
    COALESCE(SUM(marks_obtained), 0) as total_marks_obtained
  INTO v_total_questions, v_attempted_questions, v_correct_answers, 
       v_incorrect_answers, v_unanswered_questions, v_total_marks_obtained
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

  -- Determine pass/fail status
  IF v_passing_marks IS NOT NULL THEN
    v_pass_status = v_total_marks_obtained >= v_passing_marks;
  ELSE
    v_pass_status = NULL;
  END IF;

  -- Insert result
  INSERT INTO exam_results (
    attempt_id, examination_id, user_id, total_questions, attempted_questions,
    correct_answers, incorrect_answers, unanswered_questions, total_marks_obtained,
    total_marks, percentage, accuracy, time_taken_seconds, pass_status
  ) VALUES (
    p_attempt_id, v_examination_id, v_user_id, v_total_questions, v_attempted_questions,
    v_correct_answers, v_incorrect_answers, v_unanswered_questions, v_total_marks_obtained,
    v_total_marks, v_percentage, v_accuracy, v_time_taken_seconds, v_pass_status
  );
END;
$$ LANGUAGE plpgsql;

-- Insert sample exam category
INSERT INTO exam_categories (name, description) VALUES
('General Knowledge', 'General knowledge and current affairs'),
('Food Safety', 'Food safety and FSO related topics'),
('Science', 'General science and aptitude');
