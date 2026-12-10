-- ============================================================================
-- SIMPLE FIX FOR EXAMINATIONS PAGE
-- ============================================================================
-- This fixes the examinations page to work with or without bundles
-- Run this in Supabase SQL Editor
-- ============================================================================

-- First, check if exam_bundles table exists
DO $$ 
BEGIN
  -- Only create exam_bundles if it doesn't exist
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'exam_bundles') THEN
    CREATE TABLE exam_bundles (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title VARCHAR(255) NOT NULL,
      description TEXT,
      thumbnail_url TEXT,
      price DECIMAL(10,2) NOT NULL DEFAULT 0,
      status VARCHAR(50) NOT NULL DEFAULT 'draft',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    RAISE NOTICE 'Created exam_bundles table';
  END IF;

  -- Only create bundle_exams if it doesn't exist
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'bundle_exams') THEN
    CREATE TABLE bundle_exams (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      bundle_id UUID NOT NULL REFERENCES exam_bundles(id) ON DELETE CASCADE,
      examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      UNIQUE(bundle_id, examination_id)
    );
    
    CREATE INDEX idx_bundle_exams_bundle_id ON bundle_exams(bundle_id);
    CREATE INDEX idx_bundle_exams_examination_id ON bundle_exams(examination_id);
    
    RAISE NOTICE 'Created bundle_exams table';
  END IF;
END $$;

-- ============================================================================
-- FIX RLS POLICIES FOR EXAMINATIONS
-- ============================================================================

-- Enable RLS on examinations table
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist
DROP POLICY IF EXISTS "Allow admin full access to examinations" ON examinations;
DROP POLICY IF EXISTS "Allow public read access to published examinations" ON examinations;
DROP POLICY IF EXISTS "Allow authenticated users to manage examinations" ON examinations;
DROP POLICY IF EXISTS "Allow authenticated users full access to examinations" ON examinations;

-- Policy 1: Allow authenticated users (admins) full access to all examinations
CREATE POLICY "Allow authenticated users full access to examinations"
ON examinations
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Policy 2: Allow public (anon) users to read only published, non-archived examinations
CREATE POLICY "Allow public read access to published examinations"
ON examinations
FOR SELECT
TO anon
USING (published = true AND archived = false);

-- Grant necessary permissions
GRANT ALL ON examinations TO authenticated;
GRANT SELECT ON examinations TO anon;

-- ============================================================================
-- FIX RLS FOR RELATED TABLES
-- ============================================================================

-- exam_categories
ALTER TABLE exam_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to exam_categories" ON exam_categories;
DROP POLICY IF EXISTS "Allow public read access to exam_categories" ON exam_categories;

CREATE POLICY "Allow authenticated full access to exam_categories"
ON exam_categories FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read access to exam_categories"
ON exam_categories FOR SELECT TO anon USING (true);

GRANT ALL ON exam_categories TO authenticated;
GRANT SELECT ON exam_categories TO anon;

-- exam_subcategories (if exists)
DO $$ 
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'exam_subcategories') THEN
    ALTER TABLE exam_subcategories ENABLE ROW LEVEL SECURITY;
    
    EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated full access to exam_subcategories" ON exam_subcategories';
    EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to exam_subcategories" ON exam_subcategories';
    
    EXECUTE 'CREATE POLICY "Allow authenticated full access to exam_subcategories" ON exam_subcategories FOR ALL TO authenticated USING (true) WITH CHECK (true)';
    EXECUTE 'CREATE POLICY "Allow public read access to exam_subcategories" ON exam_subcategories FOR SELECT TO anon USING (true)';
    
    EXECUTE 'GRANT ALL ON exam_subcategories TO authenticated';
    EXECUTE 'GRANT SELECT ON exam_subcategories TO anon';
    
    RAISE NOTICE 'Fixed exam_subcategories policies';
  END IF;
END $$;

-- exam_questions
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to exam_questions" ON exam_questions;

CREATE POLICY "Allow authenticated full access to exam_questions"
ON exam_questions FOR ALL TO authenticated USING (true) WITH CHECK (true);

GRANT ALL ON exam_questions TO authenticated;
GRANT SELECT ON exam_questions TO anon;

-- exam_question_options
ALTER TABLE exam_question_options ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to exam_question_options" ON exam_question_options;

CREATE POLICY "Allow authenticated full access to exam_question_options"
ON exam_question_options FOR ALL TO authenticated USING (true) WITH CHECK (true);

GRANT ALL ON exam_question_options TO authenticated;
GRANT SELECT ON exam_question_options TO anon;

-- exam_answer_keys
ALTER TABLE exam_answer_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to exam_answer_keys" ON exam_answer_keys;

CREATE POLICY "Allow authenticated full access to exam_answer_keys"
ON exam_answer_keys FOR ALL TO authenticated USING (true) WITH CHECK (true);

GRANT ALL ON exam_answer_keys TO authenticated;
GRANT SELECT ON exam_answer_keys TO anon;

-- ============================================================================
-- FIX BUNDLE TABLES (IF THEY EXIST)
-- ============================================================================

DO $$ 
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'bundle_exams') THEN
    ALTER TABLE bundle_exams ENABLE ROW LEVEL SECURITY;
    
    EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated full access to bundle_exams" ON bundle_exams';
    EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to bundle_exams" ON bundle_exams';
    
    EXECUTE 'CREATE POLICY "Allow authenticated full access to bundle_exams" ON bundle_exams FOR ALL TO authenticated USING (true) WITH CHECK (true)';
    EXECUTE 'CREATE POLICY "Allow public read access to bundle_exams" ON bundle_exams FOR SELECT TO anon USING (true)';
    
    EXECUTE 'GRANT ALL ON bundle_exams TO authenticated';
    EXECUTE 'GRANT SELECT ON bundle_exams TO anon';
    
    RAISE NOTICE 'Fixed bundle_exams policies';
  END IF;

  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'exam_bundles') THEN
    ALTER TABLE exam_bundles ENABLE ROW LEVEL SECURITY;
    
    EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated full access to exam_bundles" ON exam_bundles';
    EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to exam_bundles" ON exam_bundles';
    
    EXECUTE 'CREATE POLICY "Allow authenticated full access to exam_bundles" ON exam_bundles FOR ALL TO authenticated USING (true) WITH CHECK (true)';
    EXECUTE 'CREATE POLICY "Allow public read access to exam_bundles" ON exam_bundles FOR SELECT TO anon USING (true)';
    
    EXECUTE 'GRANT ALL ON exam_bundles TO authenticated';
    EXECUTE 'GRANT SELECT ON exam_bundles TO anon';
    
    RAISE NOTICE 'Fixed exam_bundles policies';
  END IF;
END $$;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Examinations system fixed!';
  RAISE NOTICE '   - RLS policies updated for all exam tables';
  RAISE NOTICE '   - Bundle tables created if missing';
  RAISE NOTICE '   - Permissions granted';
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Next: Refresh your browser at http://localhost:5173';
END $$;
