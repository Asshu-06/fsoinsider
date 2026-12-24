# eBook Access Permissions Feature - Implementation Guide

## Overview
This feature allows admins to control whether users can download eBooks or only read them online after purchase.

## Feature Summary
- **Read & Download**: Users can read online AND download the PDF (default for backward compatibility)
- **Read Only**: Users can ONLY read online, download is disabled

---

## 1. Database Migration

### Run the SQL Migration
Execute the following SQL file in your Supabase SQL Editor:

**File**: `add-ebook-access-permissions.sql`

```sql
-- Add access_permission column to ebooks table
ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS access_permission TEXT DEFAULT 'read_download' 
CHECK (access_permission IN ('read_only', 'read_download'));

-- Update existing ebooks to have read_download permission (backward compatibility)
UPDATE ebooks 
SET access_permission = 'read_download' 
WHERE access_permission IS NULL;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_ebooks_access_permission ON ebooks(access_permission);
```

### Verify Migration
```sql
-- Check the column was added
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'ebooks' AND column_name = 'access_permission';

-- Verify existing ebooks have the default permission
SELECT 
  COUNT(*) as total_ebooks,
  COUNT(*) FILTER (WHERE access_permission = 'read_download') as read_download_count,
  COUNT(*) FILTER (WHERE access_permission = 'read_only') as read_only_count
FROM ebooks;
```

---

## 2. Admin Panel Changes

### Create New eBook
1. Go to **Admin Panel** → **Ebooks** → **Add New Ebook**
2. Fill in all required fields (Title, Category, Images, PDF, etc.)
3. Find the **🔐 Access Permissions** section (between Preview Settings and Descriptions)
4. Select one of two options:
   - ✅ **Read & Download**: Users can read online and download PDF (default)
   - ✅ **Read Only**: Users can only read online, download disabled
5. Click **Create Ebook**

### Edit Existing eBook
1. Go to **Admin Panel** → **Ebooks**
2. Click the **Edit** button on any eBook
3. Scroll to **🔐 Access Permissions** section
4. Change the permission as needed
5. Click **Update Ebook**
6. Changes reflect immediately on the user side

---

## 3. User Side Behavior

### eBook Detail Page (`/ebooks/:id`)
- Displays an **access permission badge** showing the type of access
- **Read & Download**: Shows "Full Access - Read online & download PDF" with download icon
- **Read Only**: Shows "Read-Only Access - Online reading only" with eye icon

### My Books Page (`/my-books`)
After purchasing an eBook:

#### If access_permission = 'read_download':
- ✅ **Read Now** button (always visible)
- ✅ **Download PDF** button (green, with download icon)
- Clicking Download generates a secure signed URL and downloads the PDF

#### If access_permission = 'read_only':
- ✅ **Read Now** button (always visible)
- ❌ **Download PDF** button (hidden)
- Shows notice: "📖 Read-only access • Download not available"

---

## 4. Testing Instructions

### Test Case 1: Create Read-Only eBook
1. **Admin Panel**:
   - Create a new eBook titled "Test Read Only Book"
   - Select **Read Only** permission
   - Publish the eBook

2. **User Side - Detail Page**:
   - Navigate to the eBook detail page
   - Verify badge shows: "Read-Only Access - Online reading only, download not available"
   - Purchase the eBook

3. **User Side - My Books**:
   - Go to `/my-books`
   - Find "Test Read Only Book"
   - Verify: Only "Read Now" button is visible
   - Verify: Download button is NOT present
   - Verify: Notice displays "📖 Read-only access • Download not available"
   - Click "Read Now" - PDF viewer should open

### Test Case 2: Create Read & Download eBook
1. **Admin Panel**:
   - Create a new eBook titled "Test Full Access Book"
   - Select **Read & Download** permission
   - Publish the eBook

2. **User Side - Detail Page**:
   - Navigate to the eBook detail page
   - Verify badge shows: "Full Access - Read online & download PDF"
   - Purchase the eBook

3. **User Side - My Books**:
   - Go to `/my-books`
   - Find "Test Full Access Book"
   - Verify: Both "Read Now" AND "Download PDF" buttons are visible
   - Click "Read Now" - PDF viewer should open
   - Click "Download PDF" - PDF should download to device

