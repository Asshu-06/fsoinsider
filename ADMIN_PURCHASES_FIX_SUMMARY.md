# Admin Purchases & Dashboard Fix - Summary

## Issues Fixed

### 1. **Admin Purchases Page Not Showing Data**
**Problem**: The purchases page was only querying ebooks and not handling courses or bundles.

**Solution**:
- Updated the query to fetch all purchase types: `ebooks`, `courses`, and `examination_bundles`
- Added separate user data fetching to avoid RLS (Row Level Security) issues
- Added proper error handling and console logging
- Updated the UI to display purchase type with color-coded badges

### 2. **Dashboard Missing User Statistics**
**Problem**: Dashboard didn't show total users or unique purchasing users count.

**Solution**:
- Added `purchasedUsers` count (unique users who made at least one purchase)
- Moved "Total Users" and "Purchased Users" to the top of the stats cards
- Added color coding: Total Users (blue), Purchased Users (green)

## Changes Made

### File: `src/pages/admin/Purchases.jsx`

#### Query Update
```javascript
const { data, error} = await supabase
  .from('purchases')
  .select(`
    *,
    ebook:ebooks(id, title),
    course:courses(id, title),
    bundle:examination_bundles(id, title)
  `)
  .order('purchased_at', { ascending: false })
```

#### User Data Fetching (to avoid RLS issues)
```javascript
const purchasesWithUsers = await Promise.all(
  (data || []).map(async (purchase) => {
    const { data: userData } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', purchase.user_id)
      .single()

    return {
      ...purchase,
      user: userData || { email: 'Unknown', full_name: 'Unknown' }
    }
  })
)
```

#### UI Updates
- Added "Type" column to show purchase type (ebook, course, bundle)
- Color-coded badges:
  - 🔵 Blue: Ebooks
  - 🟣 Purple: Courses
  - 🟠 Orange: Bundles
- Improved search to include course and bundle titles
- Better error handling with fallback to "Unknown"

### File: `src/pages/admin/Dashboard.jsx`

#### New Statistics
```javascript
const uniquePurchasedUsers = new Set(purchases.map(p => p.user_id)).size

setStats({
  ...
  users: usersRes.count || 0,
  purchasedUsers: uniquePurchasedUsers,
  ...
})
```

#### Stats Card Reordering
Now shows in this order:
1. **Total Users** (all registered users)
2. **Purchased Users** (users who made at least one purchase)
3. Courses
4. Ebooks
5. Course Purchases
6. Ebook Purchases
7. Total Revenue
8. FSSAI Updates
9. Vacancy Alerts
10. Free Resources
11. FAQ
12. Blogs

### File: `fix-admin-purchases-access.sql`

Created a comprehensive SQL script to fix database permissions:

#### Permissions Granted
- SELECT access to purchases table for authenticated users
- SELECT access to profiles table for authenticated users
- SELECT access to ebooks, courses, and examination_bundles tables

#### RLS Policies Created/Updated
1. **Users can view own purchases** - Users can only see their own purchase records
2. **Admin full access to purchases** - Admins can see ALL purchases
3. **Users can view own profile** - Users can see their own profile
4. **Admin can view all profiles** - Admins can see all user profiles

#### Schema Updates
- Ensures `purchase_type` column exists in purchases table
- Updates existing purchases to set purchase_type based on `ebook_id`, `course_id`, or `bundle_id`

## How to Apply the Fix

### Step 1: Run the SQL Script
```bash
# In Supabase SQL Editor, run:
fix-admin-purchases-access.sql
```

### Step 2: Verify Changes
The changes to React components are already applied. Just refresh your admin dashboard:

1. Go to `/admin/purchases` - You should now see all purchases with type badges
2. Go to `/admin` - You should see "Total Users" and "Purchased Users" counts at the top

### Step 3: Test
1. **Test Purchases Page**:
   - Verify all purchases are visible (ebooks, courses, bundles)
   - Test search functionality with user names and item titles
   - Test filter by status (completed, pending, failed)
   - Verify user information displays correctly

2. **Test Dashboard**:
   - Verify "Total Users" count matches user registrations
   - Verify "Purchased Users" shows unique users who made purchases
   - Verify revenue calculations are correct

## Expected Results

### Admin Purchases Page
- ✅ Shows ALL purchases (ebooks, courses, bundles)
- ✅ Displays purchase type with color-coded badges
- ✅ Shows user information (name and email)
- ✅ Search works across all purchase types
- ✅ Revenue calculations include all purchase types

### Admin Dashboard
- ✅ Shows total registered users count
- ✅ Shows unique purchasing users count
- ✅ Both user metrics prominently displayed at top
- ✅ All statistics update in real-time

## Database Changes Summary

### Tables Affected
- `purchases` - Added/updated `purchase_type` column
- `profiles` - Updated RLS policies for admin access
- `ebooks`, `courses`, `examination_bundles` - Granted SELECT permissions

### New Policies
- Admin full access to purchases
- Admin can view all profiles
- Users can view own purchases
- Users can view own profile

## Troubleshooting

### Issue: Purchases Still Not Showing

**Solution**:
1. Check browser console for errors
2. Verify you're logged in as admin (check `profiles` table: `role = 'admin'`)
3. Run the SQL script again to ensure permissions are set
4. Clear browser cache and reload

### Issue: User Information Shows "Unknown"

**Solution**:
1. Verify the `profiles` table has data for all users
2. Check RLS policies on profiles table
3. Verify user_id in purchases matches id in profiles

### Issue: Purchase Type Not Showing

**Solution**:
1. Run the SQL script to add `purchase_type` column
2. The script will auto-populate based on `ebook_id`, `course_id`, `bundle_id`
3. Future purchases will automatically set the type

## Notes

- The admin user is determined by `role = 'admin'` in the `profiles` table
- Development mode (in App.jsx) bypasses auth for admin routes
- All monetary values are in INR (₹)
- Purchase dates use `purchased_at` column (falls back to `created_at` if null)

## Future Enhancements

Consider adding:
- Export purchases to CSV/Excel
- Purchase analytics by date range
- User purchase history view
- Refund management
- Bulk purchase status updates
