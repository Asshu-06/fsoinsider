-- Create ai_settings table for storing admin AI configuration
CREATE TABLE IF NOT EXISTS public.ai_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  context TEXT DEFAULT 'admin',
  status TEXT NOT NULL DEFAULT 'not_configured' CHECK (status IN ('active', 'inactive', 'not_configured', 'quota_exceeded', 'invalid')),
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_ai_settings_key ON public.ai_settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_ai_settings_status ON public.ai_settings(status);

-- Enable RLS
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (both old and new names)
DROP POLICY IF EXISTS "Only admins can view ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Only admins can insert ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Only admins can update ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Only admins can delete ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Authenticated users can view ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Authenticated users can insert ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Authenticated users can update ai_settings" ON public.ai_settings;
DROP POLICY IF EXISTS "Authenticated users can delete ai_settings" ON public.ai_settings;

-- Simplified RLS Policies: Allow authenticated users (admin check can be done in application layer)
-- For now, we'll allow all authenticated users to manage AI settings
-- You can add admin-only restrictions later when you have an admin role system

CREATE POLICY "Authenticated users can view ai_settings"
  ON public.ai_settings
  FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert ai_settings"
  ON public.ai_settings
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update ai_settings"
  ON public.ai_settings
  FOR UPDATE
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete ai_settings"
  ON public.ai_settings
  FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_ai_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_ai_settings_updated_at ON public.ai_settings;

CREATE TRIGGER update_ai_settings_updated_at
  BEFORE UPDATE ON public.ai_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_settings_updated_at();

-- Grant permissions (service role has full access, authenticated users checked via RLS)
GRANT ALL ON public.ai_settings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_settings TO authenticated;

COMMENT ON TABLE public.ai_settings IS 'Stores admin AI configuration including encrypted API keys';
COMMENT ON COLUMN public.ai_settings.setting_key IS 'Unique key identifier (e.g., gemini_api_key)';
COMMENT ON COLUMN public.ai_settings.setting_value IS 'Encrypted setting value';
COMMENT ON COLUMN public.ai_settings.status IS 'Current status (active, inactive, not_configured, quota_exceeded, invalid)';
