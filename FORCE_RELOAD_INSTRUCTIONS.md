# 🔥 FORCE RELOAD - Fix Black Screen Now!

## The Problem
Your browser has cached the OLD version of the code. The fix IS in the code, but your browser isn't loading it.

## ✅ SOLUTION - Do ALL These Steps:

### Step 1: Check for Green Banner
1. Go to: `http://localhost:5173/admin/examinations/b05ebd28-3daf-45b4-b8da-a04bc8b25861/questions`
2. Look at the TOP of the page
3. Do you see a **green banner** that says "✅ Fixed Version Loaded (v2.0 - with enhanced modals)"?

**If YES** → Go to Step 3
**If NO** → Continue to Step 2

---

### Step 2: Force Browser to Reload (Choose ONE method)

#### Method A: Disable Cache in DevTools (BEST)
1. Press `F12` to open DevTools
2. Go to the **Network** tab
3. Check the box that says **"Disable cache"**
4. Keep DevTools OPEN
5. Press `Ctrl + R` to reload
6. Check if green banner appears

#### Method B: Hard Refresh
1. Hold `Ctrl + Shift`
2. Press `R`
3. Release all keys
4. Wait for page to fully load
5. Check if green banner appears

#### Method C: Clear Site Data
1. Press `F12` to open DevTools
2. Go to **Application** tab (Chrome/Edge) or **Storage** tab (Firefox)
3. Click "Clear site data" or "Clear Storage"
4. Click the "Clear" button
5. Close DevTools
6. Press `Ctrl + R` to reload

#### Method D: Incognito/Private Mode (Test)
1. Press `Ctrl + Shift + N` (Chrome/Edge) or `Ctrl + Shift + P` (Firefox)
2. Go to: `http://localhost:5173/admin/examinations/b05ebd28-3daf-45b4-b8da-a04bc8b25861/questions`
3. If it works here, the issue is definitely caching

---

### Step 3: Test the Buttons

Once you see the **green banner**, test the buttons:

1. **Eye Button (Preview)**:
   - Click it
   - Should see a WHITE modal
   - Should show question, options, and explanation

2. **Edit Button (Pencil)**:
   - Click it
   - Should see a WHITE modal with form fields

---

## 🔍 Debugging - Check Console

If buttons still don't work:

1. Press `F12`
2. Click **Console** tab
3. Click the **Eye button**
4. Look for messages starting with "Opening preview modal"
5. If you see them → Modal state is working, it's a CSS/rendering issue
6. If you DON'T see them → JavaScript isn't executing

---

## 🛠️ Nuclear Option - Full Clear

If nothing works:

```bash
# 1. Stop the dev server (Ctrl + C in terminal)

# 2. Clear Vite cache
rm -rf node_modules/.vite

# Windows PowerShell:
Remove-Item -Recurse -Force node_modules\.vite

# 3. Restart dev server
npm run dev -- --force

# 4. In browser:
#    - Close ALL tabs of localhost:5173
#    - Clear browser cache (Ctrl + Shift + Delete)
#    - Open NEW tab
#    - Go to localhost:5173
```

---

## ✅ Success Checklist

- [ ] Green banner visible at top of page
- [ ] Eye button opens WHITE modal (not black)
- [ ] Edit button opens WHITE modal with form
- [ ] Can see question text in modals
- [ ] Can close modal by clicking X or outside
- [ ] Console shows "Opening preview modal" logs

---

## 📸 What You Should See

### When Page Loads:
```
✅ Fixed Version Loaded (v2.0 - with enhanced modals)
```

### When Clicking Eye Button:
- **WHITE** modal appears
- Question text visible
- Options A, B, C, D visible
- Explanation visible at bottom
- Two tabs: "Student View" and "Admin View"

### When Clicking Edit Button:
- **WHITE** modal appears
- Text areas for question and options
- Dropdown for correct answer
- Subject, Topic, Difficulty fields
- Save and Cancel buttons

---

## 🚨 Still Black Screen?

Share these details:

1. **Do you see the green banner?** (Yes/No)
2. **What browser?** (Chrome, Firefox, Edge, etc.)
3. **Did you try Method A (Disable cache in DevTools)?** (Yes/No)
4. **Any console errors?** (Copy/paste them)
5. **Does it work in Incognito mode?** (Yes/No)

---

## 💡 Pro Tip

Keep DevTools open with "Disable cache" checked while developing. This prevents caching issues.

**How to keep it open:**
1. Press `F12`
2. Click the **⋮** (three dots) in DevTools
3. Click "Dock to bottom" or "Dock to right"
4. Go to **Network** tab
5. Check **"Disable cache"**
6. Leave it open while working
