# Quick Start: E-Book Password Protection

## 🚀 Setup (3 Steps)

### Step 1: Run Database Migration
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `add-ebook-download-passwords.sql`
3. Click "Run"
4. Verify: Should see "Success. No rows returned"

### Step 2: Deploy Edge Function
```bash
cd supabase/functions
supabase functions deploy protected-ebook-pdf
```

Or skip if not using Supabase CLI (function updates automatically on next invocation)

### Step 3: Test!
1. Go to http://localhost:5173/my-books
2. Find any downloadable e-book
3. Click "Show Password" → Should see 8-character password
4. Click "Download PDF" → PDF downloads
5. Try opening PDF → Should ask for password
6. Enter password from UI → PDF opens with watermark!

## ✅ What You'll See

### In My E-Books Page:

**Before clicking "Show Password":**
```
┌─────────────────────────────────────┐
│ 📘 E-Book Title                     │
│                                     │
│ [👁️ Read Online]                   │
│ [👁️ Show Password]                 │
└─────────────────────────────────────┘
```

**After clicking "Show Password":**
```
┌─────────────────────────────────────┐
│ 🔑 Password: ABC12XYZ     [📋] [🗑️] │
│ 🔒 Use this password to open PDF   │
│                                     │
│ [📥 Download PDF]                  │
│                                     │
│ 💧 Downloaded PDF will contain     │
│    your email as watermark         │
└─────────────────────────────────────┘
```

**When Downloading:**
Large toast notification appears with password repeated

**When Opening PDF:**
- PDF reader asks for password
- Enter password from UI
- PDF opens showing your email in bottom-right corner

## 🔧 Troubleshooting

### "Show Password" button does nothing
→ Run the SQL migration in Supabase

### PDF downloads but no password required
→ Deploy the edge function: `supabase functions deploy protected-ebook-pdf`

### No watermark in PDF
→ Check edge function logs: `supabase functions logs protected-ebook-pdf`

### Error: "Could not prepare this PDF"
→ Verify these environment variables in Supabase:
- `RESEND_API_KEY` (for email)
- `RESEND_FROM` (sender email)

## 📧 Email Configuration

For password emails to work:
1. Sign up at https://resend.com
2. Get API key
3. Add to Supabase Secrets:
   - `RESEND_API_KEY`: your-api-key
   - `RESEND_FROM`: noreply@yourdomain.com

## 🎯 Key Features

- ✅ Unique password per user per e-book
- ✅ Password visible in UI (copy/paste ready)
- ✅ AES-256 encrypted PDFs
- ✅ Email watermark on every page
- ✅ Backup password sent via email
- ✅ Delete & regenerate passwords
- ✅ Read-only e-books excluded automatically

## 🛟 Need Help?

Check these files:
- `EBOOK_PASSWORD_PROTECTION_COMPLETE.md` - Full documentation
- `EBOOK_SECURITY_FEATURES.md` - Feature overview
- Edge function logs in Supabase Dashboard

## ⚡ Current Status

Your dev server is running at: **http://localhost:5173/**

Changes are live! No restart needed. Just refresh your browser.
