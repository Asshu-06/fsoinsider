# Comprehensive Schema Fixes Needed

## ✅ COMPLETED FIXES

### 1. Blogs Module
- ✅ `src/pages/public/Blogs.jsx` - Fixed
- ✅ `src/pages/public/BlogDetail.jsx` - Fixed  
- ✅ `src/pages/admin/Blogs.jsx` - Fixed
- **Schema Used:** `blog_title`, `blog_desc`, `blog_img`, `blog_status`, `blog_meta_description`

### 2. Ebooks Public Listing
- ✅ `src/pages/public/Ebooks.jsx` - Fixed
- **Schema Used:** `ebook_title`, `ebook_status`, `featured_image`, `sale_price`, `original_price`

### 3. SafeHtml Component
- ✅ Created `src/components/SafeHtml.jsx` for safe HTML rendering

## 🔧 REMAINING FIXES BY MODULE

### EBOOKS MODULE (Cont'd)

#### EbookDetail.jsx
**File:** `src/pages/public/EbookDetail.jsx`
**Changes Needed:**
```javascript
// Column name fixes:
- title → ebook_title
- slug → ebook_slug
- author → ebook_author
- featured_image_url → featured_image
- pdf_url → ebook_file
- published → (ebook_status = 1)
- description → description (use SafeHtml)
- short_description → short_description (use SafeHtml)

// Image path fix:
featured_image.startsWith('http') ? featured_image : `/${featured_image}`
```

#### Admin Ebooks.jsx
**File:** `src/pages/admin/Ebooks.jsx`
**Changes Needed:**
- Same column mappings as above
- Form state to use ebook_title, ebook_status, etc.
- Toggle publish to use ebook_status (1/0)

### COURSES MODULE

#### Table Schema: `course_lists`
```sql
Columns:
- id, course_uuid, category_id
- course_title (not 'title')
- course_slug
- course_instructor
- course_description (HTML - use SafeHtml)
- featured_image (not 'featured_image_url')
- original_price, sale_price
- course_level, course_duration
- course_status (not 'published') - 1=Active, 0=Inactive
- is_featured
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/public/Courses.jsx`
2. `src/pages/public/CourseDetail.jsx`
3. `src/pages/public/CourseViewer.jsx`
4. `src/pages/admin/Courses.jsx`
5. `src/pages/admin/CourseContent.jsx`
6. `src/pages/admin/CourseVideos.jsx`

### COURSE MODULES

#### Table Schema: `course_modules`
```sql
Columns:
- id, module_uuid, course_id
- module_title (not 'title')
- module_description (HTML)
- video_url
- video_duration
- module_order
- module_status (1=Active, 0=Inactive)
- created_at, updated_at
```

### FREE RESOURCES MODULE

#### Table Schema: `free_resources`
```sql
Columns:
- id, resource_uuid, category_id
- resource_title (not 'title')
- resource_slug
- resource_type (PDF, Video, Document, etc.)
- resource_description (HTML)
- resource_file (file path)
- thumbnail_image
- file_size
- resource_status (1=Active, 0=Inactive)
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/public/FreeResources.jsx`
2. `src/pages/admin/FreeResources.jsx`

### FSSAI UPDATES MODULE

#### Table Schema: `fssai_updates`
```sql
Columns:
- id, fssai_uuid, category_id
- update_title (not 'title')
- update_slug
- update_content (HTML - use SafeHtml)
- featured_image
- document_file (PDF/DOC path)
- update_date
- update_status (1=Active, 0=Inactive)
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/public/FSSAIUpdates.jsx`
2. `src/pages/admin/FSSAIUpdates.jsx`

### VACANCY ALERTS MODULE

#### Table Schema: `vacancy_alerts`
```sql
Columns:
- id, vacancy_uuid
- vacancy_title (not 'title')
- vacancy_slug
- organization_name
- vacancy_description (HTML)
- vacancy_details (HTML)
- application_link
- document_file
- last_date
- vacancy_status (1=Active, 0=Inactive)
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/public/VacancyAlerts.jsx`
2. `src/pages/public/VacancyDetails.jsx`
3. `src/pages/admin/VacancyAlertsManagement.jsx`

### TESTIMONIALS MODULE

#### Table Schema: `testimonials`
```sql
Columns:
- id, testimonial_uuid
- client_name (not 'name')
- client_designation
- client_organization
- testimonial_text (HTML)
- client_image
- rating
- testimonial_status (1=Active, 0=Inactive)
- created_at, updated_at
```

**Files to Fix:**
1. Home page testimonials section
2. `src/pages/admin/Testimonials.jsx`

### FAQ MODULE

#### Table Schema: `frequently_asked_questions`
```sql
Columns:
- id, faq_uuid
- faq_question (not 'question')
- faq_answer (HTML - use SafeHtml)
- faq_category
- faq_order
- faq_status (1=Active, 0=Inactive)
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/admin/FAQ.jsx`
2. FAQ display components

### YOUTUBE PREVIEWS MODULE

#### Table Schema: `youtube_previews`
```sql
Columns:
- id, preview_uuid
- video_title (not 'title')
- video_url (YouTube URL)
- video_thumbnail
- video_description
- video_status (1=Active, 0=Inactive)
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/public/VideoPreviews.jsx`
2. `src/pages/admin/YouTubePreviews.jsx`

