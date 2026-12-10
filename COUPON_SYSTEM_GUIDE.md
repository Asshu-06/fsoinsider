# Coupon System Implementation Guide

## Overview
Complete coupon/discount code system allowing admins to create, manage, and track discount codes with flexible rules and applicability across all purchases.

## ✅ Completed Components

### 1. Database Schema (`setup-coupon-system.sql`)
**Tables Created:**
- `coupons` - Stores all coupon codes with rules
- `coupon_usage` - Tracks who used which coupon

**Features:**
- ✅ Discount types: Percentage (%) or Fixed Amount (₹)
- ✅ Usage limits: Unlimited or Limited to X users
- ✅ Validity period: From/To dates
- ✅ Applicability: All items, or specific (Ebooks, Exams, Bundles, Courses, Videos)
- ✅ Minimum purchase amount requirement
- ✅ Maximum discount cap (for percentage discounts)
- ✅ One coupon per user enforcement
- ✅ Usage statistics and tracking

**Helper Functions:**
- `validate_and_apply_coupon()` - Validates coupon and calculates discount
- `apply_coupon_usage()` - Records coupon usage
- `get_coupon_stats()` - Returns statistics for a coupon

### 2. Admin UI (`src/pages/admin/Coupons.jsx`)
**Features:**
- ✅ View all coupons in card grid layout
- ✅ Create new coupons with full configuration
- ✅ Edit existing coupons
- ✅ Delete coupons
- ✅ Toggle active/inactive status
- ✅ View coupon statistics (uses, revenue, discounts given)
- ✅ Visual status indicators (active, expired, upcoming)
- ✅ Usage tracking display (X/100 or X/∞)

**Form Fields:**
- Coupon code (auto-uppercase)
- Description
- Discount type (Percentage/Amount)
- Discount value
- Max discount amount (optional, for percentage)
- Usage limit type (Unlimited/Limited)
- Max uses (if limited)
- Valid from date/time
- Valid until date/time
- Applies to (All/Ebooks/Examinations/Bundles/Courses/Videos)
- Minimum purchase amount
- Active status

### 3. Routing & Navigation
- ✅ Added route: `/admin/coupons`
- ✅ Added to admin sidebar under "Coupons" with Tag icon
- ✅ Positioned after "Purchases" menu item

## 📋 Setup Instructions

### Step 1: Run Database Migration
```sql
-- Run this SQL file in your Supabase SQL Editor
psql -f setup-coupon-system.sql

-- Or execute in Supabase dashboard:
-- Go to SQL Editor → New Query → Paste contents → Run
```

The script will:
1. Create `coupons` and `coupon_usage` tables
2. Set up indexes for performance
3. Create helper functions
4. Configure RLS policies
5. Add sample coupons (optional - remove in production)

### Step 2: Verify Installation
1. Navigate to Admin Panel → Coupons
2. You should see 3 sample coupons (if not removed)
3. Try creating a test coupon
4. Verify it appears in the list

##  Next Steps (User-Facing Implementation)

### TODO 1: Coupon Input Component
Create a reusable component for users to enter and validate coupons at checkout.

**Location:** `src/components/CouponInput.jsx`

**Props:**
- `amount` - Purchase amount
- `itemType` - Type of item being purchased
- `itemId` - ID of the item
- `onApply` - Callback when coupon is applied
- `onRemove` - Callback when coupon is removed

**Features Needed:**
- Input field for coupon code
- "Apply" button
- Validation feedback (success/error messages)
- Display applied discount
- Remove coupon option

### TODO 2: Integrate with Checkout Flow
Update checkout pages to include coupon functionality:

**Files to Update:**
- `src/pages/public/Checkout.jsx`
- Any other purchase/payment pages

**Integration Points:**
1. Add `<CouponInput />` component before payment
2. Call `validate_and_apply_coupon()` function
3. Update price display (original, discount, final)
4. Pass coupon data to payment processing
5. Record usage with `apply_coupon_usage()` on successful payment

### TODO 3: Display Applied Coupons
Show coupon information in:
- Cart page
- Checkout page  
- Order confirmation
- Purchase history
- Receipts/invoices

## 🔒 Security & Validation

### Server-Side Validation
All validation happens in the database function `validate_and_apply_coupon()`:
- ✅ Coupon exists and is active
- ✅ Current date is within validity period
- ✅ Coupon applies to the item type
- ✅ Purchase amount meets minimum requirement
- ✅ User hasn't already used this coupon
- ✅ Usage limit not exceeded
- ✅ Discount calculation with caps

