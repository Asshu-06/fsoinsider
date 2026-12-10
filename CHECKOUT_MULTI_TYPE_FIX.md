# Checkout Multi-Type Support Fix

## Issue
Checkout was failing with error: `insert or update on table "purchases" violates foreign key constraint "purchases_ebook_id_fkey"`

The problem was that the checkout code was trying to insert ALL cart items as ebooks (using `ebook_id` field) regardless of their actual type (ebook vs course).

## Root Cause
The `handleDevelopmentPayment` function was:
1. Always inserting `ebook_id: item.id` for all items
2. Only checking `ebook_id` for existing purchases
3. Not detecting or handling item types (ebook, course, bundle)

## Solution Implemented

### File Modified
`src\pages\public\Checkout.jsx`

### Changes Made

#### 1. Item Type Detection
Added logic to detect item type from cart:
```javascript
const itemType = item.type || 'ebook' // Default to ebook if no type
const isEbook = itemType === 'ebook' || !item.type
const isCourse = itemType === 'course'
```

#### 2. Dynamic Purchase Data Building
Build purchase records based on item type:
```javascript
const purchaseData = {
  user_id: user.id,
  amount: item.sale_price || item.price || 0,
  currency: 'INR',
  payment_status: 'completed',
  purchase_type: itemType,
  razorpay_payment_id: 'dev_payment_' + Date.now(),
  razorpay_order_id: 'dev_order_' + Date.now()
}

// Add the appropriate ID field based on type
if (isEbook) {
  purchaseData.ebook_id = item.id
} else if (isCourse) {
  purchaseData.course_id = item.id
}
```

#### 3. Dynamic Query Building
Check for existing purchases using the correct ID field:
```javascript
const checkQuery = supabase
  .from('purchases')
  .select('id, payment_status')
  .eq('user_id', user.id)

if (isEbook) {
  checkQuery.eq('ebook_id', item.id)
} else if (isCourse) {
  checkQuery.eq('course_id', item.id)
}
```

#### 4. Simplified Flow
Removed the bulk pre-check logic and process each item individually:
- Check if item already purchased
- Skip if completed
- Update if pending/failed
- Insert if new

## Database Requirements

**IMPORTANT**: You must run this SQL migration first:
```sql
-- File: extend-purchases-for-courses-only.sql
```

This migration:
- Makes `ebook_id` nullable
- Adds `course_id` column
- Adds `purchase_type` column
- Creates proper constraints and indexes

## How It Works Now

### For Ebooks
```javascript
{
  user_id: uuid,
  ebook_id: uuid,          // ✓ Set for ebooks
  course_id: null,
  purchase_type: 'ebook',
  amount: 500,
  ...
}
```

### For Courses
```javascript
{
  user_id: uuid,
  ebook_id: null,
  course_id: uuid,         // ✓ Set for courses
  purchase_type: 'course',
  amount: 1000,
  ...
}
```

## Testing

### Test Case 1: Ebook Purchase
1. Add ebook to cart
2. Go to checkout
3. Click "Pay Now"
4. Should create purchase with `ebook_id` set

### Test Case 2: Course Purchase
1. Add course to cart
2. Go to checkout
3. Click "Pay Now"
4. Should create purchase with `course_id` set

### Test Case 3: Mixed Cart
1. Add ebook + course to cart
2. Go to checkout
3. Click "Pay Now"
4. Should create 2 purchases:
   - One with `ebook_id` set
   - One with `course_id` set

### Test Case 4: With Coupon
1. Add items to cart
2. Apply coupon
3. Complete purchase
4. Should apply discount and record coupon usage

## Status
✅ Database migration created
✅ Checkout code fixed to handle multiple types
✅ Dynamic query building implemented
✅ Item type detection added
✅ Coupon system integrated

## Ready to Test!
After running the SQL migration (`extend-purchases-for-courses-only.sql`), the checkout should work for both ebooks and courses.
