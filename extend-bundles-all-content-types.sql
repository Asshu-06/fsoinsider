-- =====================================================
-- EXTEND BUNDLES: Add Video Courses & Free Resources
-- =====================================================
-- This migration adds support for Video Courses and Free Resources
-- to the existing bundle system (which already supports Exams and Ebooks)

-- =====================================================
-- 1. CREATE BUNDLE_COURSES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.bundle_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bundle_id UUID NOT NULL REFERENCES public.exam_bundles(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure unique course per bundle
    UNIQUE(bundle_id, course_id)
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_bundle_courses_bundle_id ON public.bundle_courses(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_courses_course_id ON public.bundle_courses(course_id);

-- =====================================================
-- 2. CREATE BUNDLE_RESOURCES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.bundle_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bundle_id UUID NOT NULL REFERENCES public.exam_bundles(id) ON DELETE CASCADE,
    resource_id UUID NOT NULL REFERENCES public.free_resources(id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure unique resource per bundle
    UNIQUE(bundle_id, resource_id)
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_bundle_resources_bundle_id ON public.bundle_resources(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_resources_resource_id ON public.bundle_resources(resource_id);

-- =====================================================
-- 3. UPDATE get_bundle_stats FUNCTION
-- =====================================================
-- Update to include course and resource counts
CREATE OR REPLACE FUNCTION public.get_bundle_stats(p_bundle_id UUID)
RETURNS TABLE (
    total_exams BIGINT,
    total_ebooks BIGINT,
    total_courses BIGINT,
    total_resources BIGINT,
    total_questions BIGINT,
    total_purchases BIGINT,
    total_revenue NUMERIC,
    active_users BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        -- Count exams
        (SELECT COUNT(*) FROM bundle_exams WHERE bundle_id = p_bundle_id)::BIGINT AS total_exams,
        
        -- Count ebooks
        (SELECT COUNT(*) FROM bundle_ebooks WHERE bundle_id = p_bundle_id)::BIGINT AS total_ebooks,
        
        -- Count courses (NEW)
        (SELECT COUNT(*) FROM bundle_courses WHERE bundle_id = p_bundle_id)::BIGINT AS total_courses,
        
        -- Count resources (NEW)
        (SELECT COUNT(*) FROM bundle_resources WHERE bundle_id = p_bundle_id)::BIGINT AS total_resources,
        
        -- Count total questions across all exams
        COALESCE((
            SELECT SUM(q_count)::BIGINT
            FROM (
                SELECT COUNT(eq.id) AS q_count
                FROM bundle_exams be
                JOIN exam_questions eq ON be.exam_id = eq.examination_id
                WHERE be.bundle_id = p_bundle_id
                GROUP BY be.exam_id
            ) subq
        ), 0) AS total_questions,
        
        -- Count purchases
        (SELECT COUNT(*) FROM bundle_purchases WHERE bundle_id = p_bundle_id AND purchase_status = 'completed')::BIGINT AS total_purchases,
        
        -- Calculate total revenue
        COALESCE((SELECT SUM(amount_paid) FROM bundle_purchases WHERE bundle_id = p_bundle_id AND purchase_status = 'completed'), 0)::NUMERIC AS total_revenue,
        
        -- Count active users (purchases not expired)
        (SELECT COUNT(*) 
         FROM bundle_purchases 
         WHERE bundle_id = p_bundle_id 
         AND purchase_status = 'completed'
         AND (expires_at IS NULL OR expires_at > NOW()))::BIGINT AS active_users;
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- 4. CREATE user_has_course_access_via_bundle FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.user_has_course_access_via_bundle(
    p_user_id UUID,
    p_course_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    has_access BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM bundle_purchases bp
        JOIN bundle_courses bc ON bp.bundle_id = bc.bundle_id
        WHERE bp.user_id = p_user_id
        AND bc.course_id = p_course_id
        AND bp.purchase_status = 'completed'
        AND (bp.expires_at IS NULL OR bp.expires_at > NOW())
    ) INTO has_access;
    
    RETURN has_access;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- =====================================================
-- 5. CREATE user_has_resource_access_via_bundle FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.user_has_resource_access_via_bundle(
    p_user_id UUID,
    p_resource_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
    has_access BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM bundle_purchases bp
        JOIN bundle_resources br ON bp.bundle_id = br.bundle_id
        WHERE bp.user_id = p_user_id
        AND br.resource_id = p_resource_id
        AND bp.purchase_status = 'completed'
        AND (bp.expires_at IS NULL OR bp.expires_at > NOW())
    ) INTO has_access;
    
    RETURN has_access;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- =====================================================
-- 6. UPDATE get_bundle_contents FUNCTION
-- =====================================================
-- Update to include courses and resources
CREATE OR REPLACE FUNCTION public.get_bundle_contents(p_bundle_id UUID)
RETURNS TABLE (
    content_type TEXT,
    content_id UUID,
    content_title TEXT,
    display_order INTEGER,
    metadata JSONB
) AS $$
BEGIN
    RETURN QUERY
    -- Exams
    SELECT 
        'exam'::TEXT AS content_type,
        e.id AS content_id,
        e.title AS content_title,
        be.display_order,
        jsonb_build_object(
            'duration_minutes', e.duration_minutes,
            'total_marks', e.total_marks,
            'published', e.published
        ) AS metadata
    FROM bundle_exams be
    JOIN examinations e ON be.exam_id = e.id
    WHERE be.bundle_id = p_bundle_id
    
    UNION ALL
    
    -- Ebooks
    SELECT 
        'ebook'::TEXT AS content_type,
        eb.id AS content_id,
        eb.title AS content_title,
        be.display_order,
        jsonb_build_object(
            'price', eb.price,
            'is_free', eb.is_free,
            'thumbnail_url', eb.thumbnail_url
        ) AS metadata
    FROM bundle_ebooks be
    JOIN ebooks eb ON be.ebook_id = eb.id
    WHERE be.bundle_id = p_bundle_id
    
    UNION ALL
    
    -- Courses (NEW)
    SELECT 
        'course'::TEXT AS content_type,
        c.id AS content_id,
        c.title AS content_title,
        bc.display_order,
        jsonb_build_object(
            'description', c.description,
            'duration', c.duration,
            'instructor', c.instructor
        ) AS metadata
    FROM bundle_courses bc
    JOIN courses c ON bc.course_id = c.id
    WHERE bc.bundle_id = p_bundle_id
    
    UNION ALL
    
    -- Resources (NEW)
    SELECT 
        'resource'::TEXT AS content_type,
        r.id AS content_id,
        r.title AS content_title,
        br.display_order,
        jsonb_build_object(
            'description', r.description,
            'file_type', r.file_type,
            'file_url', r.file_url
        ) AS metadata
    FROM bundle_resources br
    JOIN free_resources r ON br.resource_id = r.id
    WHERE br.bundle_id = p_bundle_id
    
    ORDER BY display_order;
END;
$$ LANGUAGE plpgsql STABLE;

-- =====================================================
-- 7. ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================
ALTER TABLE public.bundle_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bundle_resources ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 8. CREATE RLS POLICIES FOR bundle_courses
-- =====================================================

-- Allow everyone to view published bundle courses
CREATE POLICY "Anyone can view bundle courses"
ON public.bundle_courses FOR SELECT
USING (true);

-- Allow authenticated users to manage bundle courses (admin only in practice)
CREATE POLICY "Authenticated users can manage bundle courses"
ON public.bundle_courses FOR ALL
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- =====================================================
-- 9. CREATE RLS POLICIES FOR bundle_resources
-- =====================================================

-- Allow everyone to view bundle resources
CREATE POLICY "Anyone can view bundle resources"
ON public.bundle_resources FOR SELECT
USING (true);

-- Allow authenticated users to manage bundle resources (admin only in practice)
CREATE POLICY "Authenticated users can manage bundle resources"
ON public.bundle_resources FOR ALL
USING (auth.role() = 'authenticated')
WITH CHECK (auth.role() = 'authenticated');

-- =====================================================
-- 10. GRANT PERMISSIONS
-- =====================================================

-- Grant permissions on new tables
GRANT SELECT ON public.bundle_courses TO anon, authenticated;
GRANT ALL ON public.bundle_courses TO authenticated;

GRANT SELECT ON public.bundle_resources TO anon, authenticated;
GRANT ALL ON public.bundle_resources TO authenticated;

-- Grant execute permissions on new functions
GRANT EXECUTE ON FUNCTION public.user_has_course_access_via_bundle(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_resource_access_via_bundle(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_bundle_stats(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_bundle_contents(UUID) TO anon, authenticated;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
-- Your bundle system now supports:
-- 1. Mock Tests (Examinations) ✓
-- 2. Ebooks ✓
-- 3. Video Courses ✓ (NEW)
-- 4. Free Resources ✓ (NEW)
--
-- Next steps:
-- 1. Run this SQL migration in Supabase SQL Editor
-- 2. Update admin UI to show 4 tabs
-- 3. Update user bundle detail page to show all 4 content types
-- =====================================================
