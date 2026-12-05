# FSO Insider - Quick Start Guide

## Get Running in 5 Minutes! 🚀

### Step 1: Setup Supabase (2 minutes)

1. **Create Project**
   - Go to [supabase.com](https://supabase.com)
   - Click "New Project"
   - Choose organization, name: "fso-insider"
   - Set database password (save it!)
   - Wait ~2 minutes for setup

2. **Run Database Schema**
   - Click "SQL Editor" in left sidebar
   - Click "New Query"
   - Copy ALL content from `supabase-schema.sql`
   - Paste and click "Run"
   - Should see "Success. No rows returned"

3. **Create Storage Buckets**
   - Click "Storage" in left sidebar
   - Click "New bucket" for each:
     - `courses` ✅ Make public
     - `ebooks` ✅ Make public
     - `vacancies` ✅ Make public
     - `fssai` ✅ Make public
     - `resources` ✅ Make public
     - `blogs` ✅ Make public
     - `settings` ✅ Make public

4. **Get API Keys**
   - Click "Project Settings" (gear icon bottom left)
   - Click "API"
   - Copy "Project URL"
   - Copy "anon public" key

### Step 2: Configure Environment (30 seconds)

Create `.env` file in project root:

```env
VITE_SUPABASE_URL=paste_project_url_here
VITE_SUPABASE_ANON_KEY=paste_anon_key_here
```

**Important:** Replace the placeholder values with your actual Supabase credentials!

### Step 3: Start Development (2 minutes)

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

**Open browser:** `http://localhost:5173`

### Step 4: Create Admin User (1 minute)

1. Click "Register" in top right
2. Fill in:
   - Full Name: Your Name
   - Email: your@email.com
   - Password: (minimum 6 characters)
3. Click "Register"

4. **Make yourself admin:**
   - Go back to Supabase dashboard
   - Click "Table Editor"
   - Click "profiles" table
   - Find your row (by email)
   - Double-click the "role" cell
   - Change "user" to "admin"
   - Press Enter to save

5. **Login as admin:**
   - Click "Log In"
   - Enter your credentials
   - You'll be redirected to `/admin`

## 🎉 You're Done!

### What You Can Do Now:

**As Admin (`/admin`):**
- ✅ View dashboard with stats
- ✅ Add course categories
- ✅ Create courses with images
- ✅ Upload ebooks with PDFs
- ✅ Post vacancy alerts
- ✅ Manage FSSAI updates
- ✅ Upload free resources
- ✅ Write blogs
- ✅ Create FAQs
- ✅ Edit website settings (homepage content)

**As Public User (`/`):**
- ✅ View dynamic homepage
- ✅ Browse all courses
- ✅ View ebooks
- ✅ Search vacancies
- ✅ Read published content

## 📱 Test Your Setup

### 1. Update Homepage Content
1. Login as admin
2. Go to "Website Settings" in sidebar
3. Change "Hero Badge" to "FSO INSIDER 2024"
4. Change "Founder Name" to your name
5. Click "Save Settings"
6. Visit homepage (`/`) - see your changes!

### 2. Add Your First Course
1. Go to "Course" → "Course Category"
2. Click "Add New Category"
3. Name: "Foundation Course", Click "Create"
4. Go to "Course" → "Course"
5. Click "Add New Course"
6. Fill in details:
   - Title: "FSO Complete Guide"
   - Category: Select "Foundation Course"
   - Price: 999
   - Upload an image (any image)
   - Check "Publish this course"
7. Click "Create"
8. Visit `/courses` - see your course!

### 3. Post a Vacancy
1. Go to "Vacancy Alerts"
2. Click "Add New Vacancy"
3. Fill in:
   - Title: "Food Safety Officer Recruitment 2024"
   - Organization: "FSSAI"
   - Location: "All India"
   - Qualification: "B.Sc. in Food Technology"
   - Last Date: Select a future date
   - Check "Publish"
4. Click "Create"
5. Visit `/vacancy-alerts` - see your vacancy!

## 🔧 Common Issues & Fixes

### "Loading..." never completes
- **Fix:** Check your `.env` file has correct Supabase URL and key
- **Verify:** No extra spaces, correct format

### "Error fetching data"
- **Fix:** Ensure you ran `supabase-schema.sql` completely
- **Verify:** Go to Supabase → Table Editor → see all 17 tables

### Images not uploading
- **Fix:** Check storage buckets are created and PUBLIC
- **Verify:** Supabase → Storage → see 7 buckets with green "Public" badge

### Can't login as admin
- **Fix:** Double-check you changed role to "admin" in profiles table
- **Verify:** Supabase → Table Editor → profiles → role column = "admin"

### Build fails
```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
npm run dev
```

## 📚 Next Steps

1. **Customize Design** - Edit Tailwind classes in components
2. **Add Content** - Use admin dashboard to populate
3. **Test Features** - Try all CRUD operations
4. **Deploy** - Use Vercel, Netlify, or your preferred host

## 🆘 Need Help?

**Check these files:**
- `README.md` - Complete documentation
- `SETUP.md` - Detailed setup instructions
- `IMPLEMENTATION_STATUS.md` - What's built vs remaining
- `supabase-schema.sql` - Database structure

**Common Commands:**
```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
```

## 🎯 Pro Tips

1. **Always publish content** after creating to see it on public site
2. **Use search** in admin pages to find records quickly
3. **Check Dashboard** for real-time statistics
4. **Edit Website Settings** to change homepage instantly
5. **Upload high-quality images** for better appearance

---

**Happy Building! 🚀**

If you completed all steps, you now have a fully functional educational platform!
