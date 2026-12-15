# Development Mode Guide

## ⚠️ CRITICAL WARNING

**NEVER enable `VITE_DEV_MODE=true` in production!** 

This mode bypasses actual payment processing and is ONLY for local development and testing.

---

## What is Development Mode?

When `VITE_DEV_MODE=true` is set:
- ✅ Payments are automatically simulated/completed
- ✅ No Razorpay gateway needed
- ✅ Purchase records created with status='completed'
- ✅ Users get immediate access to purchased items
- ✅ Cart cleared and redirected to My Books

---

## How to Enable (Local Development Only)

### Step 1: Edit `.env` file

```env
# Development Mode - Set to 'true' for auto-payment (NEVER in production!)
VITE_DEV_MODE=true
```

### Step 2: Restart Dev Server

```bash
npm run dev
```

### Step 3: Test Payment Flow

1. Add ebooks to cart
2. Go to checkout
3. Click "Proceed to Payment"
4. Payment will auto-complete (no Razorpay popup)
5. Alert shows: "Development Mode: Payment simulated successfully!"
6. Redirects to My Books with purchased items

---

## For Production Deployment

### Step 1: Set Development Mode to FALSE

```env
# Production - Real Razorpay payments
VITE_DEV_MODE=false

# Or simply remove the line
```

### Step 2: Add Razorpay Keys

```env
# Get from https://dashboard.razorpay.com/app/keys
VITE_RAZORPAY_KEY_ID=rzp_live_XXXXXXXXXXXX
VITE_RAZORPAY_KEY_SECRET=your_secret_key_here
```

### Step 3: Deploy

```bash
# Build for production
npm run build

# Deploy to hosting
# (Vercel, Netlify, etc.)
```

---

## How It Works (Code Flow)

**File:** `src/pages/public/Checkout.jsx`

```javascript
const handlePayment = async () => {
  // Check environment variable
  const isDevelopmentMode = import.meta.env.VITE_DEV_MODE === 'true'

  if (isDevelopmentMode) {
    // ✅ Development: Simulate payment
    await handleDevelopmentPayment()
    return
  }

  // ⚡ Production: Use Razorpay
  await handleRazorpayPayment()
}
```

### Development Payment Flow (`handleDevelopmentPayment`):

1. **Creates purchase records** with:
   - `payment_status = 'completed'`
   - `razorpay_payment_id = 'dev_payment_[timestamp]'`
   - `razorpay_order_id = 'dev_order_[timestamp]'`

2. **Handles existing purchases:**
   - If item already purchased (status='completed') → skips
   - If item has pending/failed record → updates to completed
   - Otherwise → creates new purchase record

3. **Applies coupons** (if used):
   - Records coupon usage
   - Increments coupon use count
   - Applies discount

4. **Clears cart** and redirects to My Books

### Production Payment Flow (`handleRazorpayPayment`):

1. Loads Razorpay SDK
2. Creates pending purchase records
3. Opens Razorpay payment gateway
4. On success → updates status to 'completed'
5. On failure → updates status to 'failed'

---

## Environment Variable Reference

| Variable | Development | Production | Description |
|----------|-------------|------------|-------------|
| `VITE_DEV_MODE` | `true` | `false` or removed | Enables auto-payment simulation |
| `VITE_RAZORPAY_KEY_ID` | Optional | **Required** | Razorpay public key |
| `VITE_RAZORPAY_KEY_SECRET` | Optional | **Required** | Razorpay secret key |

---

## Testing Checklist

### ✅ Development Mode Testing:

- [ ] Enable `VITE_DEV_MODE=true` in `.env`
- [ ] Restart dev server
- [ ] Add ebook to cart
- [ ] Go to checkout
- [ ] Click "Proceed to Payment"
- [ ] Verify alert: "Development Mode: Payment simulated successfully!"
- [ ] Check "My Books" - purchased ebook appears
- [ ] Verify database - purchase record has status='completed'

### ✅ Production Mode Testing:

- [ ] Set `VITE_DEV_MODE=false` (or remove line)
- [ ] Add Razorpay test keys (rzp_test_XXXXX)
- [ ] Restart dev server
- [ ] Add ebook to cart
- [ ] Go to checkout
- [ ] Click "Proceed to Payment"
- [ ] Verify Razorpay popup appears
- [ ] Use test card: 4111 1111 1111 1111
- [ ] Complete payment
- [ ] Check "My Books" - purchased ebook appears

---

## Security Best Practices

### 🔒 Never Do This in Production:

```env
# ❌ DANGEROUS - Anyone can get free purchases!
VITE_DEV_MODE=true
```

### ✅ Correct Production Setup:

```env
# No VITE_DEV_MODE variable (or set to false)
VITE_RAZORPAY_KEY_ID=rzp_live_XXXXXXXXXXXX
```

### 🔐 Additional Security:

1. **Keep `.env` in `.gitignore`** - Never commit secrets
2. **Use environment variables in hosting** - Set via Vercel/Netlify dashboard
3. **Rotate keys regularly** - Change Razorpay keys periodically
4. **Monitor transactions** - Check Razorpay dashboard for unusual activity

---

## Troubleshooting

### Issue: "Development Mode" alert not showing

**Solution:**
1. Check `.env` has `VITE_DEV_MODE=true`
2. Restart dev server (`Ctrl+C` then `npm run dev`)
3. Clear browser cache
4. Check browser console for errors

### Issue: Razorpay popup not appearing in production

**Solution:**
1. Verify `VITE_DEV_MODE` is `false` or removed
2. Check Razorpay keys are correct
3. Ensure Razorpay script loads (check Network tab)
4. Verify keys are in `.env` NOT `.env.example`

### Issue: Payment completes but items not in My Books

**Solution:**
1. Check database - look for purchase records with user_id
2. Verify `payment_status = 'completed'`
3. Check browser console for errors
4. Verify user is logged in

---

## When to Use Each Mode

### Use Development Mode When:
- 🧪 Testing locally on your machine
- 🔧 Developing new features
- 🐛 Debugging payment flow
- 📝 Testing without real money

### Use Production Mode When:
- 🚀 Deploying to live server
- 💰 Accepting real payments
- 👥 Users are accessing the site
- 📊 Running in production environment

---

## Quick Commands

```bash
# Enable dev mode
echo "VITE_DEV_MODE=true" >> .env

# Disable dev mode
# Remove or comment out the line in .env

# Check current mode
cat .env | grep DEV_MODE

# Restart server
npm run dev
```

---

**Remember:** Development mode is a convenience feature for testing. Never use it in production where real users and real money are involved!
