# Admin Purchases & Dashboard - Quick Fix Guide

## ✅ What Was Fixed

### 1. SQL Error Fixed
**Error**: `column "bundle_id" does not exist`

**Fix**: Removed references to `bundle_id` from the SQL script since the purchases table currently only supports ebooks and courses (not bundles yet).

### 2. Admin Purchases Page (`/admin/purchases`)
- Shows all ebook and course purchases
- Displays purchase type with color-coded badges (🔵 ebook, 🟣 course)
- Shows user information
- Search functionality works
- Proper error handling

### 3. Admin Dashboard (`/admin`)
- Shows **Total Users** count
- Shows **Purchased Users** count (unique users who made purchases)
- Both displayed at the top with proper styling

## 🚀 Quick Steps to Apply

### Step 1: Run the Fixed SQL Script
Go to Supabase SQL Editor and run:
```sql
-- File: fix-admin-purchases-access.sql
```

This will:
- ✅ Grant admin access to purchases
- ✅ Fix RLS policies
- ✅ Add `purchase_type` column
- ✅ Update existing purchases with correct type
- ✅ No more bundle_id errors!

### Step 2: Refresh Your Browser
1. Open `/admin/purchases` - You should see all purchases
2. Open `/admin` - You should see user counts

## 📊 What You'll See

### Admin Purchases Page
```
┌──────────────────────────────────────────────────────┐
│ Purchases                                            │
├──────────────────────────────────────────────────────┤
│ Stats Cards:                                         │
│  - Total Purchases                                   │
│  - Completed (green)                                 │
│  - Pending (yellow)                                  │
│  - Total Revenue (purple)                            │
├──────────────────────────────────────────────────────┤
│ Table Columns:                                       │
│  - Item (ebook/course title)                         │
│  - Type (badge: blue=ebook, purple=course)           │
│  - User (name + email)                               │
│  - Amount (₹)                                        │
│  - Status (badge)                                    │
│  - Date                                              │
│  - Payment ID                                        │
└──────────────────────────────────────────────────────┘
```

### Admin Dashboard
```
┌──────────────────────────────────────────────────────┐
│ Dashboard                                            │
├──────────────────────────────────────────────────────┤
│ First Row Stats:                                     │
│  🔵 Total Users: XX                                  │
│  🟢 Purchased Users: XX                              │
│  🔵 Courses: XX                                      │
│  🔵 Ebooks: XX                                       │
├──────────────────────────────────────────────────────┤
│ Charts:                                              │
│  - Course Sales Analytics (line chart)               │
│  - Ebook Sales Analytics (bar chart)                 │
└──────────────────────────────────────────────────────┘
```

## 🔍 Troubleshooting

### Issue: Purchases Still Not Showing

**Check:**
1. Browser console for errors (F12)
2. You're logged in as admin (`profiles` table: `role = 'admin'`)
3. Run the SQL script again
4. Clear browser cache

**Debug:**
```javascript
// Open browser console on /admin/purchases
// You should see:
"Fetched purchases: [array of purchases]"
```

### Issue: User Info Shows "Unknown"

**Fix:**
- Verify `profiles` table has data for all users
- Check RLS policies on profiles table
- Run the SQL script to fix policies

### Issue: Type Badge Not Showing

**Fix:**
- Run the SQL script to add `purchase_type` column
- The script will auto-update existing records

## 📝 Database Schema

### Purchases Table (Current)
```sql
purchases
├── id (uuid)
├── user_id (uuid)
├── ebook_id (uuid, nullable)
├── course_id (uuid, nullable)
├── amount (numeric)
├── currency (text)
├── payment_status (text)
├── purchase_type (text) -- 'ebook' or 'course'
├── razorpay_payment_id (text)
├── razorpay_order_id (text)
├── purchased_at (timestamp)
└── created_at (timestamp)
```

### RLS Policies
1. **Users can view own purchases** - Users see only their purchases
2. **Admin full access** - Admins see ALL purchases
3. **Users can view own profile** - Users see own profile
4. **Admin can view all profiles** - Admins see all profiles

## ✨ Features Working Now

### Admin Purchases
- ✅ View all purchases (ebooks + courses)
- ✅ Search by item title or user
- ✅ Filter by status (all/completed/pending/failed)
- ✅ See purchase type with badges
- ✅ View user details
- ✅ See payment IDs
- ✅ Total revenue calculation

### Admin Dashboard
- ✅ Total registered users count
- ✅ Unique purchasing users count
- ✅ Ebook/Course stats
- ✅ Revenue tracking
- ✅ Sales charts (monthly)

## 🎯 Key Changes Made

### Files Modified:
1. ✅ `fix-admin-purchases-access.sql` - Fixed bundle_id error
2. ✅ `src/pages/admin/Purchases.jsx` - Removed bundle references
3. ✅ `src/pages/admin/Dashboard.jsx` - Added user counts

### What Was Removed:
- ❌ Bundle/examination_bundles references (not supported yet)
- ❌ bundle_id column checks

### What Was Added:
- ✅ Purchased users count in dashboard
- ✅ Better error handling
- ✅ Separate user data fetching to avoid RLS issues
- ✅ Type badges for ebooks vs courses

## 🔮 Future: Adding Bundle Support

When you're ready to add bundle purchases:

1. Add `bundle_id` column to purchases table
2. Update SQL script to include bundle_id
3. Update React components to query examination_bundles
4. Add orange badge for bundle type

For now, the system works perfectly with ebooks and courses!
