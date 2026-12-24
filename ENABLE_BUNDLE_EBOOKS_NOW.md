# ✅ Enable Ebooks in Bundles - Quick Setup

## Good News!  
**The feature is already built!** You just need to run one SQL file.

---

## 🚀 Setup (2 Minutes)

### Step 1: Run Database Migration

1. Open **Supabase Dashboard** (https://supabase.com/dashboard)
2. Go to your project
3. Click **"SQL Editor"** in left sidebar
4. Click **"New Query"**
5. Open the file: `d:\fso\fsoinsider\extend-bundles-with-ebooks.sql`
6. Copy ALL the SQL content
7. Paste it in Supabase SQL Editor
8. Click **"Run"** button
9. ✅ You should see success message

### Step 2: Verify It Worked

Run this test query in SQL Editor:
```sql
SELECT * FROM bundle_ebooks LIMIT 1;
```

If you get results (or empty table), it worked! ✅

---

## 🎉 How to Use

### Add Ebooks to Bundle

1. Go to: `http://localhost:5173/admin/examination-bundles`
2. Click **"Manage"** button on any bundle
3. Click the **"Ebooks"** tab (next to "Exams" tab)
4. Scroll down to **"Add Ebooks to Bundle"** section
5. Click **"Add to Bundle"** on any ebook
6. ✅ Done! Ebook is now in the bundle

### Remove Ebooks from Bundle

1. In the **"Ebooks"** tab
2. Find the ebook in the list (top section)
3. Click the **trash icon** (🗑️)
4. Confirm deletion
5. ✅ Ebook removed from bundle

---

## 📸 What You'll See

### Before SQL Migration:
- Ebooks tab might show error
- Or tab is hidden

### After SQL Migration:
```
┌─────────────────────────────────────┐
│  [ Exams (5) ]  [ Ebooks (0) ]     │
├─────────────────────────────────────┤
│                                     │
│  No ebooks added yet.               │
│  Add ebooks from your library below.│
│                                     │
├─────────────────────────────────────┤
│  Add Ebooks to Bundle               │
│                                     │
│  ┌────┐  ┌────┐  ┌────┐           │
│  │📚 │  │📚 │  │📚 │           │
│  │Book│  │Book│  │Book│           │
│  │₹100│  │₹200│  │₹150│           │
│  │[+] │  │[+] │  │[+] │           │
│  └────┘  └────┘  └────┘           │
└─────────────────────────────────────┘
```

---

## ⚡ Features Included

### For Admin:
- ✅ Add any ebook to any bundle
- ✅ Remove ebooks from bundles
- ✅ See all ebooks in bundle
- ✅ Visual ebook grid with thumbnails
- ✅ Prevents adding same ebook twice

### For Users (Frontend):
- ✅ Purchase bundle gets all ebooks
- ✅ Access ebooks via bundle purchase
- ✅ No separate ebook purchase needed

---

## 🐛 If Something Goes Wrong

### Error: "permission denied"
Run this SQL:
```sql
GRANT SELECT, INSERT, DELETE ON bundle_ebooks TO authenticated;
GRANT SELECT, INSERT, DELETE ON bundle_ebooks TO anon;
GRANT ALL ON bundle_ebooks TO service_role;
```

### Error: "function does not exist"
The SQL migration didn't complete. Try running it again.

### Can't see Ebooks tab
1. Check browser console (F12)
2. Hard refresh (Ctrl+Shift+R)
3. Check SQL migration completed

---

## 📝 Technical Details

### Database Table
```sql
bundle_ebooks
├── id (UUID)
├── bundle_id (UUID → exam_bundles)
├── ebook_id (UUID → ebooks)
├── display_order (INTEGER)
└── created_at (TIMESTAMP)
```

### UI Components
- Tab interface for Exams/Ebooks
- Grid layout for available ebooks
- List view for bundle ebooks
- Add/Remove buttons

### Access Control
- RLS policies enabled
- Admin-only management
- Public can view in published bundles

---

## ✅ Ready to Test!

**Run the SQL migration now and start adding ebooks to your bundles!**

---

**File to run:** `extend-bundles-with-ebooks.sql`  
**Location:** `d:\fso\fsoinsider\`  
**Time needed:** 2 minutes  
**Difficulty:** Easy
