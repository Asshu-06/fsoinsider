# Bundle System: Ebooks + Mock Tests Package Guide

## Overview
Your FSO Insider platform now supports **comprehensive bundles** containing both **ebooks** and **mock test series (examinations)**. Users can purchase a single bundle and get access to all included content.

---

## How It Works

### Database Structure

```
exam_bundles (Main Bundle Table)
├── id, title, description, price, validity_days, status
│
├─── bundle_exams (Exams in Bundle)
│    └── Links to: examinations table
│
├─── bundle_ebooks (Ebooks in Bundle) ✨ NEW
│    └── Links to: ebooks table
│
└─── bundle_purchases (User Purchases)
     └── Tracks who bought what and access validity
```

---

## Admin Side Workflow

### 1. Create a New Bundle

**Location**: Admin Panel → Bundles → Create Bundle

**Steps**:
1. Enter bundle details:
   - **Title**: "Complete FSO 2025 Prep Package"
   - **Description**: "Get 10 ebooks + 25 mock tests"
   - **Price**: ₹2,999
   - **Original Price**: ₹5,999 (for showing discount)
   - **Validity**: 180 days (or leave blank for lifetime)
   - **Thumbnail**: Upload cover image

2. Click **Create Bundle** (saves as draft)

---

### 2. Add Examinations to Bundle

**After creating bundle**:
1. Go to **Manage Bundle Contents**
2. Click **Add Examinations**
3. Select exams from your examination list:
   - ✅ FSO Mock Test 1
   - ✅ FSO Mock Test 2
   - ✅ FSO Mock Test 3
   - ... (select all you want)
4. Set **display order** (1, 2, 3...)
5. Click **Add to Bundle**

---

### 3. Add Ebooks to Bundle ✨ NEW

**In the same interface**:
1. Click **Add Ebooks**
2. Select ebooks from your ebook library:
   - ✅ FSO Study Material Volume 1
   - ✅ FSO Previous Year Papers
   - ✅ Food Safety Acts & Regulations
   - ... (select all you want)
3. Set **display order** (continuing from exams)
4. Click **Add to Bundle**

---

### 4. Publish Bundle

1. Review bundle contents:
   - 25 Mock Tests ✓
   - 10 Ebooks ✓
   - Price: ₹2,999 ✓
2. Click **Publish Bundle**
3. Bundle is now visible to users

---

## User Side Experience

### 1. Browse Bundles

**Location**: Homepage → Bundles Section

**What Users See**:
```
┌─────────────────────────────────────┐
│  Complete FSO 2025 Prep Package     │
├─────────────────────────────────────┤
│  📚 10 Ebooks                       │
│  📝 25 Mock Tests                   │
│  ⏱️ 180 days validity               │
│                                      │
│  ₹5,999  ₹2,999 (50% OFF)          │
│  [View Details] [Buy Now]           │
└─────────────────────────────────────┘
```

---

### 2. View Bundle Details

**When user clicks "View Details"**:

Shows complete list of contents:

**📚 Included Ebooks (10)**
- FSO Study Material Volume 1
- FSO Previous Year Papers
- Food Safety Acts & Regulations
- ... (7 more)

**📝 Included Mock Tests (25)**
- FSO Mock Test 1 (200 questions)
- FSO Mock Test 2 (200 questions)
- FSO Mock Test 3 (200 questions)
- ... (22 more)

**[Buy Now for ₹2,999]**

---

### 3. Purchase Flow

1. User clicks **Buy Now**
2. Razorpay payment gateway opens
3. User pays ₹2,999
4. Payment verified ✓
5. **Access granted immediately** to:
   - All 10 ebooks
   - All 25 mock tests

---

### 4. Access Content

**After Purchase**:

**My Ebooks Page**:
```
My Purchased Ebooks
├── FSO Study Material Volume 1 [Read]
├── FSO Previous Year Papers [Read]
└── ... (all bundle ebooks unlocked)
```

**My Examinations Page**:
```
My Mock Tests
├── FSO Mock Test 1 [Start Test]
├── FSO Mock Test 2 [Start Test]
└── ... (all bundle exams unlocked)
```

---

## Technical Implementation

### Database Queries

#### Check if user has ebook access via bundle:
```sql
SELECT user_has_ebook_access_via_bundle(
  'user-uuid',
  'ebook-uuid'
);
-- Returns: true/false
```

#### Check if user has exam access via bundle:
```sql
SELECT user_has_exam_access_via_bundle(
  'user-uuid',
  'exam-uuid'
);
-- Returns: true/false
```

