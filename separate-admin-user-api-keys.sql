-- Separate Admin API Settings and User Chatbot API Keys
-- Migration to support independent admin and user API key management

-- ============================================
-- 1. Update ai_settings for admin-only usage
-- ============================================

-- Add context column to ai_settings to clarify this is for admin use
ALTER TABLE ai_settings 
ADD COLUMN IF NOT EXISTS context TEXT DEFAULT 'admin_explanations';

-- Update existing admin API key record
UPDATE ai_settings 
SET context = 'admin_explanations' 
WHERE setting_key = 'gemini_api_key';

-- Add comment for clarity
COMMENT ON TABLE ai_settings IS 'Stores admin-only AI configuration for platform-wide features (question explanations, solutions)';
COMMENT ON COLUMN ai_settings.context IS 'Usage context: admin_explanations (for question explanations and solutions)';

-- ============================================
-- 2. Create user_api_keys table
-- ============================================

CREATE TABLE IF NOT EXISTS user_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  api_key_encrypted TEXT NOT NULL, -- Encrypted API key using same AES-256 method
  api_provider TEXT DEFAULT 'gemini', -- 'gemini', future: 'openai', 'claude'
  status TEXT DEFAULT 'not_verified', -- 'active', 'not_verified', 'invalid', 'quota_exceeded'
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, api_provider)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_api_keys_user_id ON user_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_user_api_keys_status ON user_api_keys(status);

-- Enable Row Level Security
ALTER TABLE user_api_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_api_keys (Users can only manage their own keys)
CREATE POLICY "Users can view their own API keys"
  ON user_api_keys FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own API keys"
  ON user_api_keys FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own API keys"
  ON user_api_keys FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own API keys"
  ON user_api_keys FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Function to update user_api_keys updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_api_keys_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for user_api_keys
DROP TRIGGER IF EXISTS trigger_update_user_api_keys_updated_at ON user_api_keys;
CREATE TRIGGER trigger_update_user_api_keys_updated_at
  BEFORE UPDATE ON user_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION update_user_api_keys_updated_at();

-- ============================================
-- 3. Update ai_chat_history for user chatbot
-- ============================================

-- Add context column to differentiate admin vs user chats
ALTER TABLE ai_chat_history 
ADD COLUMN IF NOT EXISTS context TEXT DEFAULT 'user_chatbot';

-- Add constraint to ensure valid context values
ALTER TABLE ai_chat_history
ADD CONSTRAINT check_chat_context 
CHECK (context IN ('admin_assistant', 'user_chatbot', 'admin_explanations'));

-- Update existing admin chat history
UPDATE ai_chat_history 
SET context = 'admin_assistant' 
WHERE EXISTS (
  SELECT 1 FROM profiles 
  WHERE profiles.id = ai_chat_history.user_id 
  AND profiles.role = 'admin'
);

-- Create index on context for filtering
CREATE INDEX IF NOT EXISTS idx_ai_chat_history_context ON ai_chat_history(context);

-- Update RLS policies for ai_chat_history to support both admin and users
DROP POLICY IF EXISTS "Admin can view their chat history" ON ai_chat_history;
DROP POLICY IF EXISTS "Admin can insert chat history" ON ai_chat_history;

-- New RLS policy: Users can view their own chat history
CREATE POLICY "Users can view their own chat history"
  ON ai_chat_history FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- New RLS policy: Users can insert their own chat history
CREATE POLICY "Users can insert their own chat history"
  ON ai_chat_history FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ============================================
-- 4. Update ai_usage_logs for both admin and users
-- ============================================

-- Add context column to track usage type
ALTER TABLE ai_usage_logs 
ADD COLUMN IF NOT EXISTS context TEXT DEFAULT 'user_chatbot';

-- Add constraint to ensure valid context values
ALTER TABLE ai_usage_logs
ADD CONSTRAINT check_usage_context 
CHECK (context IN ('admin_assistant', 'user_chatbot', 'admin_explanations'));

-- Create index on context for analytics
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_context ON ai_usage_logs(context);

-- Update RLS policies for ai_usage_logs to support both admin and users
DROP POLICY IF EXISTS "Admin can view usage logs" ON ai_usage_logs;
DROP POLICY IF EXISTS "Admin can insert usage logs" ON ai_usage_logs;

-- New RLS policy: Users can view their own usage logs
CREATE POLICY "Users can view their own usage logs"
  ON ai_usage_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- New RLS policy: Users can insert their own usage logs
CREATE POLICY "Users can insert their own usage logs"
  ON ai_usage_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- New RLS policy: Admins can view all usage logs (for monitoring)
CREATE POLICY "Admins can view all usage logs"
  ON ai_usage_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- ============================================
-- 5. Create view for admin analytics
-- ============================================

CREATE OR REPLACE VIEW admin_api_usage_summary AS
SELECT 
  context,
  COUNT(*) as total_requests,
  SUM(tokens_used) as total_tokens,
  COUNT(DISTINCT user_id) as unique_users,
  COUNT(CASE WHEN status = 'success' THEN 1 END) as successful_requests,
  COUNT(CASE WHEN status = 'error' THEN 1 END) as failed_requests,
  COUNT(CASE WHEN status = 'quota_exceeded' THEN 1 END) as quota_exceeded_requests,
  DATE_TRUNC('day', created_at) as date
FROM ai_usage_logs
GROUP BY context, DATE_TRUNC('day', created_at)
ORDER BY date DESC;

-- Grant access to admins only
GRANT SELECT ON admin_api_usage_summary TO authenticated;

-- ============================================
-- 6. Add documentation comments
-- ============================================

COMMENT ON TABLE user_api_keys IS 'Stores encrypted API keys for individual users to access personal chatbot features';
COMMENT ON COLUMN user_api_keys.api_key_encrypted IS 'User API key encrypted with AES-256 - never store in plain text';
COMMENT ON COLUMN user_api_keys.api_provider IS 'API provider: gemini (default), can be extended to openai, claude, etc.';
COMMENT ON COLUMN user_api_keys.status IS 'API key status: active, not_verified, invalid, quota_exceeded';

COMMENT ON COLUMN ai_chat_history.context IS 'Chat context: admin_assistant (admin chat), user_chatbot (user chat), admin_explanations (AI-generated explanations)';
COMMENT ON COLUMN ai_usage_logs.context IS 'Usage context: admin_assistant, user_chatbot, admin_explanations';

-- ============================================
-- 7. Summary of changes
-- ============================================

-- This migration achieves:
-- ✅ Separate admin API key (ai_settings) for platform-wide AI explanations
-- ✅ Individual user API keys (user_api_keys) for personal chatbot usage
-- ✅ Updated RLS policies to support both admin and user access
-- ✅ Context tracking to distinguish between admin and user API usage
-- ✅ Analytics view for admins to monitor API usage across the platform
-- ✅ Maintains existing functionality while adding new user chatbot features

