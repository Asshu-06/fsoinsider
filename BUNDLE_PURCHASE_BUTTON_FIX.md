# Bundle Purchase Button Fix

## Issue
Purchased bundles were showing "Buy Now" button instead of "Go to Bundle" or "Access Now" button.

## Root Cause
The application was querying the wrong database table:
- **Wrong table**: `bundle_purchases` (old/deprecated table)
- **Correct table**: `purchases` (unified table that handles ebooks, courses, bundles, and exams)
- **Wrong status column**: `purchase_status` 
- **Correct status column**: `payment_status`

## Changes Made

### 1. ExaminationBundles.jsx
**File**: `src/pages/public/ExaminationBundles.jsx`

**Change**: Updated `fetchUserPurchases` function to query the correct table

```javascript
// BEFORE
const { data, error } = await supabase
  .from('bundle_purchases')
  .select('bundle_id')
  .eq('user_id', userId)
  .eq('purchase_status', 'completed')

// AFTER
const { data, error } = await supabase
  .from('purchases')
  .select('bundle_id')
  .eq('user_id', userId)
  .eq('payment_status', 'completed')
  .not('bundle_id', 'is', null)
```

**Result**: The bundle listing page now correctly identifies purchased bundles and shows:
- "Access Now" button for purchased bundles (green button with CheckCircle icon)
- "Buy Now" button for unpurchased bundles (purple gradient button with ShoppingCart icon)

### 2. ExaminationBundleDetail.jsx
**File**: `src/pages/public/ExaminationBundleDetail.jsx`

**Change 1**: Updated `checkPurchaseStatus` function
```javascript
// BEFORE
const { data, error } = await supabase
  .from('bundle_purchases')
  .select('*')
  .eq('user_id', userId)
  .eq('bundle_id', bundleId)
  .eq('purchase_status', 'completed')

// AFTER  
const { data, error } = await supabase
  .from('purchases')
  .select('*')
  .eq('user_id', userId)
  .eq('bundle_id', bundleId)
  .eq('payment_status', 'completed')
```

**Change 2**: Updated `handlePurchase` function
```javascript
// BEFORE
const { data: existing } = await supabase
  .from('bundle_purchases')
  .select('id')
  .eq('user_id', user.id)
  .eq('bundle_id', bundle.id)
  .eq('purchase_status', 'completed')

// AFTER
const { data: existing } = await supabase
  .from('purchases')
  .select('id')
  .eq('user_id', user.id)
  .eq('bundle_id', bundle.id)
  .eq('payment_status', 'completed')
```

**Result**: The bundle detail page now correctly:
- Shows "Access Your Papers" button for purchased bundles (green button with CheckCircle icon)
- Shows "Buy Now" button for unpurchased bundles (purple gradient button with ShoppingCart icon)
- Prevents duplicate purchases by checking the correct table

### 3. ExaminationResults.jsx
**File**: `src/pages/public/ExaminationResults.jsx`

**Status**: Already using the correct `purchases` table and `payment_status` column ✓

No changes needed.

## Database Schema Context

The application uses a unified `purchases` table (not `bundle_purchases`) that handles all purchase types:
- Ebooks
- Courses  
- Bundles
- Individual Examinations

**Table**: `purchases`
**Key columns**:
- `user_id` - User who made the purchase
- `bundle_id` - Bundle ID (NULL for non-bundle purchases)
- `ebook_id` - Ebook ID (NULL for non-ebook purchases)
- `course_id` - Course ID (NULL for non-course purchases)
- `examination_id` - Exam ID (NULL for non-exam purchases)
- `payment_status` - 'pending', 'completed', 'failed', 'refunded'
- `purchase_type` - 'ebook', 'course', 'bundle', 'exam'

**Check constraint**: Ensures exactly one of the ID columns is set (ebook_id, course_id, bundle_id, or examination_id)

## Testing Checklist

After these changes, verify:
- [ ] Bundle listing page (`/examination-bundles`) shows "Access Now" for purchased bundles
- [ ] Bundle detail page (`/examination-bundles/:id`) shows "Access Your Papers" for purchased bundles
- [ ] "Access Now" and "Access Your Papers" buttons navigate to `/my-examination-papers`
- [ ] "Buy Now" button navigates to bundle detail page or adds bundle to cart
- [ ] Free exam completion promotion does not show for already-purchased bundles
- [ ] Purchase verification prevents duplicate bundle purchases

## Notes

- The old `bundle_purchases` table may still exist in the database for historical data
- All new code should use the unified `purchases` table
- Admin pages may still reference `bundle_purchases (count)` for analytics - this needs separate migration if the old table is removed
