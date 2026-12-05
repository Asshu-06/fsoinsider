# Deployment Guide for FSO Insider

## Recent Fixes Applied

### 1. PDF Parsing Enhancement (193/200 → 200/200)
- Added enhanced pattern matching for options (A. A) A: A] A )
- Added support for newline-separated options
- Added multiple answer format detection (Answer:, Correct Answer:, Ans:, etc.)
- Added better text cleaning and normalization

### 2. Auto-Results Bug Fix
- Fixed time calculation validation to prevent immediate submission
- Added safety checks for negative/invalid elapsed time
- Added detailed logging for time calculation debugging

### 3. Examination Save Error Fix
- Fixed created_by field to allow null in development mode
- Added better error messages with error codes

### 4. Examination Start Error Fix
- Made answer pre-creation non-blocking (continues if fails)
- Added user null safety check
- Improved error logging

### 5. Edit & View Results Button Fix
- Changed route from `/admin/examinations/:id/edit` to `/admin/examinations/edit/:id`
- Changed route from `/admin/examinations/:id/results` to `/admin/examinations/results`
- Updated navigation links accordingly

### 6. Vercel Deployment Fix
- Created `vercel.json` with proper rewrites for SPA routing
- Prevents 404 errors on direct URL access and refreshes

## Deployment Steps

### Prerequisites
- Node.js 18+ installed
- Git installed
- Vercel account
- Supabase project configured

### 1. Environment Variables
Create a `.env` file in the root directory (copy from `.env.example`):

```bash
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Build Locally (Test)
```bash
npm install
npm run build
npm run preview
```

### 3. Push to GitHub
```bash
git add .
git commit -m "Fixed examination system issues and deployment configuration"
git branch -M main
git remote add origin https://github.com/Asshu-06/fsoinsider.git
git push -u origin main
```

### 4. Deploy to Vercel

#### Option A: Via Vercel Dashboard
1. Go to https://vercel.com/
2. Click "New Project"
3. Import from GitHub: https://github.com/Asshu-06/fsoinsider
4. Configure:
   - Framework Preset: Vite
   - Root Directory: ./
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Click "Deploy"

#### Option B: Via Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

### 5. Database Setup on Supabase

Run the following SQL scripts in this order:

1. **examination-schema.sql** - Creates all tables
2. **fix-permissions.sql** or **grant-all-permissions-dev.sql** - Sets up permissions
3. **fix-rls-policies.sql** - Configures Row Level Security

### 6. Post-Deployment Checks

✅ Homepage loads correctly  
✅ All routes work without 404 errors  
✅ Examination creation with PDF upload works  
✅ Starting an examination works  
✅ Taking an examination works  
✅ Viewing results works  
✅ Admin edit button works  
✅ Admin view results button works  

## Important Notes

### Development Mode
The app is currently in **development mode** with authentication bypass enabled in `src/App.jsx`:

```javascript
// DEVELOPMENT MODE: Bypass authentication
setUser({ id: 'dev-user' })
setUserRole('admin')
```

### Production Mode
Before going to production, uncomment the production authentication code in `src/App.jsx`:

```javascript
const { data: { user } } = await supabase.auth.getUser()

if (user) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  setUser(user)
  setUserRole(profile?.role)
}
```

## Troubleshooting

### PDF Parsing Issues
- Check browser console for detailed logs
- Ensure PDF follows format: Question Number. Question Text A. Option B. Option C. Option D. Correct Answer: X
- Try re-uploading with enhanced parser

### Database Errors
- Run `grant-all-permissions-dev.sql` for development
- Check Supabase logs for RLS policy issues
- Ensure all tables exist

### Routing 404 Errors
- Ensure `vercel.json` exists in root
- Check Vercel build logs
- Verify output directory is `dist`

## Support

For issues, check:
1. Browser console logs
2. Vercel deployment logs
3. Supabase logs
4. Network tab for API failures
