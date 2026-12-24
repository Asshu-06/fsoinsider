# Razorpay Configuration for Supabase Edge Functions

This guide explains how to add Razorpay API keys to your Supabase Edge Functions.

## 🔐 Local Development Setup

### 1. Environment Variables File

The Razorpay keys are already configured in `supabase/.env.local`:

```bash
RAZORPAY_KEY_ID=rzp_live_TThAVhtycRD5rR
RAZORPAY_KEY_SECRET=7gyFgO288UtRZOD9S3fLI0nr
```

**Important:** This file should NOT be committed to git. Make sure it's in your `.gitignore`.

### 2. Using in Edge Functions

Access the environment variables in your edge functions:

```typescript
const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')
```

### 3. Test Locally

Run your edge functions locally with:

```bash
npx supabase functions serve
```

The `.env.local` file will be automatically loaded.

---

## 🚀 Production Deployment Setup

### Method 1: Using Supabase CLI (Recommended)

Set secrets one by one:

```bash
npx supabase secrets set RAZORPAY_KEY_ID=rzp_live_TThAVhtycRD5rR
npx supabase secrets set RAZORPAY_KEY_SECRET=7gyFgO288UtRZOD9S3fLI0nr
```

### Method 2: Using Supabase Dashboard

1. Go to your Supabase Project Dashboard
2. Navigate to **Edge Functions** → **Environment Variables**
3. Add these secrets:
   - **Name:** `RAZORPAY_KEY_ID`
   - **Value:** `rzp_live_TThAVhtycRD5rR`
   
   - **Name:** `RAZORPAY_KEY_SECRET`
   - **Value:** `7gyFgO288UtRZOD9S3fLI0nr`

4. Click **Save**

### Verify Secrets

List all secrets:

```bash
npx supabase secrets list
```

---

## 📝 Example Edge Function

Here's how to use Razorpay in an edge function:

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  try {
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

    if (!razorpayKeyId || !razorpayKeySecret) {
      return new Response(
        JSON.stringify({ error: 'Razorpay keys not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // Use Razorpay SDK or API
    const authHeader = `Basic ${btoa(`${razorpayKeyId}:${razorpayKeySecret}`)}`
    
    // Make Razorpay API calls...
    
    return new Response(
      JSON.stringify({ success: true }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
```

---

## 🔄 Updating Keys

### Update Local Keys

Edit `supabase/.env.local` and restart your local edge functions:

```bash
# Stop the functions (Ctrl+C)
# Then restart:
npx supabase functions serve
```

### Update Production Keys

```bash
npx supabase secrets set RAZORPAY_KEY_ID=new_key_here
npx supabase secrets set RAZORPAY_KEY_SECRET=new_secret_here
```

---

## 🛡️ Security Best Practices

1. ✅ **Never commit** `.env.local` to git
2. ✅ **Use test keys** (`rzp_test_`) for development
3. ✅ **Use live keys** (`rzp_live_`) only in production
4. ✅ **Rotate keys** regularly for security
5. ✅ **Never expose** `RAZORPAY_KEY_SECRET` to frontend code

---

## 📚 Additional Resources

- [Supabase Edge Functions Docs](https://supabase.com/docs/guides/functions)
- [Razorpay API Docs](https://razorpay.com/docs/api/)
- [Managing Secrets in Supabase](https://supabase.com/docs/guides/functions/secrets)
