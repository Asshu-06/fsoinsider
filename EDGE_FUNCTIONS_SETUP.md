# Edge Functions Setup Guide

## Quick Setup for Examination Bundle Payment Functions

### Prerequisites
- Supabase CLI installed
- Razorpay account with API keys
- Supabase project created

---

## Step 1: Install Supabase CLI

```bash
npm install -g supabase
```

---

## Step 2: Login to Supabase

```bash
supabase login
```

This will open a browser for authentication.

---

## Step 3: Link Your Project

```bash
supabase link --project-ref your-project-ref
```

**Find your project ref:**
1. Go to Supabase Dashboard
2. Project Settings > General
3. Copy "Reference ID"

---

## Step 4: Deploy Edge Functions

Deploy both payment functions:

```bash
# Deploy create order function
supabase functions deploy create-bundle-order

# Deploy verify payment function
supabase functions deploy verify-bundle-payment
```

---

## Step 5: Set Environment Variables

In Supabase Dashboard:

1. Go to: **Project Settings > Edge Functions > Secrets**
2. Click **"Add new secret"**
3. Add these two secrets:

```
Name: RAZORPAY_KEY_ID
Value: rzp_live_your_actual_key_id

Name: RAZORPAY_KEY_SECRET
Value: your_actual_razorpay_secret
```

**Get Razorpay Keys:**
1. Login to Razorpay Dashboard
2. Settings > API Keys
3. Generate keys if not already generated
4. Copy Key ID and Key Secret

---

## Step 6: Test Edge Functions

### Test create-bundle-order:

```bash
curl -i --location --request POST 'https://your-project-ref.supabase.co/functions/v1/create-bundle-order' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{"bundleId": "some-bundle-uuid"}'
```

### Test verify-bundle-payment:

```bash
curl -i --location --request POST 'https://your-project-ref.supabase.co/functions/v1/verify-bundle-payment' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "razorpay_order_id": "order_xxx",
    "razorpay_payment_id": "pay_xxx",
    "razorpay_signature": "signature_xxx",
    "bundleId": "bundle-uuid"
  }'
```

---

## Step 7: View Logs

Monitor edge function execution:

```bash
# View create-bundle-order logs
supabase functions logs create-bundle-order

# View verify-bundle-payment logs
supabase functions logs verify-bundle-payment
```

---

## Development Mode (Local Testing)

### Run Functions Locally

```bash
# Start local Supabase
supabase start

# Serve functions locally
supabase functions serve
```

### Set Local Environment Variables

Create `.env` file in project root:

```env
RAZORPAY_KEY_ID=rzp_test_your_test_key
RAZORPAY_KEY_SECRET=your_test_secret
SUPABASE_URL=http://localhost:54321
SUPABASE_ANON_KEY=your_local_anon_key
```

### Test Locally

```bash
curl -i --location --request POST 'http://localhost:54321/functions/v1/create-bundle-order' \
  --header 'Authorization: Bearer YOUR_LOCAL_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{"bundleId": "test-bundle-uuid"}'
```

---

## Common Issues

### Issue: "Function not found"
**Solution:** Verify function is deployed
```bash
supabase functions list
```

### Issue: "Razorpay credentials not configured"
**Solution:** Set environment variables in Supabase Dashboard (Step 5)

### Issue: "Invalid payment signature"
**Solution:** Verify Razorpay secret key is correct

### Issue: CORS errors
**Solution:** Edge functions already have CORS headers. If still seeing errors:
1. Check browser console for specific error
2. Verify frontend is using correct Supabase URL
3. Ensure Authorization header is being sent

---

## Edge Function URLs

After deployment, your functions will be available at:

```
Create Order:
https://your-project-ref.supabase.co/functions/v1/create-bundle-order

Verify Payment:
https://your-project-ref.supabase.co/functions/v1/verify-bundle-payment
```

These URLs are already configured in `ExaminationBundleDetail.jsx`.

---

## Security Notes

1. **Never expose secrets in frontend code**
   - Razorpay Key ID: Can be in frontend (VITE_RAZORPAY_KEY_ID)
   - Razorpay Secret: MUST be in Edge Function environment only

2. **Always verify signatures**
   - `verify-bundle-payment` validates Razorpay signature
   - Never trust client-side payment confirmation

3. **Use HTTPS in production**
   - Supabase Edge Functions automatically use HTTPS
   - Razorpay requires HTTPS for webhooks

---

## Monitoring

### View Function Invocations
Supabase Dashboard > Edge Functions > Select function > View metrics

### Check Errors
Supabase Dashboard > Logs > Filter by function name

### Cost Monitoring
Edge Functions are free for first 500K invocations/month

---

## Update Functions

To update after code changes:

```bash
# Redeploy function
supabase functions deploy create-bundle-order

# Or deploy both
supabase functions deploy create-bundle-order
supabase functions deploy verify-bundle-payment
```

No need to restart anything - changes are live immediately.

---

## Rollback

If needed to rollback:

```bash
# Delete function
supabase functions delete create-bundle-order

# Then redeploy previous version
supabase functions deploy create-bundle-order
```

---

## Production Checklist

- [ ] Edge functions deployed
- [ ] Environment variables set (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)
- [ ] Test payment flow end-to-end
- [ ] Verify signature validation works
- [ ] Check transaction records are created
- [ ] Monitor logs for errors
- [ ] Set up Razorpay webhook (optional)

---

**Ready to go! Your examination bundle payment system is now fully functional.** 🚀
