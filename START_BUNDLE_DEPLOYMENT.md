# 🚀 Quick Start - Deploy Examination Bundles NOW

## ⏱️ 15-Minute Deployment Guide

Follow these steps in order. Total time: ~15 minutes.

---

## Step 1: Database Setup (3 minutes)

### Open Supabase SQL Editor
1. Go to your Supabase Dashboard
2. Click "SQL Editor" in left sidebar
3. Click "New Query"

### Run Schema Script
1. Open `setup-examination-bundles.sql`
2. Copy ALL content
3. Paste in SQL Editor
4. Click "Run" or press Ctrl+Enter
5. ✅ Should see "Success. No rows returned"

### Run Storage Script
1. Click "New Query" again
2. Open `setup-exam-bundles-storage.sql`
3. Copy ALL content
4. Paste in SQL Editor
5. Click "Run"
6. ✅ Should see "Success. No rows returned"

**✅ Database Done!**

---

## Step 2: Deploy Edge Functions (5 minutes)

### Install Supabase CLI
```bash
npm install -g supabase
```

### Login and Deploy
```bash
# Login (opens browser)
supabase login

# Link project (get ref from Supabase Dashboard > Settings > General)
supabase link --project-ref YOUR_PROJECT_REF

# Deploy both functions
supabase functions deploy create-bundle-order
supabase functions deploy verify-bundle-payment
```

### Set Secrets in Supabase Dashboard
1. Go to Project Settings > Edge Functions > Secrets
2. Click "Add new secret"
3. Add:
   - Name: `RAZORPAY_KEY_ID`, Value: `your_razorpay_key_id`
   - Name: `RAZORPAY_KEY_SECRET`, Value: `your_razorpay_secret`

**Get Razorpay Keys:**
- Login to Razorpay Dashboard
- Settings > API Keys
- Copy Key ID and Secret

**✅ Edge Functions Done!**

---

## Step 3: Frontend Configuration (2 minutes)

### Update .env File
Add this line to your `.env` file:
```env
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```
(Same key ID as above)

### Add Razorpay Script to index.html
Open `index.html` and add inside `<head>`:
```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

**✅ Frontend Config Done!**

---

## Step 4: Deploy Frontend (5 minutes)

### Build
```bash
npm run build
```

### Deploy to Vercel/Netlify
```bash
# If using Vercel
vercel --prod

# If using Netlify
netlify deploy --prod
```

**✅ Deployment Done!**

---

## Step 5: Test (5 minutes)

### Test as Admin
1. Login as admin
2. Go to Admin > Examinations > Examination Bundles
3. Click "Create New Bundle"
4. Fill in details, upload image
5. Click "Create Bundle"
6. Click "Manage Exams"
7. Upload 2-3 PDF files
8. ✅ Should process in parallel

### Test as User
1. Logout, login as regular user
2. Go to Examinations > Examination Bundles
3. Click on a bundle
4. Click "Purchase Bundle"
5. Complete test payment:
   - Card: 4111 1111 1111 1111
   - Expiry: Any future date
   - CVV: 123
6. ✅ Should grant access
7. Go to My Papers
8. ✅ Should see purchased bundle

---

## ✅ Success Checklist

- [ ] Database schema applied
- [ ] Edge Functions deployed
- [ ] Secrets configured
- [ ] Frontend environment set
- [ ] Razorpay script added
- [ ] Frontend deployed
- [ ] Admin can create bundles
- [ ] Admin can upload exams
- [ ] User can purchase bundle
- [ ] User can access exams

---

## 🐛 Quick Troubleshooting

### Edge Functions Error
```bash
# Check if deployed
supabase functions list

# View logs
supabase functions logs create-bundle-order
```

### Payment Fails
- Check Razorpay keys in Supabase secrets
- Verify `.env` has correct VITE_RAZORPAY_KEY_ID
- Check Razorpay script in index.html

### Upload Slow
- Already optimized for parallel processing
- Check internet speed
- Try smaller files first

### RLS Error
- Re-run `setup-examination-bundles.sql`
- Check user is logged in
- View Supabase logs

---

## 📚 Full Documentation

For detailed info, check:
- `EXAMINATION_BUNDLES_DEPLOYMENT.md` - Complete deployment guide
- `EDGE_FUNCTIONS_SETUP.md` - Edge Functions details
- `BUNDLE_SYSTEM_CHECKLIST.md` - Full testing checklist
- `BUNDLE_SYSTEM_COMPLETE.md` - Complete system overview

---

## 🎉 That's It!

Your Examination Bundle System is now LIVE! 🚀

**Next Steps:**
1. Create your first real bundle
2. Upload exam papers
3. Set pricing
4. Market to students
5. Start earning! 💰

---

**Need Help?** Check the other documentation files or Supabase logs.

**Ready to Launch!** ✅
