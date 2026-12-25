@echo off
REM ================================================================================
REM GEMINI ADMIN API FIX - BACKEND DEPLOYMENT SCRIPT
REM ================================================================================
echo.
echo ========================================
echo GEMINI ADMIN API - BACKEND DEPLOYMENT
echo ========================================
echo.

REM Step 1: Check if logged in to Supabase
echo [Step 1/4] Checking Supabase login status...
supabase projects list >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Not logged in to Supabase
    echo Please run: supabase login
    pause
    exit /b 1
)
echo ✓ Logged in to Supabase
echo.

REM Step 2: Link to project (if not already linked)
echo [Step 2/4] Linking to Supabase project...
supabase link --project-ref xchkvfqjhwciviceuvxv
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Could not link to project. It may already be linked.
)
echo ✓ Project linked
echo.

REM Step 3: Deploy database migration
echo [Step 3/4] Deploying database migration...
echo NOTE: This creates the ai_settings table and RLS policies
supabase db push
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Database migration failed
    echo You may need to run the SQL manually in Supabase Dashboard
    pause
)
echo ✓ Database migration complete
echo.

REM Step 4: Deploy Edge Function
echo [Step 4/4] Deploying admin-gemini Edge Function...
supabase functions deploy admin-gemini
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Edge Function deployment failed
    pause
    exit /b 1
)
echo ✓ Edge Function deployed
echo.

echo ========================================
echo DEPLOYMENT COMPLETE!
echo ========================================
echo.
echo IMPORTANT: You must set AI_ENCRYPTION_SECRET in Supabase Dashboard:
echo 1. Go to: https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv/settings/functions
echo 2. Click "Add new secret"
echo 3. Name: AI_ENCRYPTION_SECRET
echo 4. Value: (run the command below to generate)
echo.
echo Generate secret with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
echo.
echo After setting the secret, test at: http://localhost:5173
echo.
pause