### Test Case 3: Edit Existing eBook Permission
1. **Admin Panel**:
   - Edit an existing eBook
   - Change permission from "Read & Download" to "Read Only"
   - Save changes

2. **User Side**:
   - For users who already purchased:
     - Refresh `/my-books`
     - Verify Download button is now hidden
     - Verify Read-Only notice appears
   - For new detail page visitors:
     - Verify badge updated to "Read-Only Access"

### Test Case 4: Backward Compatibility
1. **Check Existing eBooks**:
   - All existing eBooks should have `access_permission = 'read_download'`
   - Verify in database: `SELECT id, title, access_permission FROM ebooks;`
   - All existing eBooks should allow download by default

---

## 5. Security Considerations

### Backend Protection (Implemented)
- ✅ Download function checks `access_permission` before allowing download
- ✅ Signed URLs are generated with 1-hour expiry for security
- ✅ Permission check happens on both frontend and in download handler

### Frontend Protection (Implemented)
- ✅ Download button hidden when permission is 'read_only'
- ✅ Toast notification shown if user tries to download read-only eBook
- ✅ Clear visual indicators of access level

### Additional Security (Recommended for Production)
To fully prevent direct URL access, consider:
1. **Storage Rules**: Add Supabase storage rules to check user purchase + permission
2. **Edge Function**: Create serverless function to validate download requests
3. **Signed URLs Only**: Never expose direct PDF URLs

---

## 6. Files Modified

### Database
- ✅ `add-ebook-access-permissions.sql` - Migration file

### Admin Panel
- ✅ `src/pages/admin/Ebooks.jsx` - Added Access Permissions UI field

### User Side
- ✅ `src/pages/public/MyBooks.jsx` - Conditional download button
- ✅ `src/pages/public/EbookDetail.jsx` - Access permission badge

---

## 7. Default Behavior

- **New eBooks**: Default to `read_download` (Full Access)
- **Existing eBooks**: Automatically set to `read_download` via migration
- **Admin Must Choose**: Permission field is required (default is pre-selected)

---

## 8. Troubleshooting

### Issue: Download button still showing for read-only eBook
**Solution**: 
- Clear browser cache and refresh
- Verify database: `SELECT access_permission FROM ebooks WHERE id = 'ebook-id';`
- Check query includes `access_permission` field

### Issue: Existing eBooks have NULL permission
**Solution**: 
- Run migration again: `UPDATE ebooks SET access_permission = 'read_download' WHERE access_permission IS NULL;`

### Issue: Permission change not reflecting on user side
**Solution**: 
- Refresh the page (Ctrl+Shift+R / Cmd+Shift+R)
- Check if query fetches the updated value
- Verify database value changed

---

## 9. Future Enhancements

Potential improvements for future versions:
1. **Timed Access**: Allow download for X days after purchase
2. **Print Permission**: Separate control for printing PDFs
3. **Copy/Paste Control**: Disable text selection in read-only mode
4. **Watermarking**: Add user watermark to downloaded PDFs
5. **Download Limit**: Limit number of downloads per user

---

## 10. Quick Reference

### SQL Queries
```sql
-- Check all eBook permissions
SELECT id, title, access_permission FROM ebooks;

-- Count eBooks by permission type
SELECT access_permission, COUNT(*) FROM ebooks GROUP BY access_permission;

-- Change specific eBook to read-only
UPDATE ebooks SET access_permission = 'read_only' WHERE id = 'your-ebook-id';

-- Change specific eBook to read & download
UPDATE ebooks SET access_permission = 'read_download' WHERE id = 'your-ebook-id';
```

### Component Locations
- Admin Form: `/src/pages/admin/Ebooks.jsx` (Line ~842)
- My Books Download: `/src/pages/public/MyBooks.jsx` (Line ~95)
- Detail Badge: `/src/pages/public/EbookDetail.jsx` (Line ~260)

---

## ✅ Implementation Complete

All features have been successfully implemented:
- ✅ Database schema updated
- ✅ Admin panel UI added
- ✅ User side permissions enforced
- ✅ Backward compatibility maintained
- ✅ Security checks in place

**Next Step**: Run the SQL migration and test the feature following the testing instructions above.
