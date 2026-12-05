-- GRANT ALL PERMISSIONS FOR DEVELOPMENT
-- This grants full permissions to authenticated and anon roles
-- Run this in Supabase SQL Editor

-- ============================================
-- GRANT PERMISSIONS ON ALL TABLES
-- ============================================

-- Main App Tables
GRANT ALL ON public.profiles TO anon, authenticated, service_role;
GRANT ALL ON public.course_categories TO anon, authenticated, service_role;
GRANT ALL ON public.courses TO anon, authenticated, service_role;
GRANT ALL ON public.ebooks TO anon, authenticated, service_role;
GRANT ALL ON public.vacancy_alerts TO anon, authenticated, service_role;
GRANT ALL ON public.fssai_updates TO anon, authenticated, service_role;
GRANT ALL ON public.free_resources TO anon, authenticated, service_role;
GRANT ALL ON public.youtube_previews TO anon, authenticated, service_role;
GRANT ALL ON public.testimonials TO anon, authenticated, service_role;
GRANT ALL ON public.purchases TO anon, authenticated, service_role;
GRANT ALL ON public.support_tickets TO anon, authenticated, service_role;
GRANT ALL ON public.support_replies TO anon, authenticated, service_role;
GRANT ALL ON public.one_to_one_sessions TO anon, authenticated, service_role;
GRANT ALL ON public.session_bookings TO anon, authenticated, service_role;
GRANT ALL ON public.faq TO anon, authenticated, service_role;
GRANT ALL ON public.blogs TO anon, authenticated, service_role;
GRANT ALL ON public.website_settings TO anon, authenticated, service_role;

-- Examination Tables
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
-- GRANT PERMISSIONS ON ALL SEQUENCES
-- ============================================

DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT schemaname, sequencename 
        FROM pg_sequences 
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('GRANT USAGE, SELECT, UPDATE ON SEQUENCE public.%I TO anon, authenticated, service_role', r.sequencename);
    END LOOP;
END $$;

-- ============================================
-- DISABLE RLS ON ALL TABLES FOR DEVELOPMENT
-- ============================================

ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE course_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE courses DISABLE ROW LEVEL SECURITY;
ALTER TABLE ebooks DISABLE ROW LEVEL SECURITY;
ALTER TABLE vacancy_alerts DISABLE ROW LEVEL SECURITY;
ALTER TABLE fssai_updates DISABLE ROW LEVEL SECURITY;
ALTER TABLE free_resources DISABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_previews DISABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials DISABLE ROW LEVEL SECURITY;
ALTER TABLE purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets DISABLE ROW LEVEL SECURITY;
ALTER TABLE support_replies DISABLE ROW LEVEL SECURITY;
ALTER TABLE one_to_one_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE session_bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE faq DISABLE ROW LEVEL SECURITY;
ALTER TABLE blogs DISABLE ROW LEVEL SECURITY;
ALTER TABLE website_settings DISABLE ROW LEVEL SECURITY;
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
-- VERIFY PERMISSIONS
-- ============================================

SELECT 
    '✅ ALL PERMISSIONS GRANTED - Development mode enabled!' as status,
    'All tables now accessible by anon and authenticated roles' as message,
    'RLS disabled on all tables for easy development' as rls_status;
