-- COMPLETE EXAMINATION SYSTEM SETUP
-- Run this script in Supabase SQL Editor to set up the examination system

-- ============================================
-- STEP 1: CREATE EXAM TABLES (IF NOT EXISTS)
-- ============================================

-- Exam Categories Table
CREATE TABLE IF NOT EXISTS exam_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Examinations Table
CREATE TABLE IF NOT EXISTS examinations (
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
CREATE TABLE IF NOT EXISTS exam_import_files (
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
CREATE TABLE IF NOT EXISTS exam_questions (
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
CREATE TABLE IF NOT EXISTS exam_question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
  option_key CHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  display_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(question_id, option_key)
);

-- Exam Answer Keys Table
CREATE TABLE IF NOT EXISTS exam_answer_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE UNIQUE,
  correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Exam Attempts Table
CREATE TABLE IF NOT EXISTS exam_attempts (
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
CREATE TABLE IF NOT EXISTS exam_attempt_answers (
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
CREATE TABLE IF NOT EXISTS exam_results (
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

-- ============================================
-- STEP 2: CREATE INDEXES (IF NOT EXISTS)
-- ============================================

CREATE INDEX IF NOT EXISTS idx_examinations_category ON examinations(category_id);
CREATE INDEX IF NOT EXISTS idx_examinations_published ON examinations(published);
CREATE INDEX IF NOT EXISTS idx_examinations_created_by ON examinations(created_by);
CREATE INDEX IF NOT EXISTS idx_exam_questions_examination ON exam_questions(examination_id);
CREATE INDEX IF NOT EXISTS idx_exam_question_options_question ON exam_question_options(question_id);
CREATE INDEX IF NOT EXISTS idx_exam_answer_keys_question ON exam_answer_keys(question_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_examination ON exam_attempts(examination_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_user ON exam_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_status ON exam_attempts(status);
CREATE INDEX IF NOT EXISTS idx_exam_attempt_answers_attempt ON exam_attempt_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempt_answers_question ON exam_attempt_answers(question_id);
CREATE INDEX IF NOT EXISTS idx_exam_results_examination ON exam_results(examination_id);
CREATE INDEX IF NOT EXISTS idx_exam_results_user ON exam_results(user_id);

-- ============================================
-- STEP 3: GRANT ALL PERMISSIONS FOR DEVELOPMENT
-- ============================================

GRANT ALL ON public.exam_categories TO anon, authenticated, service_role;
GRANT ALL ON public.examinations TO anon, authenticated, service_role;
GRANT ALL ON public.exam_questions TO anon, authenticated, service_role;
GRANT ALL ON public.exam_question_options TO anon, authenticated, service_role;
GRANT ALL ON public.exam_answer_keys TO anon, authenticated, service_role;
GRANT ALL ON public.exam_attempts TO anon, authenticated, service_role;
GRANT ALL ON public.exam_attempt_answers TO anon, authenticated, service_role;
GRANT ALL ON public.exam_results TO anon, authenticated, service_role;
GRANT ALL ON public.exam_import_files TO anon, authenticated, service_role;

-- ============================================
-- STEP 4: DISABLE RLS FOR DEVELOPMENT
-- ============================================

ALTER TABLE exam_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE examinations DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_questions DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_question_options DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_answer_keys DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempt_answers DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE exam_import_files DISABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 5: CREATE TRIGGER FUNCTIONS
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_exam_categories_updated_at ON exam_categories;
DROP TRIGGER IF EXISTS update_examinations_updated_at ON examinations;
DROP TRIGGER IF EXISTS update_exam_questions_updated_at ON exam_questions;
DROP TRIGGER IF EXISTS update_exam_attempt_answers_updated_at ON exam_attempt_answers;

-- Create triggers
CREATE TRIGGER update_exam_categories_updated_at BEFORE UPDATE ON exam_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_examinations_updated_at BEFORE UPDATE ON examinations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_questions_updated_at BEFORE UPDATE ON exam_questions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_attempt_answers_updated_at BEFORE UPDATE ON exam_attempt_answers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- STEP 6: INSERT SAMPLE CATEGORIES (IF NOT EXISTS)
-- ============================================

INSERT INTO exam_categories (name, description) 
VALUES 
  ('General Knowledge', 'General knowledge and current affairs'),
  ('Food Safety', 'Food safety and FSO related topics'),
  ('Science', 'General science and aptitude')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- VERIFICATION
-- ============================================

SELECT 
  '✅ EXAMINATION SYSTEM SETUP COMPLETE!' as status,
  'All tables created, permissions granted, RLS disabled' as message;

-- Check tables
SELECT 
  schemaname, 
  tablename,
  CASE WHEN rowsecurity THEN '🔒 ENABLED' ELSE '✅ DISABLED' END as rls_status
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename LIKE 'exam%'
ORDER BY tablename;
