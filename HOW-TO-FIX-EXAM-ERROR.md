# 🚀 Quick Fix for Exam Attempt Error

## ⚠️ Error You're Seeing
```
Error starting examination: Failed to create attempt: insert or update on table "exam_attempts" violates foreign key constraint "exam_attempts_user_id_fkey" (code: 23503)
```

## ✅ Simple 3-Step Fix

### Step 1: Open Supabase
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **"SQL Editor"** in the left sidebar

### Step 2: Run the Quick Fix Script
1. Click **"New Query"**
2. Open the file: **`QUICK-FIX-EXAM.sql`**
3. Copy **ALL** the contents (Ctrl+A, Ctrl+C)
4. Paste into the SQL Editor (Ctrl+V)
5. Click **"Run"** button (or press Ctrl+Enter)

### Step 3: Test
1. Go back to your website
2. Refresh the page (F5)
3. Try starting the exam again
4. It should work now! ✨

## 🎯 What This Fixes

1. **Creates user profiles** for all authenticated users (including you!)
2. **Creates all exam tables** needed for the examination system
3. **Grants permissions** to all roles (anon, authenticated)
4. **Disables RLS** for easy development
5. **Adds sample exam categories** (General Knowledge, Food Safety, Science)

## 📝 Alternative: Run Individual Scripts

If you prefer to run scripts one by one:

**Option A - User Profiles Only:**
- Run: `fix-user-profiles.sql`

**Option B - Exam System Only:**
- Run: `setup-examination-system.sql`

**Option C - Both Together (Recommended):**
- Run: `QUICK-FIX-EXAM.sql` ⭐

## 🔍 Troubleshooting

### Still Getting Errors?
1. Open browser console (F12)
2. Try starting exam again
3. Look for detailed error message
4. Share the error with me

### Profile Not Created?
Check if your user exists in auth.users:
```sql
SELECT * FROM auth.users;
```

Then check profiles:
```sql
SELECT * FROM profiles;
```

### Need to Manually Create Your Profile?
```sql
INSERT INTO profiles (id, email, full_name, role)
SELECT id, email, email as full_name, 'admin' as role
FROM auth.users
WHERE email = 'your-email@example.com'
ON CONFLICT (id) DO NOTHING;
```

Replace `'your-email@example.com'` with your actual email.

## 🎉 After Fix Works

You can now:
- ✅ Attempt examinations
- ✅ Upload PDF/Word/Excel files with questions
- ✅ Create and manage exams
- ✅ View results
- ✅ Track attempt history

---

**Need help?** Check the browser console (F12) for detailed error messages.
