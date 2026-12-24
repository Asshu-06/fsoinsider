# Fix: Black Screen When Clicking Eye/Edit Buttons

## Problem
When clicking the **Eye (Preview)** or **Edit** buttons on the Questions page, you see only a black screen with no content.

## ✅ What Was Fixed

### 1. **Enhanced Modal Z-Index**
- Increased z-index to 9999/10000 to ensure modals appear above all other content
- Added inline styles as backup for Tailwind classes

### 2. **Added Click Event Handlers**
- Click outside the modal to close it
- Prevents clicks inside the modal from propagating

### 3. **Explicit Background Colors**
- Added inline `backgroundColor: 'white'` to ensure white background renders
- Added `shadow-2xl` for better visibility

## 🔧 If Still Showing Black Screen

### **Solution 1: Clear Browser Cache** (Most Common Fix)

**Chrome/Edge:**
1. Press `Ctrl + Shift + Delete`
2. Select "Cached images and files"
3. Click "Clear data"
4. OR press `Ctrl + F5` to hard refresh the page

**Firefox:**
1. Press `Ctrl + Shift + Delete`
2. Select "Cache"
3. Click "Clear Now"

### **Solution 2: Stop and Restart Dev Server**

```bash
# Stop the current server (Ctrl + C)
# Then restart:
npm run dev
```

### **Solution 3: Clear Node Modules Cache**

```bash
# Delete node_modules/.vite (if using Vite)
rm -rf node_modules/.vite

# Or restart with clean cache
npm run dev -- --force
```

### **Solution 4: Check Browser Console**

1. Press `F12` to open Developer Tools
2. Click on the **Console** tab
3. Look for any JavaScript errors (red text)
4. If you see errors, share them for further diagnosis

### **Solution 5: Verify the Fix**

Check that `src/pages/admin/ManageExamQuestions.jsx` contains:

```jsx
{/* Preview Modal */}
{showPreviewModal && currentQuestion && (
  <div 
    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" 
    onClick={(e) => {
      if (e.target === e.currentTarget) {
        setShowPreviewModal(false)
        setCurrentQuestion(null)
      }
    }}
    style={{ zIndex: 9999 }}
  >
    <div 
      className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
      style={{ backgroundColor: 'white', zIndex: 10000 }}
      onClick={(e) => e.stopPropagation()}
    >
```

## 🎯 Expected Behavior After Fix

### **Preview Button (Eye Icon):**
- Opens a white modal with:
  - Question number and text
  - All 4 options (A, B, C, D)
  - Correct answer highlighted in green (in admin view)
  - Explanation at the bottom
  - Toggle between Student View and Admin View

### **Edit Button (Pencil Icon):**
- Opens a white modal with:
  - Editable question text field
  - Editable option fields (A, B, C, D)
  - Correct answer dropdown
  - Explanation field
  - Subject, Topic, and Difficulty fields
  - Save and Cancel buttons

## 📱 Testing Checklist

- [ ] Clear browser cache
- [ ] Hard refresh page (Ctrl + F5)
- [ ] Click Eye icon on any question
- [ ] See white modal with question content
- [ ] Click Edit icon on any question  
- [ ] See white modal with edit form
- [ ] Click outside modal to close
- [ ] Click X button to close

## ⚠️ Still Not Working?

If the black screen persists after trying all solutions:

1. Take a screenshot of your browser console (F12 → Console tab)
2. Check the Network tab for any failed requests
3. Verify you're on the correct page: `/admin/examinations/{id}/questions`
4. Share the console errors for further help

## 📝 Technical Details

**Files Modified:**
- `src/pages/admin/ManageExamQuestions.jsx`

**Changes Made:**
- Preview modal: Added defensive z-index and inline styles
- Add modal: Added defensive z-index and inline styles  
- Edit modal: Added defensive z-index and inline styles
- All modals: Added click event handlers for better UX

**Why This Works:**
- Higher z-index ensures modals appear above all content
- Inline styles override any conflicting CSS
- Event handlers prevent accidental clicks and allow easy closing
- Explicit white background ensures visibility
