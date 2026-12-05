-- ============================================
-- PRODUCTION SETUP WITH RLS ENABLED
-- This creates proper security policies
-- Use this for production deployment
-- ============================================

-- ============================================
-- PART 1: CREATE USER PROFILES
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255),
  full_name VARCHAR(255),
  role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin', 'instructor')),
  phone VARCHAR(20),
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profiles for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create profiles for existing users
INSERT INTO public.profiles (id, email, full_name, role)
SELECT 
  id,
  email,
  COALESCE(raw_user_meta_data->>'full_name', email) as full_name,
  'admin' as role  -- First user is admin
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
LIMIT 1;

-- Create remaining users as regular users
INSERT INTO public.profiles (id, email, full_name, role)
SELECT 
  id,
  email,
  COALESCE(raw_user_meta_data->>'full_name', email) as full_name,
  'user' as role
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- PART 2: CREATE EXAM TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS exam_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS exam_question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
  option_key CHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL,
  display_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(question_id, option_key)
);

CREATE TABLE IF NOT EXISTS exam_answer_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE UNIQUE,
  correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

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
-- PART 3: CREATE INDEXES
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
-- PART 4: ENABLE RLS ON ALL TABLES
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_import_files ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PART 5: CREATE RLS POLICIES
-- ============================================

-- Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;

CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Categories Policies
DROP POLICY IF EXISTS "Anyone can view categories" ON exam_categories;
DROP POLICY IF EXISTS "Admins can manage categories" ON exam_categories;

CREATE POLICY "Anyone can view categories" ON exam_categories FOR SELECT USING (true);
CREATE POLICY "Admins can manage categories" ON exam_categories FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Examinations Policies
DROP POLICY IF EXISTS "Anyone can view published exams" ON examinations;
DROP POLICY IF EXISTS "Admins can manage exams" ON examinations;

CREATE POLICY "Anyone can view published exams" ON examinations FOR SELECT USING (published = true);
CREATE POLICY "Admins can manage exams" ON examinations FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Questions Policies
DROP POLICY IF EXISTS "Users can view questions of published exams" ON exam_questions;
DROP POLICY IF EXISTS "Admins can manage questions" ON exam_questions;

CREATE POLICY "Users can view questions of published exams" ON exam_questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM examinations WHERE id = exam_questions.examination_id AND published = true)
);
CREATE POLICY "Admins can manage questions" ON exam_questions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Question Options Policies
DROP POLICY IF EXISTS "Users can view options" ON exam_question_options;
DROP POLICY IF EXISTS "Admins can manage options" ON exam_question_options;

CREATE POLICY "Users can view options" ON exam_question_options FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM exam_questions eq
    JOIN examinations e ON e.id = eq.examination_id
    WHERE eq.id = exam_question_options.question_id AND e.published = true
  )
);
CREATE POLICY "Admins can manage options" ON exam_question_options FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Answer Keys Policies (Admins only!)
DROP POLICY IF EXISTS "Only admins can view answers" ON exam_answer_keys;
DROP POLICY IF EXISTS "Only admins can manage answers" ON exam_answer_keys;

CREATE POLICY "Only admins can view answers" ON exam_answer_keys FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Only admins can manage answers" ON exam_answer_keys FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Attempts Policies
DROP POLICY IF EXISTS "Users can view own attempts" ON exam_attempts;
DROP POLICY IF EXISTS "Users can create own attempts" ON exam_attempts;
DROP POLICY IF EXISTS "Users can update own attempts" ON exam_attempts;
DROP POLICY IF EXISTS "Admins can view all attempts" ON exam_attempts;

CREATE POLICY "Users can view own attempts" ON exam_attempts FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create own attempts" ON exam_attempts FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own attempts" ON exam_attempts FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Admins can view all attempts" ON exam_attempts FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Attempt Answers Policies
DROP POLICY IF EXISTS "Users can view own answers" ON exam_attempt_answers;
DROP POLICY IF EXISTS "Users can insert own answers" ON exam_attempt_answers;
DROP POLICY IF EXISTS "Users can update own answers" ON exam_attempt_answers;
DROP POLICY IF EXISTS "Admins can view all answers" ON exam_attempt_answers;

CREATE POLICY "Users can view own answers" ON exam_attempt_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM exam_attempts WHERE id = exam_attempt_answers.attempt_id AND user_id = auth.uid())
);
CREATE POLICY "Users can insert own answers" ON exam_attempt_answers FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM exam_attempts WHERE id = exam_attempt_answers.attempt_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update own answers" ON exam_attempt_answers FOR UPDATE USING (
  EXISTS (SELECT 1 FROM exam_attempts WHERE id = exam_attempt_answers.attempt_id AND user_id = auth.uid())
);
CREATE POLICY "Admins can view all answers" ON exam_attempt_answers FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Results Policies
DROP POLICY IF EXISTS "Users can view own results" ON exam_results;
DROP POLICY IF EXISTS "System can insert results" ON exam_results;
DROP POLICY IF EXISTS "Admins can view all results" ON exam_results;

CREATE POLICY "Users can view own results" ON exam_results FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "System can insert results" ON exam_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view all results" ON exam_results FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Exam Import Files Policies
DROP POLICY IF EXISTS "Admins can manage import files" ON exam_import_files;

CREATE POLICY "Admins can manage import files" ON exam_import_files FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- ============================================
-- PART 6: GRANT PERMISSIONS
-- ============================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO authenticated, service_role;
GRANT ALL ON public.exam_categories TO anon, authenticated, service_role;
GRANT ALL ON public.examinations TO anon, authenticated, service_role;
GRANT ALL ON public.exam_questions TO anon, authenticated, service_role;
GRANT ALL ON public.exam_question_options TO anon, authenticated, service_role;
GRANT ALL ON public.exam_answer_keys TO authenticated, service_role;
GRANT ALL ON public.exam_attempts TO authenticated, service_role;
GRANT ALL ON public.exam_attempt_answers TO authenticated, service_role;
GRANT ALL ON public.exam_results TO authenticated, service_role;
GRANT ALL ON public.exam_import_files TO authenticated, service_role;

-- ============================================
-- PART 7: CREATE TRIGGERS
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_exam_categories_updated_at ON exam_categories;
DROP TRIGGER IF EXISTS update_examinations_updated_at ON examinations;
DROP TRIGGER IF EXISTS update_exam_questions_updated_at ON exam_questions;
DROP TRIGGER IF EXISTS update_exam_attempt_answers_updated_at ON exam_attempt_answers;

CREATE TRIGGER update_exam_categories_updated_at BEFORE UPDATE ON exam_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_examinations_updated_at BEFORE UPDATE ON examinations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_questions_updated_at BEFORE UPDATE ON exam_questions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_attempt_answers_updated_at BEFORE UPDATE ON exam_attempt_answers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- PART 8: INSERT SAMPLE CATEGORIES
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
  '✅ PRODUCTION SETUP WITH RLS COMPLETE!' as status,
  'All tables created with proper security policies' as message;

SELECT 
  'User Profiles:' as info,
  COUNT(*) as total_profiles,
  COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins
FROM profiles;
