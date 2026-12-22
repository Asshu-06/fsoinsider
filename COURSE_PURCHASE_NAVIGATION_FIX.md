# Course Purchase Navigation Fix

## Issues Fixed
1. ✅ Purchased courses now navigate to `/my-courses` instead of `/my-books`
2. ✅ Created dedicated "My Courses" page for purchased courses
3. ✅ Courses listing page now shows purchased courses with "Access Course" button
4. ✅ Course detail page button text updated to "Go to My Courses"

## Changes Made

### 1. Created MyCourses Component
**File**: `src/pages/public/MyCourses.jsx` (NEW)

**Features**:
- Displays all purchased courses for logged-in user
- Fetches from `purchases` table with `course_id` filter
- Shows payment success banner when redirected after purchase
- Each course card shows:
  - Course image
  - Category badge
  - Title and description
  - Purchase date
  - "Start Learning" button that navigates to course detail page
- Empty state with link to browse courses
- Proper authentication checks and error handling

**Query Logic**:
```javascript
const { data, error } = await supabase
  .from('purchases')
  .select(`
    *,
    course:courses(
      id,
      title,
      description,
      image_url,
      price,
      published,
      course_categories(name)
    )
  `)
  .eq('user_id', userId)
  .eq('payment_status', 'completed')
  .not('course_id', 'is', null)
  .order('purchased_at', { ascending: false })
```

### 2. Added Route for My Courses
**File**: `src/App.jsx`

**Changes**:
1. Added import: `import MyCourses from './pages/public/MyCourses'`
2. Added route: `<Route path="my-courses" element={<MyCourses />} />`

**Result**: The `/my-courses` route now properly renders the MyCourses component

### 3. Updated CourseDetail Component
**File**: `src/pages/public/CourseDetail.jsx`

**Changes Made**:

**Navigation Updates** (4 locations):
```javascript
// BEFORE: navigate('/my-books')
// AFTER:  navigate('/my-courses')

// 1. In handleEnrollNow()
if (hasPurchased) {
  navigate('/my-courses')  // ✓ Changed
  return
}

// 2. In handleDevelopmentPurchase()
alert('Development Mode: Course purchase simulated successfully!')
navigate('/my-courses?payment=success')  // ✓ Changed

// 3. In handleRazorpayPurchase()
alert('Payment successful! Course enrolled.')
navigate('/my-courses?payment=success')  // ✓ Changed

// 4. In render - button onClick
onClick={() => navigate('/my-courses')}  // ✓ Changed
```

**Button Text**: Already correctly says "Go to My Courses" ✓

### 4. Updated Courses Listing Page
**File**: `src/pages/public/Courses.jsx`

**Changes**:

**Added State Management**:
```javascript
const navigate = useNavigate()
const [user, setUser] = useState(null)
const [userPurchases, setUserPurchases] = useState(new Set())
```

**Added Purchase Checking**:
```javascript
const checkUser = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  setUser(user)
  
  if (user) {
    fetchUserPurchases(user.id)
  }
}

const fetchUserPurchases = async (userId) => {
  const { data, error } = await supabase
    .from('purchases')
    .select('course_id')
    .eq('user_id', userId)
    .eq('payment_status', 'completed')
    .not('course_id', 'is', null)

  if (error) throw error
  const purchasedIds = new Set(data.map(p => p.course_id))
  setUserPurchases(purchasedIds)
}

const hasPurchased = (courseId) => {
  return userPurchases.has(courseId)
}
```

**Updated Course Cards**:
- Added "Purchased" badge (green) on course thumbnails for purchased courses
- Changed button from "View Details" to "Access Course" for purchased courses
- "Access Course" button navigates to `/my-courses` instead of course detail page
- Uses green button styling (`bg-green-600`) for purchased courses

