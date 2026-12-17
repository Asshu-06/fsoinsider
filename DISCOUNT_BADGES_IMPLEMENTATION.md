# Discount Badges Implementation for Courses and Ebooks

## ✅ Implementation Complete

Similar discount badges (like "60% OFF") have been added to both courses and ebooks pages, matching the design from test series bundles.

---

## Changes Made

### 1. Database Schema (`add-discount-to-courses-ebooks.sql`)

**Courses Table:**
- Added `original_price` column (DECIMAL 10,2)
- Nullable field - if NULL or less than price, no discount shown

**Ebooks Table:**
- Already has `original_price` and `sale_price` fields ✅
- No changes needed

---

### 2. Frontend Updates

#### Courses Page (`src/pages/public/Courses.jsx`)
**Added:**
- `getDiscountPercentage()` function to calculate discount
- Red circular "X% OFF" badge in top-left corner
- Original price with strikethrough above selling price
- Badge only shows when discount > 0 and not purchased

**Visual Layout:**
```
┌─────────────────────────┐
│ [60% OFF]        Image  │  ← Badge in top-left
│                         │
│         Purchased       │  ← If purchased, shows in top-right
└─────────────────────────┘
  Category Badge
  Course Title
  Description
  
  ₹999 (strikethrough)     ← Original price (if discount exists)
  ₹499 (bold)              ← Selling price
```

#### Ebooks Page (`src/pages/public/Ebooks.jsx`)
**Added:**
- `getDiscountPercentage()` function to calculate discount
- Red circular "X% OFF" badge in top-left corner
- Badge only shows when discount > 0 and not free

**Visual Layout:**
```
┌─────────────────────────┐
│ [40% OFF]        Image  │  ← Badge in top-left
│                         │
└─────────────────────────┘
  Category Badge
  Ebook Title
  Description
  
  ₹599 (strikethrough)     ← Original price
  ₹359 (bold)              ← Sale price
  
  OR
  
  🎁 FREE (if is_free = true)
```

---

## 3. Badge Design Specifications

### Style
- **Background**: Red (#EF4444 - red-500)
- **Text**: White, bold
- **Shape**: Rounded-full (pill shape)
- **Shadow**: Drop shadow for depth
- **Size**: Small (text-sm)
- **Padding**: px-3 py-1

### Position
- **Top**: 3 (0.75rem from top)
- **Left**: 3 (0.75rem from left)
- **Z-index**: 10 (above image)

### Calculation
```javascript
getDiscountPercentage(original, selling) {
  if (!original || original <= selling) return 0
  return Math.round(((original - selling) / original) * 100)
}
```

**Example:**
- Original: ₹999
- Selling: ₹499
- Discount: ((999 - 499) / 999) × 100 = 50%
- Badge shows: "50% OFF"

---

## 4. Admin Panel Integration

### For Courses
Admins should set both prices when creating/editing courses:
1. **Price**: The selling price (₹499)
2. **Original Price**: The MRP/before discount price (₹999)

### For Ebooks  
Admins already have both fields:
1. **Sale Price**: The selling price (₹359)
2. **Original Price**: The MRP/before discount price (₹599)

---

## 5. Business Logic

### When Badge Shows
- ✅ Original price > Selling price
- ✅ Course/ebook is not free
- ✅ Course is not already purchased (courses only)
- ✅ Discount percentage > 0

### When Badge Doesn't Show
- ❌ No original price set (NULL)
- ❌ Original price ≤ Selling price
- ❌ Ebook is marked as free
- ❌ Course is already purchased

---

## 6. Example Scenarios

### Scenario 1: Course with Discount
```javascript
{
  title: "FSO Complete Course",
  price: 499,
  original_price: 999
}
// Shows: "50% OFF" badge
// Price display: ₹999 (strikethrough) → ₹499 (bold)
```

### Scenario 2: Course without Discount
```javascript
{
  title: "Basic Course",
  price: 299,
  original_price: null
}
// Shows: No badge
// Price display: ₹299 (bold only)
```

### Scenario 3: Ebook with Discount
```javascript
{
  title: "FSO Study Material",
  sale_price: 199,
  original_price: 499
}
// Shows: "60% OFF" badge
// Price display: ₹499 (strikethrough) → ₹199 (bold)
```

### Scenario 4: Free Ebook
```javascript
{
  title: "Sample PDF",
  is_free: true
}
// Shows: No discount badge (but shows "🎁 FREE" badge)
```

---

## 7. Files Modified

### Database
- `add-discount-to-courses-ebooks.sql` - **NEW** Schema migration

### Frontend
- `src/pages/public/Courses.jsx` - Added discount calculation & badge
- `src/pages/public/Ebooks.jsx` - Added discount calculation & badge

---

## 8. Deployment Steps

### Step 1: Run Database Migration
```bash
psql -h your-db-host -U your-user -d your-db -f add-discount-to-courses-ebooks.sql
```

### Step 2: Set Original Prices (Optional)
For existing courses without original prices, you can:
```sql
-- Option A: Set original_price to 1.5x current price
UPDATE courses 
SET original_price = price * 1.5 
WHERE original_price IS NULL AND price > 0;

-- Option B: Manually set for specific courses
UPDATE courses 
SET original_price = 999 
WHERE id = 'course-id-here' AND price = 499;
```

### Step 3: Test
1. Admin creates/edits course with both prices
2. Visit courses page - verify badge appears
3. Visit ebooks page - verify badge appears
4. Test different scenarios (free, no discount, etc.)

---

## 9. Admin Instructions

### To Add Discount to a Course:
1. Go to Admin Panel → Courses
2. Create New Course or Edit Existing
3. Fill in both fields:
   - **Price**: ₹499 (what customer pays)
   - **Original Price**: ₹999 (before discount/MRP)
4. Save
5. Badge will automatically appear: "50% OFF"

### To Remove Discount:
1. Set Original Price = NULL or ≤ Price
2. Badge will disappear
3. Only selling price will show

---

## 10. Benefits

### For Customers
- ✅ Clear visual indication of savings
- ✅ See exact discount percentage
- ✅ Understand value proposition quickly
- ✅ Consistent design across all products

### For Business
- ✅ Highlight promotional pricing
- ✅ Increase conversion rates
- ✅ Create urgency (limited-time offers)
- ✅ Professional, trustworthy appearance

---

## 11. Comparison with Bundles

| Feature | Bundles | Courses | Ebooks |
|---------|---------|---------|---------|
| Discount Badge | ✅ | ✅ | ✅ |
| Badge Style | Red circular | Red circular | Red circular |
| Badge Position | Top-left | Top-left | Top-left |
| Strikethrough Price | ✅ | ✅ | ✅ |
| Auto-calculation | ✅ | ✅ | ✅ |
| Free Items Support | ✅ | N/A | ✅ |

---

## ✨ Summary

Discount badges are now uniformly implemented across:
- 🎯 Test Series (Bundles) - Already had it
- 📚 Courses - **NEW**
- 📖 Ebooks - **NEW**

All products now have consistent, professional discount display that matches your bundle design!

**Visual Result:**
```
Before: ₹499
After:  [60% OFF] ₹999 → ₹499
```

**Perfect! Ready for deployment.** 🚀
