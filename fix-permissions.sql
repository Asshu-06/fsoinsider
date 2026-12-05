-- Grant proper permissions for anonymous users to read website_settings
-- This fixes the "grant the required privileges to the current role" error

-- Grant SELECT permission to anon role (anonymous users)
GRANT SELECT ON public.website_settings TO anon;

-- Grant SELECT permission to authenticated role (logged-in users)
GRANT SELECT ON public.website_settings TO authenticated;

-- Grant ALL permissions to service_role (for admin operations)
GRANT ALL ON public.website_settings TO service_role;

-- Also grant usage on the sequence if it exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'website_settings_id_seq') THEN
        GRANT USAGE, SELECT ON SEQUENCE website_settings_id_seq TO anon;
        GRANT USAGE, SELECT ON SEQUENCE website_settings_id_seq TO authenticated;
    END IF;
END $$;

-- Ensure RLS is enabled
ALTER TABLE website_settings ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Website settings are viewable by everyone" ON website_settings;
DROP POLICY IF EXISTS "Admins can update website settings" ON website_settings;
DROP POLICY IF EXISTS "Admins can insert website settings" ON website_settings;

-- Create policies that work with the granted permissions
CREATE POLICY "Enable read access for all users" 
ON website_settings 
FOR SELECT 
TO anon, authenticated
USING (true);

CREATE POLICY "Enable update for admins only" 
ON website_settings 
FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Enable insert for admins only" 
ON website_settings 
FOR INSERT 
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Make sure the default settings row exists
INSERT INTO website_settings (
  hero_badge,
  hero_heading,
  hero_highlight,
  hero_features,
  founder_name,
  founder_experience,
  founder_education,
  founder_description
) 
SELECT
  'FSO INSIDER',
  'Your Trusted Resource for FSO Exam Preparation',
  'FSO Exam Preparation',
  '["Study Material", "Exam Updates", "Syllabus & Exam Pattern", "FSSAI Updates"]'::jsonb,
  'Dr. John Doe',
  '15+ Years of Experience',
  'PhD in Food Science & Technology',
  'Dedicated to helping students achieve their dreams of becoming Food Safety Officers through comprehensive guidance and expert knowledge.'
WHERE NOT EXISTS (SELECT 1 FROM website_settings);

-- Verify the setup
SELECT 
    'Permissions granted' as status,
    has_table_privilege('anon', 'website_settings', 'SELECT') as anon_can_select,
    has_table_privilege('authenticated', 'website_settings', 'SELECT') as authenticated_can_select;
