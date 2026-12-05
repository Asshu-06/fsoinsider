# Testing Guide for Fixed Issues

## Quick Start
1. Make sure your database has the latest fixes: Run `QUICK-FIX-EXAM.sql` if you haven't already
2. Start the development server: `npm run dev`
3. Open browser console (F12) to see detailed logs

---

## Test 1: Verify Timer is Working Correctly

### Steps:
1. **Login** as a student user
2. **Navigate** to available examinations
3. **Start** an exam attempt
4. **Check the timer** - it should show the full duration (e.g., 03:00:00 for 3 hours)
5. **Wait 10-20 seconds** and refresh the page (F5)
6. **Check the timer again** - it should show slightly less time (e.g., 02:59:40)
7. **Check console logs** - look for:
   ```
   Time calculation: {
     startedAt: "2024-12-05T10:30:00.000Z",
     now: "2024-12-05T10:30:20.000Z",
     elapsedSeconds: 20,
     elapsedMinutes: "0.33",
     ...
     remainingSeconds: 10780
   }
   ```

### Expected Results:
- ✅ Timer starts at correct duration
- ✅ Timer decreases by 1 second every second
- ✅ After refresh, timer shows correct remaining time (not 00:00:00)
- ✅ Exam does NOT auto-submit immediately
- ✅ You can answer questions normally

### If Timer Still Shows 00:00:00:
This means the `started_at` timestamp in the database is old. Solution:
1. Go to Supabase dashboard
2. Find your exam attempt in `exam_attempts` table
3. Update the `started_at` column to current timestamp
4. Or simply start a **new** exam attempt

---

## Test 2: Verify All 200 Questions Parse Successfully

### Steps:
1. **Login** as an admin user
2. **Navigate** to Create Examination page
3. **Click** "Upload Questions File"
4. **Select** your `FSO_Sample_MCQ_Test.pdf` with 200 questions
5. **Open browser console** (F12) immediately
6. **Watch the parsing logs**:
   ```
   ========== Processing question 1 ==========
   Found option A with pattern: ...
   ✅ Successfully added question 1
   
   ========== Processing question 2 ==========
   ...
   
   ========================================
   FINAL RESULT: 200 questions successfully parsed
   ========================================
   ```

### Expected Results:
- ✅ Console shows "200 questions successfully parsed" (not 193)
- ✅ All questions appear in the preview list
- ✅ No questions skipped (or minimal skips with clear error messages)

### If Some Questions Are Still Skipped:
Look for lines like:
```
❌ Skipped question 50 - missing: option C, correct answer
   Full block (first 500 chars): [text preview]
```

This tells you exactly:
- Which question number failed
- Which fields are missing (option A/B/C/D or correct answer)
- The actual text that was parsed

**Common Reasons:**
- Missing "Correct Answer:" line in PDF
- One of the options (A/B/C/D) is blank or malformed
- Question text is too short (less than 5 characters)

---

## Test 3: Verify Auto-Submit Only Triggers When Time Expires

### Steps:
1. **Create a test exam** with very short duration (e.g., 1 minute)
2. **Start the exam**
3. **Wait** without answering any questions
4. **Watch** as timer reaches 00:00:00
5. **Check console** for: `Timer reached 0 - auto-submitting`
6. Exam should **automatically submit** and redirect to results page

### Expected Results:
- ✅ Auto-submit ONLY happens when timer reaches 00:00:00
- ✅ Warning appears when less than 1 minute remaining
- ✅ Results page shows time spent = exam duration
- ✅ No unexpected auto-submits during the exam

---

## Debugging Tips

### Enable Detailed Logging:
The console now shows extensive debugging information:

**For Timer Issues:**
```javascript
Time calculation: { ... }
Starting timer countdown with X seconds remaining
⚠️  5 minutes remaining
⚠️  1 minute remaining
Timer reached 0 - auto-submitting
```

**For Parsing Issues:**
```javascript
========== Processing question N ==========
Block text (first 300 chars): ...
Found option A with pattern: ...
Extracted options:
  A: [text]
  B: [text]
  C: [text]
  D: [text]
Found correct answer: X with pattern: ...
✅ Successfully added question N
```

### Common Issues and Solutions:

| Issue | Cause | Solution |
|-------|-------|----------|
| Timer shows 00:00:00 on load | Old `started_at` timestamp | Start a new exam attempt or update DB |
| Exam auto-submits immediately | Same as above | Same as above |
| Some questions skipped | PDF formatting inconsistency | Check console logs for missing fields |
| All questions skipped | PDF not in MCQ format | Ensure PDF follows: "1. Question? A. opt B. opt C. opt D. opt Correct Answer: X" |

---

## Pushing to GitHub

After testing, push your changes:

```bash
git add .
git commit -m "Fix: Timer calculation and PDF parsing (193→200 questions)"
git push origin main
```

## Deploying to Vercel

The changes will auto-deploy if you have Vercel connected to your GitHub repo. If not:

1. Go to Vercel dashboard
2. Click "Deploy" on your project
3. Wait for build to complete
4. Test on production URL

---

## Need Help?

If you encounter issues:

1. Check browser console (F12) for error messages
2. Check Supabase logs for database errors
3. Review `FIXES-TASK-5.md` for technical details
4. Check `QUICK-FIX-EXAM.sql` was run on your database