### RLS Policies
- Admins: Full access to all coupons and usage data
- Users: Can view active coupons, see own usage history
- System: Can insert usage records (via authenticated context)

## 📊 Example Coupon Scenarios

### 1. Welcome Discount
```
Code: WELCOME10
Type: Percentage
Value: 10%
Limit: Unlimited
Validity: 30 days
Applies To: All items
```

### 2. Limited Ebook Offer
```
Code: EBOOK100
Type: Amount
Value: ₹100
Limit: 50 users
Validity: 7 days
Applies To: Ebooks only
Min Purchase: ₹500
```

### 3. Bundle Sale
```
Code: BUNDLE25
Type: Percentage
Value: 25%
Max Discount: ₹500
Limit: Unlimited
Validity: 15 days
Applies To: Bundles only
```

## 🧪 Testing Checklist

### Admin Panel Tests
- [ ] Create coupon with all field combinations
- [ ] Edit existing coupon
- [ ] Toggle active/inactive status
- [ ] Delete coupon
- [ ] View coupon statistics
- [ ] Verify expiration status indicators
- [ ] Test usage limit display

### Database Tests
- [ ] Validate coupon function returns correct discount
- [ ] Reject expired coupons
- [ ] Reject coupons used by same user twice
- [ ] Enforce usage limits
- [ ] Respect min purchase requirements
- [ ] Cap percentage discounts correctly
- [ ] Check item type applicability

### User Flow Tests (After TODO completion)
- [ ] Apply valid coupon at checkout
- [ ] Try invalid coupon code
- [ ] Try expired coupon
- [ ] Try coupon on wrong item type
- [ ] Try coupon below min purchase
- [ ] Try using same coupon twice
- [ ] Verify discount calculation
- [ ] Complete purchase with coupon
- [ ] Verify usage increment

## 📝 Admin Usage Guide

### Creating a Coupon

1. Navigate to Admin → Coupons
2. Click "Create Coupon"
3. Fill in the required fields:
   - **Code**: Unique identifier (auto-uppercase)
   - **Discount Type**: Choose Percentage or Amount
   - **Discount Value**: Enter the discount amount
   - **Usage Limit**: Select Unlimited or Limited
   - **Validity**: Set start and end dates
   - **Applies To**: Choose which items can use this coupon
4. Optional fields:
   - Description
   - Max discount amount (for percentage)
   - Minimum purchase amount
5. Toggle "Active" if you want to enable immediately
6. Click "Create Coupon"

### Managing Coupons

**Edit:** Click edit icon on coupon card
**Delete:** Click trash icon and confirm
**Toggle Status:** Click the Active/Inactive badge
**View Stats:** Click "Stats" button to see:
- Total uses
- Total discount given
- Unique users
- Total revenue

### Coupon Status Indicators

- **Green border**: Currently active and valid
- **Yellow border**: Not yet started (future date)
- **Red border**: Expired
- **Gray & faded**: Inactive (manually disabled)

## 🎯 Best Practices

1. **Unique Codes**: Use memorable, uppercase codes (e.g., SAVE20, NEWYEAR)
2. **Clear Descriptions**: Help users understand the offer
3. **Set Limits**: Prevent abuse with usage limits
4. **Test First**: Create inactive coupons to test before going live
5. **Monitor Stats**: Regularly check usage to gauge effectiveness
6. **Expire Old Codes**: Set reasonable expiration dates
7. **Cap Percentages**: Use max discount for large percentage offers
8. **Minimum Amounts**: Prevent abuse on small purchases

## 🔄 Future Enhancements (Optional)

- Multiple coupons per purchase (stackable)
- User-specific coupons (target individual users)
- First-time user coupons
- Referral coupons
- Auto-apply coupons based on cart value
- Coupon campaigns with start/end automation
- Email integration to send coupon codes
- Analytics dashboard with charts
- Export coupon usage reports
- Bulk coupon generation

## 📞 Support

If you encounter issues:
1. Check database migration ran successfully
2. Verify RLS policies are active
3. Check browser console for errors
4. Ensure user has admin role
5. Test with sample coupons first

---

**Status**: ✅ Admin panel complete, awaiting user-facing integration
**Last Updated**: 2024
