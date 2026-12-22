@echo off
echo ============================================
echo Setting up Razorpay Secrets for Supabase
echo ============================================
echo.

echo Setting RAZORPAY_KEY_ID...
npx supabase secrets set RAZORPAY_KEY_ID=rzp_live_TThAVhtycRD5rR

echo.
echo Setting RAZORPAY_KEY_SECRET...
npx supabase secrets set RAZORPAY_KEY_SECRET=7gyFgO288UtRZOD9S3fLI0nr

echo.
echo ============================================
echo Secrets set successfully!
echo ============================================
echo.
echo Listing all secrets:
npx supabase secrets list

echo.
echo Done! Your Razorpay keys are now configured for Edge Functions.
pause
