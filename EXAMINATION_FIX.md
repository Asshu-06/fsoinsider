# Fix for "Error starting examination" Issue

## Problem
When trying to attempt an examination, you're getting an error: 
```
Error starting examination: Failed to create attempt: insert or update on table "exam_attempts" violates foreign key constraint "exam_attempts_user_id_fkey" (code: 23503)
```

## Root Cause
The `profiles` table doesn't have a record for your user. When creating an exam attempt, the system references the user's profile through a foreign key, but the profile doesn't exist.

## Solution

### Step 1: Fix User Profiles (REQUIRED - DO THIS FIRST!)

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Run the User Profiles Fix Script**
   - Open the file: `fix-user-profiles.sql`
   - Copy ALL the contents
   - Paste into the SQL Editor
   - Click "Run" (or press Ctrl+Enter)

4. **Verify Success**
   - You should see: "✅ USER PROFILES FIX COMPLETE!"
   - And a count showing total profiles, admin count, and user count

### Step 2: Run the Examination System Setup Script

### Step 2: Run the Examination System Setup Script

1. **Still in SQL Editor** (or open a new query)

2. **Run the Examination Setup Script**
   - Open the file: `setup-examination-system.sql`
   - Copy ALL the contents
   - Paste into the SQL Editor
   - Click "Run" (or press Ctrl+Enter)

3. **Verify Success**
   - You should see: "✅ EXAMINATION SYSTEM SETUP COMPLETE!"
   - And a table showing all exam tables with RLS status as "✅ DISABLED"

### Step 3: Test the Examination System

1. **Login to your website**
   - Make sure you're logged in as a user (not just viewing as guest)

2. **Go to Examinations page**
   - Navigate to the Examinations section

3. **Select an exam and click "Start Examination"**
   - You should now be able to start the exam without errors

## What Caused This Error?

The error `violates foreign key constraint "exam_attempts_user_id_fkey"` happens because:

1. **exam_attempts table** has a foreign key to **profiles table**
2. When you try to create an exam attempt, it references `user_id` from your auth session
3. But your user doesn't have a corresponding record in the **profiles table**
4. The database blocks the insert to maintain data integrity

## What the Fix Scripts Do

### fix-user-profiles.sql:
1. **Creates profiles table** (if it doesn't exist)
2. **Grants full permissions** to all roles
3. **Disables RLS** for development
4. **Creates auto-profile trigger** - automatically creates profiles for new users who sign up
5. **Backfills profiles** for all existing users who don't have profiles yet

### setup-examination-system.sql:

1. **Creates all examination tables** (if they don't exist):
   - `exam_categories`
   - `examinations`
   - `exam_questions`
   - `exam_question_options`
   - `exam_answer_keys`
   - `exam_attempts` (this is the critical one for starting exams)
   - `exam_attempt_answers`
   - `exam_results`
   - `exam_import_files`

2. **Grants full permissions** to `anon` and `authenticated` roles

3. **Disables Row Level Security (RLS)** for development ease

4. **Creates necessary indexes** for performance

5. **Creates trigger functions** for auto-updating timestamps

6. **Inserts sample exam categories**

## Alternative Quick Fix (If Still Having Issues)

If you're still getting errors after running the script, check the browser console (F12) for the exact error message and share it. The issue might be:

1. **User not logged in** - Make sure you're logged in before attempting exam
2. **Examination not published** - Make sure the exam is marked as "Published" in admin panel
3. **Missing questions** - Make sure the exam has questions uploaded
4. **Supabase connection** - Check `.env` file has correct Supabase URL and anon key

## PDF Parsing Issue (Separate Fix)

The PDF parsing has also been fixed in `src/utils/fileParser.js`. The parser now:
- Properly extracts text from PDFs using PDF.js
- Handles continuous text without relying on line breaks
- Uses regex patterns to detect questions in format: "1. Question text A. option B. option ..."
- Shows detailed debug logs in browser console

Try uploading your PDF again after running the setup script.
