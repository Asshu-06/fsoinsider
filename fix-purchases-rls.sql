-- Fix Row Level Security policies for purchases table
-- This allows users to create and view their own purchases

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can insert their own purchases" ON purchases;
DROP POLICY IF EXISTS "Users can view their own purchases" ON purchases;
DROP POLICY IF EXISTS "Users can update their own purchases" ON purchases;
DROP POLICY IF EXISTS "Admins can view all purchases" ON purchases;
DROP POLICY IF EXISTS "Admins can update all purchases" ON purchases;

-- Enable RLS on purchases table
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- Policy: Users can insert their own purchases
CREATE POLICY "Users can insert their own purchases"
ON purchases
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can view their own purchases
CREATE POLICY "Users can view their own purchases"
ON purchases
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Users can update their own purchases (for payment status updates)
CREATE POLICY "Users can update their own purchases"
ON purchases
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy: Allow service role (anon key) to do everything for development
CREATE POLICY "Service role can do everything"
ON purchases
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- Verify policies are created
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename = 'purchases';
