# Payment Flow Testing Guide

## Quick Test Checklist

### 1. Pre-Test Verification
- [ ] Edge Functions deployed: `supabase functions list`
- [ ] Secrets configured: `supabase secrets list`
- [ ] Application built: `npm run build` (should succeed)
- [ ] Dev mode disabled in `.env`: `VITE_DEV_MODE=false`

### 2. Test Payment Flow

#### Step 1: Add Items to Cart
1. Navigate to your website
2. Browse ebooks/courses/bundles
3. Add at least one item to cart
4. Go to checkout page

#### Step 2: Initiate Payment
1. Click "Pay with Razorpay" button
2. **Watch browser console** for:
   ```
   Order created: { orderId: "order_xxx", amount: xxx, currency: "INR" }
   ```
3. Razorpay checkout modal should open

#### Step 3: Complete Payment
1. Enter test card details (if testing) or real payment
2. Complete the payment
3. **Watch browser console** for:
   ```
   Payment successful, verifying...
   Payment verified: { success: true, ... }
   ```

#### Step 4: Verify Success
1. You should be redirected to My Books/Courses/Papers
2. Your purchased items should appear
3. Cart should be empty

### 3. Verify in Database

Connect to Supabase and run:

```sql
-- Check recent purchases
SELECT 
  id,
  user_id,
  payment_status,
  razorpay_order_id,
  razorpay_payment_id,
  amount,
  created_at
FROM purchases
ORDER BY created_at DESC
LIMIT 10;
```

Expected: Status should be `completed` with valid Razorpay IDs

### 4. Check Edge Function Logs

```bash
# Terminal 1: Watch create-order logs
supabase functions logs create-order --follow

# Terminal 2: Watch verify-payment logs
supabase functions logs verify-payment --follow
```

### 5. Verify in Razorpay Dashboard

1. Go to https://dashboard.razorpay.com
2. Navigate to Payments section
3. Check recent orders match your test
4. Verify payment IDs match database records

## Expected Behavior

### Success Flow
```
1. Click Pay
   ↓
2. Console: "Order created: {...}"
   ↓
3. Razorpay modal opens
   ↓
4. Complete payment
   ↓
5. Console: "Payment successful, verifying..."
   ↓
6. Console: "Payment verified: {...}"
   ↓
7. Redirect to purchased items page
   ↓
8. Items visible and accessible
```

### Error Indicators

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "Failed to create order" | Edge function issue | Check `create-order` logs |
| "Payment verification failed" | Signature mismatch | Check Razorpay secret |
| "Razorpay credentials not configured" | Missing secrets | Run `supabase secrets set` |
| Razorpay modal doesn't open | Script not loaded | Check browser console |
| Payment succeeds but items not shown | Verification issue | Check `verify-payment` logs |

## Debugging Commands

### Check Edge Function Status
```bash
supabase functions list
```

### View Recent Logs
```bash
# Last 100 lines of create-order
supabase functions logs create-order --limit 100

# Last 100 lines of verify-payment
supabase functions logs verify-payment --limit 100
```

### Test Edge Function Directly
You can test the Edge Functions using curl:

```bash
# Get your Supabase Anon Key from .env
$ANON_KEY = "your-anon-key"
$USER_TOKEN = "your-user-jwt-token"

# Test create-order
curl -X POST "https://xchkvfqjhwciviceuvxv.supabase.co/functions/v1/create-order" `
  -H "Authorization: Bearer $USER_TOKEN" `
  -H "apikey: $ANON_KEY" `
  -H "Content-Type: application/json" `
  -d '{"items":[{"id":"1","type":"ebook","price":100,"title":"Test"}],"totalAmount":100}'
```

## Common Issues & Solutions

### Issue 1: "Order creation failed"
**Check:**
1. Edge function logs: `supabase functions logs create-order`
2. Razorpay credentials are correct
3. Network connectivity

**Fix:**
```bash
# Verify secrets
supabase secrets list

# Redeploy if needed
supabase functions deploy create-order
```

### Issue 2: "Payment verification failed"
**Check:**
1. Edge function logs: `supabase functions logs verify-payment`
2. Razorpay signature matches
3. Order ID exists in database

**Fix:**
```bash
# Check if secret is correct
supabase secrets list | grep RAZORPAY_KEY_SECRET

# Redeploy if needed
supabase functions deploy verify-payment
```

### Issue 3: Payment succeeds but purchases not updated
**Check:**
1. Database purchases table: `SELECT * FROM purchases WHERE payment_status = 'pending'`
2. User authentication token is valid
3. Order ID matches in Razorpay and database

**Fix:**
- Manually update purchase if needed:
```sql
UPDATE purchases
SET 
  payment_status = 'completed',
  razorpay_payment_id = 'pay_xxx',
  razorpay_signature = 'signature_xxx'
WHERE razorpay_order_id = 'order_xxx'
AND user_id = 'user-uuid';
```

## Test with Razorpay Test Mode (Optional)

If you want to test without real money first:

1. Get test keys from https://dashboard.razorpay.com/app/keys
2. Update secrets:
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx
   supabase secrets set RAZORPAY_KEY_SECRET=test_secret_xxx
   ```
3. Update `.env`:
   ```
   VITE_RAZORPAY_KEY_ID=rzp_test_xxx
   ```
4. Use Razorpay test cards: https://razorpay.com/docs/payments/payments/test-card-details/

5. After testing, switch back to live keys:
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_live_TThAVhtycRD5rR
   supabase secrets set RAZORPAY_KEY_SECRET=your_live_secret
   ```

## Success Criteria

✅ Order created in Razorpay dashboard
✅ Payment completed successfully
✅ Purchase records marked as 'completed' in database
✅ Items accessible to user
✅ Cart cleared after purchase
✅ No errors in Edge Function logs
✅ Payment ID matches in Razorpay and database

## Next Steps After Successful Test

1. Monitor first few real transactions closely
2. Set up Razorpay webhooks for payment notifications
3. Create admin panel to view payments
4. Set up automated email receipts
5. Implement refund handling if needed

---

**Note**: Always test with small amounts first before processing large transactions.
