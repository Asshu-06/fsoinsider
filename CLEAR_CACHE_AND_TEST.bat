@echo off
echo ========================================
echo FORCE REFRESH - Fix Black Screen
echo ========================================
echo.
echo This script will help you test the fix.
echo.
echo STEP 1: Make sure your dev server is running
echo          (npm run dev should be running in another terminal)
echo.
pause
echo.
echo STEP 2: Opening Chrome with cache disabled...
echo.
start chrome.exe --disable-cache --incognito "http://localhost:5173/admin/examinations/b05ebd28-3daf-45b4-b8da-a04bc8b25861/questions"
echo.
echo ========================================
echo WHAT TO CHECK:
echo ========================================
echo 1. Look for GREEN BANNER at top with timestamp
echo 2. Press F12 to open DevTools
echo 3. Click Eye icon on any question
echo 4. Check Console for logs starting with "==="
echo 5. Modal should appear with WHITE background
echo ========================================
echo.
pause
