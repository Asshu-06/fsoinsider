# Course Purchase CTA Buttons - Fix Documentation

## Issue
The "Enroll Now" and "Add to Cart" buttons on the course detail page (http://localhost:5173/courses/{id}) were not working - they had no onClick handlers or functionality.

## Root Cause
1. **Missing Event Handlers**: The buttons in `CourseDetail.jsx` were static with no `onClick` handlers
2. **Database Schema Limitation**: The `purchases` table only supported `ebook_id`, not `course_id` or other purchase types
3. **No Purchase Flow**: There was no course purchase logic implemented

## Solution Implemented

### 1. Database Schema Extension (`extend-purchases-for-courses.sql`)

Extended the `purchases` table to support multiple purchase types:

```sql
-- Made ebook_id nullable
ALTER TABLE purchases ALTER COLUMN ebook_id DROP NOT NULL;

-- Added new columns
ALTER TABLE purchases 
  ADD COLUMN course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  ADD COLUMN bundle_id UUID REFERENCES examination_bundles(id) ON DELETE CASCADE,
  ADD COLUMN purchase_type VARCHAR(20) DEFAULT 'ebook';

-- Added constraint to ensure exactly one item type
ALTER TABLE purchases
  ADD CONSTRAINT check_one_item_type CHECK (
    (ebook_id IS NOT NULL AND course_id IS NULL AND bundle_id IS NULL) OR
    (ebook_id IS NULL AND course_id IS NOT NULL AND bundle_id IS NULL) OR
    (ebook_id IS NULL AND course_id IS NULL AND bundle_id IS NOT NULL)
  );

-- Created unique indexes for each purchase type
CREATE UNIQUE INDEX idx_unique_course_purchase 
  ON purchases(user_id, course_id) 
  WHERE course_id IS NOT NULL;
```

### 2. CourseDetail Component Updates (`src/pages/public/CourseDetail.jsx`)

#### Added State Management
- `purchasing` - tracks purchase process
- `hasPurchased` - checks if user already owns the course
- Integrated with `useCart` and `useNavigate`

#### Implemented Functions

**checkPurchaseStatus()**
- Checks if logged-in user has already purchased the course
- Updates UI to show "Go to My Books" if already owned

**handleEnrollNow()**
- Checks authentication (redirects to login if needed)
- Supports both development and production modes
- Handles direct course enrollment/purchase

**handleDevelopmentPurchase()**
- Simulates course purchase in dev mode
- Creates or updates purchase record with status 'completed'
- Uses dev payment IDs (dev_payment_*, dev_order_*)
- Redirects to My Books page

**handleRazorpayPurchase()**
- Loads Razorpay SDK dynamically
- Creates order via Edge Function (`create-course-order`)
- Opens Razorpay payment modal
- Verifies payment via Edge Function (`verify-course-payment`)

**handleAddToCart()**
- Adds course to cart with type 'course'
- Integrates with existing cart system

#### Updated UI
- Buttons now have onClick handlers
- Shows "Processing..." during purchase
- Shows "Go to My Books" if already purchased
- Disables buttons during purchase process
- Hides "Add to Cart" if already purchased

## Files Modified
1. ✅ `extend-purchases-for-courses.sql` - Database schema extension
2. ✅ `src/pages/public/CourseDetail.jsx` - Added purchase functionality

## Setup Instructions

### Step 1: Run Database Migration
Run this SQL in Supabase SQL Editor:
```bash
# File: extend-purchases-for-courses.sql
```

This will:
- Extend purchases table to support courses and bundles
- Add proper constraints and indexes
- Maintain data integrity

### Step 2: Verify Changes
The CourseDetail component is now fully functional with:
- Working "Enroll Now" button
- Working "Add to Cart" button
- Purchase status checking
- Development mode support

## Testing

### Development Mode Testing
1. Navigate to course detail page: `http://localhost:5173/courses/{course-id}`
2. Click "Enroll Now" button
3. If not logged in → redirects to login
4. If logged in → simulates purchase and redirects to My Books
5. Try clicking "Add to Cart" → adds to cart

### Expected Behavior
- ✅ Authentication check before purchase
- ✅ Prevents duplicate purchases
- ✅ Shows appropriate button text based on ownership
- ✅ Disables buttons during processing
- ✅ Redirects to My Books after successful purchase

## Cart Integration
The cart system already supports multiple item types:
- Ebooks (existing)
- Courses (now supported)
- Bundles (ready for future use)

## Notes
- Edge Functions for Razorpay (`create-course-order`, `verify-course-payment`) need to be created for production
- Currently redirects to "My Books" page - a dedicated "My Courses" page can be created later
- Development mode uses simulated payments (safe for testing)

## Next Steps (Optional)
1. Create dedicated "My Courses" page to display purchased courses
2. Implement Razorpay Edge Functions for production:
   - `create-course-order`
   - `verify-course-payment`
3. Update Checkout page to handle course purchases from cart
4. Add course access/enrollment logic