### USER & AUTHENTICATION MODULE

#### Table Schema: `users`
```sql
Columns:
- id, user_uuid
- user_name (not just 'name')
- email
- phone
- profile_image
- user_status (1=Active, 0=Inactive)
- email_verified
- created_at, updated_at
```

**Verification Needed:**
- 14 users missing profiles (346 auth users vs 332 profiles)
- Profile table structure
- Role-based access implementation

**Files to Check:**
1. `src/context/AuthContext.jsx`
2. `src/pages/public/AccountProfile.jsx`
3. `src/pages/admin/Users.jsx`

### PURCHASES & PAYMENTS MODULE

#### Table Schema: `user_ebooks`
```sql
Columns:
- id, purchase_uuid
- user_id
- ebook_id
- payment_id
- purchase_date
- purchase_amount
- purchase_status
- created_at, updated_at
```

#### Table Schema: `user_ebook_purchase_transactions`
```sql
Columns:
- id, payment_uuid
- user_id
- ebook_id
- razorpay_order_id
- razorpay_payment_id
- payment_status (pending, completed, failed)
- payment_amount
- created_at, updated_at
```

**Data Discrepancies:**
- Purchases: 203 (old DB) vs 194 (Supabase) - 9 missing
- Payments: 239 (old DB) vs 236 (Supabase) - 3 missing

**Files to Fix:**
1. `src/pages/public/MyBooks.jsx`
2. `src/pages/public/MyCourses.jsx`
3. `src/pages/public/Cart.jsx`
4. `src/pages/public/Checkout.jsx`
5. `src/pages/admin/Purchases.jsx`

### SUPPORT TICKETS MODULE

#### Table Schema: `support_tickets`
```sql
Columns:
- id, ticket_uuid
- user_id
- ticket_subject (not 'subject')
- ticket_message (not 'message')
- ticket_status (open, in_progress, closed)
- priority
- created_at, updated_at
```

#### Table Schema: `support_ticket_comments`
```sql
Columns:
- id
- support_ticket_id
- user_id
- comment_text
- is_admin_reply
- created_at, updated_at
```

**Data Discrepancy:**
- Tickets: 11 (old DB) vs 10 (Supabase) - 1 missing

**Files to Fix:**
1. `src/pages/admin/SupportTickets.jsx`

### ONE-TO-ONE SESSIONS MODULE

#### Table Schema: `one_to_one_sessions`
```sql
Columns:
- id, session_uuid
- user_id
- session_date
- session_time
- session_duration
- session_topic
- session_status (scheduled, completed, cancelled)
- meeting_link
- payment_status
- created_at, updated_at
```

**Files to Fix:**
1. `src/pages/public/BookSession.jsx`
2. `src/pages/admin/Sessions.jsx`

## GLOBAL FIXES NEEDED

### 1. Install DOMPurify
```bash
npm install dompurify isomorphic-dompurify
```

### 2. Create Image Path Helper
**File:** `src/utils/imagePath.js`
```javascript
export function fixImagePath(path) {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  if (path.startsWith('uploads/')) return `/${path}`
  return path
}
```

### 3. Apply SafeHtml Everywhere
Search for all instances of:
- `dangerouslySetInnerHTML`
- HTML content display
- Replace with `<SafeHtml content={...} />`

### 4. Fix All Status Checks
Replace all:
- `.eq('published', true)` → `.eq('{table}_status', 1)`
- `blog.published` → `blog.blog_status === 1`
- `ebook.published` → `ebook.ebook_status === 1`
- etc.

### 5. Fix All Title References
- `blog.title` → `blog.blog_title`
- `ebook.title` → `ebook.ebook_title`
- `course.title` → `course.course_title`
- etc.

### 6. Fix All Image References
- `blog.featured_image_url` → `blog.blog_img`
- `ebook.featured_image_url` → `ebook.featured_image`
- Add error handling for missing images
- Apply `fixImagePath()` helper

## TESTING CHECKLIST

After fixes:
1. ✅ Blogs - Create, Edit, Publish, View
2. ⬜ Ebooks - Browse, View Detail, Purchase Flow
3. ⬜ Courses - Browse, Enroll, View Content
4. ⬜ Free Resources - Download
5. ⬜ FSSAI Updates - View
6. ⬜ Vacancy Alerts - View Details
7. ⬜ Testimonials - Display on homepage
8. ⬜ FAQs - Display
9. ⬜ YouTube Previews - Display
10. ⬜ User Login/Registration
11. ⬜ User Profile
12. ⬜ Purchase History
13. ⬜ Payment Flow
14. ⬜ Support Tickets
15. ⬜ Book Session

## BUILD & DEPLOY

```bash
# Install dependencies
npm install dompurify isomorphic-dompurify

# Test locally
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## PRIORITY ORDER

1. ✅ Blogs (DONE)
2. ✅ Ebooks Listing (DONE)
3. 🔄 Ebook Detail Page (NEXT)
4. 🔄 Admin Ebooks
5. Courses Module
6. User Authentication & Profile
7. Purchase & Payment Flow
8. Free Resources
9. FSSAI Updates
10. Vacancy Alerts
11. Support System
12. Testimonials, FAQs, YouTube Previews
13. Sessions Module
