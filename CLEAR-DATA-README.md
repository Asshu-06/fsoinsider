# Clear All Data - Delivery Preparation

This guide helps you clear all test/demo data from your FSO Insider website before delivering it to your client, while keeping all functionality intact.

## 🎯 What This Does

### ✅ PRESERVES (Keeps Working)
- ✅ All database tables and structure
- ✅ All admin features and functionality
- ✅ All RLS policies and security
- ✅ Authentication system (Google Sign-In, etc.)
- ✅ Payment gateway integration (Razorpay)
- ✅ All UI components and pages
- ✅ File upload capabilities
- ✅ Admin dashboard and management tools

### ❌ REMOVES (Clears Data)
- ❌ All e-books and e-book data
- ❌ All courses and course content
- ❌ All blog posts and articles
- ❌ All free resources
- ❌ All FSSAI updates
- ❌ All vacancy alerts
- ❌ All testimonials
- ❌ All user accounts (except admins)
- ❌ All purchase history and transactions
- ❌ All examination data
- ❌ All files in storage buckets
- ❌ All test/demo data

## 📋 Prerequisites

1. Make sure you have Node.js installed
2. You need your Supabase Service Role Key (not just the anon key)

### Get Your Service Role Key

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Settings** > **API**
4. Copy the **service_role** key (NOT the anon key)

## 🚀 Step-by-Step Instructions

### Step 1: Install Dependencies

```bash
cd c:\Users\saile\Desktop\fsoooo\fsoinsider
npm install
```

### Step 2: Add Service Role Key to .env

Open your `.env` file and add this line:

```env
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

Replace `your_service_role_key_here` with your actual service role key from Supabase.

### Step 3: Check Current Data (Optional but Recommended)

Run this to see what data currently exists:

```bash
node check-data-before-clear.js
```

This shows you:
- How many records are in each table
- How many files are in each storage bucket
- Total counts

### Step 4: Clear All Data

**⚠️ WARNING: This cannot be undone! Make sure you have backups if needed.**

```bash
node clear-all-data.js
```

You will be asked to confirm twice:
1. Type `DELETE ALL DATA` to confirm
2. Type `YES` to proceed

The script will:
1. Delete all records from database tables
2. Clear all storage buckets
3. Remove all user accounts (except admins)
4. Show you a summary of what was cleared

## 🔒 Safety Features

- **Double Confirmation**: Requires you to type specific phrases to proceed
- **Admin Preservation**: Keeps admin users (adjustable in the script)
- **Structure Preservation**: Only deletes data, not tables or functionality
- **Clear Logging**: Shows exactly what's being deleted

## 🎁 After Clearing

Your website will be:
- ✅ Completely functional
- ✅ Ready for client delivery
- ✅ Empty of all test data
- ✅ Ready for the client to add content via admin panel

The client can:
- Create e-books and upload PDFs
- Add courses and videos
- Write blog posts
- Upload free resources
- Add FSSAI updates
- Post vacancy alerts
- Manage users
- Process payments
- Everything else via the admin dashboard

## 🔄 Customization

If you want to adjust what gets preserved (e.g., keep certain admin users), edit `clear-all-data.js`:

```javascript
// Line 162: Adjust admin preservation logic
const { error } = await supabase
  .from('users')
  .delete()
  .neq('role', 'admin') // Change this condition as needed
```

## 📞 Support

If you encounter any issues:
1. Check that your Service Role Key is correct
2. Verify you have internet connection to Supabase
3. Make sure no other processes are accessing the database
4. Check the console output for specific error messages

## ⚠️ Important Notes

1. **Backup First**: If there's any data you might need later, export it first
2. **Service Role Key**: Keep this key secret - never commit it to GitHub
3. **Test Environment**: Consider testing this on a staging/test Supabase project first
4. **Admin Credentials**: Make sure you know your admin login credentials before clearing users
5. **No Undo**: Once data is deleted, it cannot be recovered without a backup

## 🎯 Quick Reference

```bash
# Check what will be deleted
node check-data-before-clear.js

# Clear all data
node clear-all-data.js
```

That's it! Your website will be clean and ready for delivery. 🎉