**Visual Changes**:
```javascript
{purchased && (
  <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
    <CheckCircle className="w-4 h-4" />
    Purchased
  </div>
)}

{/* Button */}
{purchased ? (
  <button
    onClick={() => navigate('/my-courses')}
    className="px-4 py-2 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition text-[13px] md:text-[14px] font-body flex items-center gap-1"
  >
    <CheckCircle className="w-4 h-4" />
    Access Course
  </button>
) : (
  <Link
    to={`/courses/${course.id}`}
    className="px-4 py-2 bg-navy text-white font-semibold rounded-lg hover:bg-navy-deep transition text-[13px] md:text-[14px] font-body"
  >
    View Details
  </Link>
)}
```

## User Experience Flow

### Before Purchase:
1. User browses `/courses` → sees "View Details" button
2. Clicks course → goes to `/courses/:id` detail page
3. Clicks "Buy Now" or "Add to Cart"
4. Completes payment
5. Redirects to `/my-courses?payment=success` ✅ FIXED

### After Purchase:
1. User browses `/courses` → sees "Purchased" badge and "Access Course" button ✅ NEW
2. Clicks "Access Course" → goes to `/my-courses` ✅ NEW
3. OR clicks on course from `/my-courses` → goes to course detail page
4. Course detail page shows "Go to My Courses" button ✅ FIXED

### My Courses Page:
1. User visits `/my-courses` or clicks "My Courses" in header ✅ NEW
2. Sees all purchased courses with purchase dates
3. Clicks "Start Learning" → goes to course detail page
4. Can re-visit course content anytime

## Header Navigation

The Header component already has the "My Courses" link:
```javascript
<Link to="/my-courses" className="...">
  <GraduationCap className="w-4 h-4" />
  My Courses
</Link>
```

This now properly navigates to the new MyCourses page. ✅

## Database Schema

Uses the unified `purchases` table:
- Table: `purchases`
- Filter: `course_id IS NOT NULL`
- Status: `payment_status = 'completed'`
- Relationship: Joins with `courses` table for course details

## Testing Checklist

After these changes, verify:

### Course Purchase Flow:
- [ ] Purchase a course (dev mode or Razorpay)
- [ ] Verify redirect to `/my-courses?payment=success`
- [ ] Verify success banner shows on My Courses page
- [ ] Verify purchased course appears in list

### My Courses Page:
- [ ] Navigate to `/my-courses` from header
- [ ] See all purchased courses
- [ ] Course cards show correct info (title, description, category, purchase date)
- [ ] "Start Learning" button navigates to course detail page
- [ ] Empty state shows when no courses purchased

### Courses Listing Page:
- [ ] Browse `/courses`
- [ ] Purchased courses show "Purchased" green badge
- [ ] Purchased courses show "Access Course" button (green)
- [ ] Un-purchased courses show "View Details" button (navy blue)
- [ ] "Access Course" button navigates to `/my-courses`

### Course Detail Page:
- [ ] Visit a purchased course detail page
- [ ] Button shows "Go to My Courses" (green button)
- [ ] Button navigates to `/my-courses`
- [ ] Un-purchased courses show "Buy Now" and "Add to Cart" buttons

## Notes

- **Separation of Concerns**: 
  - `/my-books` → Purchased ebooks
  - `/my-courses` → Purchased courses
  - `/my-examination-papers` → Purchased exam bundles

- **Consistency**: The implementation follows the same pattern as bundles:
  - Shows purchase status on listing pages
  - Different button text/color for purchased items
  - Dedicated "My [Item]" page for each content type

- **Future Enhancement Ideas**:
  - Course progress tracking
  - Continue learning from where user left off
  - Course completion certificates
  - Course reviews and ratings
  - Video lesson integration

## Related Files

- ✅ Created: `src/pages/public/MyCourses.jsx`
- ✅ Modified: `src/App.jsx`
- ✅ Modified: `src/pages/public/CourseDetail.jsx`
- ✅ Modified: `src/pages/public/Courses.jsx`
- ✅ Existing (No changes): `src/components/public/Header.jsx` (already had link)
