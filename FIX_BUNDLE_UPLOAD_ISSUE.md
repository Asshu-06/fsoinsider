# Fix Bundle Thumbnail Upload Issue

## Problem
Getting error: `StorageApiError: new row violates row-level security policy` when uploading bundle thumbnails.

## Root Cause
Your `App.jsx` has development mode enabled which bypasses authentication:
```javascript
// DEVELOPMENT MODE: Bypass authentication
setUser({ id: 'dev-user' })
setUserRole('admin')
```

Storage policies require real authentication, so the upload fails even though you're logged in as a "dev-user".

---

## Solution Options

### Option 1: Disable Storage RLS (Quick Fix - Development Only)

**Use this if you want to keep development mode in App.jsx**

1. Open Supabase SQL Editor
2. Run the file: `disable-bundle-storage-rls-dev.sql`
3. This removes all authentication checks from the storage bucket
4. ⚠️ **WARNING**: This is insecure - only use in development

**Pros:**
- Quick fix
- Keep dev mode in App.jsx

**Cons:**
- Not secure
- Must remember to re-enable RLS in production

---

### Option 2: Enable Real Authentication (Recommended)

**Better approach - works like production**

#### Step 1: Comment Out Dev Mode in App.jsx

Open `src/App.jsx` and find this code (around line 85):

```javascript
// DEVELOPMENT MODE: Bypass authentication
// Comment out these lines in production
setUser({ id: 'dev-user' })
setUserRole('admin')
setLoading(false)
return
```

Change it to:

```javascript
// DEVELOPMENT MODE: Bypass authentication
// Comment out these lines in production
// setUser({ id: 'dev-user' })
// setUserRole('admin')
// setLoading(false)
// return
```

#### Step 2: Create Admin User in Supabase

1. Go to Supabase Dashboard > Authentication > Users
2. Click "Add user" > "Create new user"
3. Enter:
   - Email: your@email.com
   - Password: your-password
   - Auto Confirm User: ✅ (checked)
4. Click "Create user"

#### Step 3: Set User Role to Admin

1. Copy the user ID from the users table
2. Go to Supabase SQL Editor
3. Run this query (replace YOUR_USER_ID):

```sql
-- Make user an admin
UPDATE profiles 
SET role = 'admin' 
WHERE id = 'YOUR_USER_ID';

-- If profiles table doesn't have the user, insert it:
INSERT INTO profiles (id, role)
VALUES ('YOUR_USER_ID', 'admin')
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

#### Step 4: Run Storage Fix SQL

Run this in SQL Editor:
```sql
-- From fix-bundle-storage-dev-mode.sql
-- This allows authenticated users to upload
```

Or just run the file: `fix-bundle-storage-dev-mode.sql`

#### Step 5: Login & Test

1. Restart your dev server: `npm run dev`
2. Go to `/login`
3. Login with the email/password you created
4. Navigate to Admin > Examination Bundles
5. Create new bundle with thumbnail
6. Upload should work now! ✅

**Pros:**
- Secure
- Works like production
- Tests real authentication flow

**Cons:**
- Requires creating admin user
- Need to login each time

---

## Quick Start (Easiest)

**If you just want it to work right now:**

1. Run `disable-bundle-storage-rls-dev.sql` in Supabase SQL Editor
2. Refresh your page
3. Try uploading thumbnail again
4. Should work! ✅

**Remember:** Re-enable RLS before going to production!

---

## Troubleshooting

### Still getting RLS error after running SQL?
- Check in Supabase Dashboard > Storage > exam-bundles > Policies
- Should see policies like "Dev: Anyone can upload bundle thumbnails"
- If not, the SQL might not have run correctly

### Bucket doesn't exist?
1. Go to Supabase Dashboard > Storage
2. Click "Create new bucket"
3. Name: `exam-bundles`
4. Public: ✅ Yes
5. File size limit: 5MB
6. Allowed types: image/jpeg, image/jpg, image/png, image/webp
7. Then run the SQL fix again

### Upload works but thumbnail doesn't display?
- The bucket must be "Public"
- Check in Storage settings
- If private, toggle to public

---

## Production Deployment

Before going live:

1. ✅ Comment out dev mode in App.jsx
2. ✅ Run `setup-exam-bundles-storage.sql` (not the dev version)
3. ✅ Verify RLS policies check for admin role
4. ✅ Test with real admin user login

---

## Summary

| Solution | Speed | Security | Recommended |
|----------|-------|----------|-------------|
| Disable RLS (Option 1) | ⚡ Fast | ⚠️ Low | Dev only |
| Real Auth (Option 2) | 🕐 Slower | ✅ High | Yes |

**Choose Option 1 for quick testing, Option 2 for proper setup.**
