# ⚡ Quick Fix Steps - Black Screen Issue

## Do These Steps IN ORDER:

### Step 1: Hard Refresh Your Browser
Press `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)

This forces the browser to reload all files, bypassing the cache.

---

### Step 2: If Still Black - Restart Dev Server

1. Go to your terminal where the dev server is running
2. Press `Ctrl + C` to stop it
3. Run: `npm run dev`
4. Wait for it to say "ready" or show the localhost URL
5. Refresh the browser page

---

### Step 3: If Still Black - Clear Browser Data

**Chrome/Edge:**
1. Press `Ctrl + Shift + Delete`
2. Select:
   - ✅ Cached images and files
   - ✅ Cookies and other site data (optional)
3. Time range: "Last hour"
4. Click "Clear data"

---

### Step 4: Check If Fix Was Applied

Open `src/pages/admin/ManageExamQuestions.jsx` and search for:

```
z-[9999]
```

If you find it → Fix is applied ✅
If NOT found → The file wasn't saved properly, run git status to check

---

### Step 5: Test The Fix

1. Go to: http://localhost:5173/admin/examinations
2. Click on any exam's "Manage Questions" button (green list icon)
3. Click the **Eye icon** (blue) on any question
4. You should see a WHITE modal with the question content

---

## 🎯 Still Not Working?

Run this command in your terminal:

```bash
npm run dev -- --force
```

This will force a clean rebuild of all assets.

---

## 💬 Need More Help?

Share this information:
1. What browser are you using? (Chrome, Firefox, Edge, etc.)
2. Did you do a hard refresh? (Ctrl + Shift + R)
3. Did you restart the dev server?
4. Any error messages in browser console? (Press F12 to check)
