@echo off
REM ================================================================================
REM GEMINI ADMIN API FIX - LOCALHOST TEST SCRIPT
REM ================================================================================
echo.
echo ========================================
echo GEMINI ADMIN API - LOCALHOST TESTING
echo ========================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo [1/2] Installing dependencies...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo ERROR: npm install failed
        pause
        exit /b 1
    )
    echo ✓ Dependencies installed
    echo.
) else (
    echo ✓ Dependencies already installed
    echo.
)

echo [2/2] Starting development server...
echo.
echo ========================================
echo SERVER STARTING
echo ========================================
echo.
echo The app will open at: http://localhost:5173
echo.
echo TO TEST:
echo 1. Login as admin
echo 2. Go to: Admin Dashboard -^> API Settings
echo 3. Add a Gemini API key from: https://aistudio.google.com/app/apikey
echo 4. Click "Save & Verify Key"
echo 5. Test as student: Generate AI explanation
echo.
echo Press Ctrl+C to stop the server
echo.

call npm run dev
