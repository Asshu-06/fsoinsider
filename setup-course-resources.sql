-- Course resources: direct attachments for purchased courses.
-- Run after courses, ebooks, examinations, and profiles exist.

CREATE TABLE IF NOT EXISTS public.course_ebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES public.ebooks(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, ebook_id)
);

CREATE TABLE IF NOT EXISTS public.course_examinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  examination_id UUID NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, examination_id)
);

CREATE INDEX IF NOT EXISTS idx_course_ebooks_course_order
  ON public.course_ebooks(course_id, order_index);
CREATE INDEX IF NOT EXISTS idx_course_ebooks_ebook_id
  ON public.course_ebooks(ebook_id);
CREATE INDEX IF NOT EXISTS idx_course_examinations_course_order
  ON public.course_examinations(course_id, order_index);
CREATE INDEX IF NOT EXISTS idx_course_examinations_examination_id
  ON public.course_examinations(examination_id);

ALTER TABLE public.course_ebooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_examinations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage course ebooks" ON public.course_ebooks;
CREATE POLICY "Admins can manage course ebooks"
  ON public.course_ebooks FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "Authenticated users can view course ebooks" ON public.course_ebooks;
CREATE POLICY "Authenticated users can view course ebooks"
  ON public.course_ebooks FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins can manage course examinations" ON public.course_examinations;
CREATE POLICY "Admins can manage course examinations"
  ON public.course_examinations FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "Authenticated users can view course examinations" ON public.course_examinations;
CREATE POLICY "Authenticated users can view course examinations"
  ON public.course_examinations FOR SELECT TO authenticated USING (true);

GRANT SELECT ON public.course_ebooks, public.course_examinations TO authenticated;
GRANT ALL ON public.course_ebooks, public.course_examinations TO service_role;
