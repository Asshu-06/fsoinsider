-- Fix RLS policies for website_settings table
-- This allows anonymous users to read website settings for the homepage

-- Drop existing policy if any
DROP POLICY IF EXISTS "Website settings are viewable by everyone" ON website_settings;

-- Enable RLS (if not already enabled)
ALTER TABLE website_settings ENABLE ROW LEVEL SECURITY;

-- Create new policy that allows everyone (including anonymous) to read
CREATE POLICY "Website settings are viewable by everyone" 
ON website_settings 
FOR SELECT 
USING (true);

-- Also ensure admin can update
DROP POLICY IF EXISTS "Admins can update website settings" ON website_settings;

CREATE POLICY "Admins can update website settings" 
ON website_settings 
FOR UPDATE 
USING (
  auth.uid() IN (
    SELECT id FROM profiles WHERE role = 'admin'
  )
);

-- Allow admin to insert if no settings exist
DROP POLICY IF EXISTS "Admins can insert website settings" ON website_settings;

CREATE POLICY "Admins can insert website settings" 
ON website_settings 
FOR INSERT 
WITH CHECK (
  auth.uid() IN (
    SELECT id FROM profiles WHERE role = 'admin'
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