#### Get all bundle contents:
```sql
SELECT * FROM get_bundle_contents('bundle-uuid');
-- Returns:
-- content_type | content_id | content_title        | display_order
-- exam         | uuid-1     | FSO Mock Test 1      | 1
-- exam         | uuid-2     | FSO Mock Test 2      | 2
-- ebook        | uuid-3     | Study Material Vol 1 | 3
```

---

## Frontend Components to Update

### 1. Admin Panel

**New/Updated Pages**:
- ✅ `/admin/bundles` - List all bundles
- ✅ `/admin/bundles/create` - Create new bundle
- ✨ **UPDATE**: `/admin/bundles/:id/manage-content` - Add exams **AND ebooks**
- ✨ **UPDATE**: Bundle stats to show ebook count

**UI Changes Needed**:
```jsx
// Add ebook selection interface
<BundleContentManager>
  <TabPanel value="exams">
    <ExamSelector /> {/* Existing */}
  </TabPanel>
  <TabPanel value="ebooks"> {/* NEW */}
    <EbookSelector />
  </TabPanel>
</BundleContentManager>
```

---

### 2. User Pages

**Updated Pages**:
- ✨ **UPDATE**: `/bundles` - Show ebook count in bundle cards
- ✨ **UPDATE**: `/bundles/:id` - Show ebooks list in bundle details
- ✨ **UPDATE**: `/my-ebooks` - Check bundle purchases for access
- ✨ **UPDATE**: `/my-examinations` - Check bundle purchases for access

**Example Bundle Card**:
```jsx
<BundleCard>
  <BundleTitle>{bundle.title}</BundleTitle>
  <BundleStats>
    <Stat icon="📚">{ebookCount} Ebooks</Stat>
    <Stat icon="📝">{examCount} Mock Tests</Stat>
  </BundleStats>
  <Price>{bundle.price}</Price>
  <BuyButton />
</BundleCard>
```

---

## Access Control Logic

### Ebook Access Check (Frontend)
```javascript
// Check if user can access an ebook
const canAccessEbook = async (ebookId) => {
  // 1. Check direct purchase
  const { data: purchase } = await supabase
    .from('purchases')
    .select('*')
    .eq('user_id', userId)
    .eq('ebook_id', ebookId)
    .eq('purchase_status', 'completed')
    .single();
  
  if (purchase) return true;
  
  // 2. Check bundle purchase (NEW)
  const { data: hasAccess } = await supabase
    .rpc('user_has_ebook_access_via_bundle', {
      p_user_id: userId,
      p_ebook_id: ebookId
    });
  
  return hasAccess;
};
```

### Exam Access Check (Frontend)
```javascript
// Check if user can access an exam
const canAccessExam = async (examId) => {
  // Check bundle purchase
  const { data: hasAccess } = await supabase
    .rpc('user_has_exam_access_via_bundle', {
      p_user_id: userId,
      p_exam_id: examId
    });
  
  return hasAccess;
};
```

---

## Example Use Cases

### Use Case 1: FSO Complete Package
```
📦 FSO 2025 Complete Package
├── 📚 10 Ebooks (Study Materials)
├── 📝 50 Mock Tests
├── ₹4,999
└── 365 days validity
```

### Use Case 2: Quick Revision Bundle
```
📦 FSO Last Minute Prep
├── 📚 3 Revision Ebooks
├── 📝 10 Full-Length Tests
├── ₹1,499
└── 90 days validity
```

### Use Case 3: Subject-Specific Package
```
📦 Food Microbiology Mastery
├── 📚 5 Microbiology Ebooks
├── 📝 15 Topic-Wise Tests
├── ₹1,999
└── Lifetime access
```

---

## Migration Steps

### Step 1: Run SQL Migration
```bash
# In Supabase SQL Editor, run:
extend-bundles-with-ebooks.sql
```

### Step 2: Update Admin UI
- Add ebook selector to bundle management
- Update bundle stats to show ebook count
- Add ebook display in bundle preview

### Step 3: Update User UI
- Update bundle cards to show ebook count
- Update bundle detail page to list ebooks
- Add bundle purchase check in ebook/exam access logic

### Step 4: Test
1. Create a test bundle with 2 ebooks + 2 exams
2. Purchase as test user
3. Verify access to all 4 items
4. Check expiry (if validity_days set)

---

## Benefits

✅ **Simplified Pricing**: One bundle = one price  
✅ **Higher Value**: Users get more content for less  
✅ **Better UX**: Single purchase unlocks everything  
✅ **Flexible**: Mix and match any ebooks + exams  
✅ **Scalable**: Easy to create new bundles  

---

## Questions?

The system is now ready. Just:
1. Run the SQL migration
2. Update the admin and user interfaces
3. Start creating bundles!

Need help implementing the UI changes? Let me know!
