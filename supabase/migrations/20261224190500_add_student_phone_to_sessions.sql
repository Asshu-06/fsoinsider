-- Preserve the phone number entered on public one-to-one session requests.
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS student_phone text;

COMMENT ON COLUMN public.sessions.student_phone IS
  'Phone number supplied with a public one-to-one session booking request';

-- Refresh the PostgREST schema cache so the new field is available to the app.
NOTIFY pgrst, 'reload schema';
