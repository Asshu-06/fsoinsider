-- Fix RLS policies for examinations table to allow admin access
-- This allows authenticated users (admins) to view, create, update, and delete examinations

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow admin full access to examinations" ON examinations;
DROP POLICY IF EXISTS "Allow public read access to published examinations" ON examinations;
DROP POLICY IF EXISTS "Allow authenticated users to manage examinations" ON examinations;

-- Enable RLS on examinations table
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;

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

-- Also fix related tables that might have RLS issues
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

-- exam_subcategories
ALTER TABLE exam_subcategories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to exam_subcategories" ON exam_subcategories;
DROP POLICY IF EXISTS "Allow public read access to exam_subcategories" ON exam_subcategories;

CREATE POLICY "Allow authenticated full access to exam_subcategories"
ON exam_subcategories FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read access to exam_subcategories"
ON exam_subcategories FOR SELECT TO anon USING (true);

GRANT ALL ON exam_subcategories TO authenticated;
GRANT SELECT ON exam_subcategories TO anon;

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

-- bundle_examinations
ALTER TABLE bundle_examinations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to bundle_examinations" ON bundle_examinations;
DROP POLICY IF EXISTS "Allow public read access to bundle_examinations" ON bundle_examinations;

CREATE POLICY "Allow authenticated full access to bundle_examinations"
ON bundle_examinations FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read access to bundle_examinations"
ON bundle_examinations FOR SELECT TO anon USING (true);

GRANT ALL ON bundle_examinations TO authenticated;
GRANT SELECT ON bundle_examinations TO anon;

-- examination_bundles
ALTER TABLE examination_bundles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated full access to examination_bundles" ON examination_bundles;
DROP POLICY IF EXISTS "Allow public read access to examination_bundles" ON examination_bundles;

CREATE POLICY "Allow authenticated full access to examination_bundles"
ON examination_bundles FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read access to examination_bundles"
ON examination_bundles FOR SELECT TO anon USING (true);

GRANT ALL ON examination_bundles TO authenticated;
GRANT SELECT ON examination_bundles TO anon;

-- Verify the policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename IN (
  'examinations', 
  'exam_categories', 
  'exam_subcategories',
  'exam_questions',
  'exam_question_options',
  'exam_answer_keys',
  'bundle_examinations',
  'examination_bundles'
)
ORDER BY tablename, policyname;
