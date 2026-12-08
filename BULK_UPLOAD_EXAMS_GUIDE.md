# Bulk Upload Exams Feature - Quick Guide

## 🎯 What's New

### Admin Side:
1. **Bulk Upload Page** (`/admin/examinations/bulk-upload`)
   - Upload multiple PDF/DOC/Excel files at once
   - Each file = 1 separate exam
   - All exams automatically set as LOCKED (requires payment)
   - Set global settings (price, duration, category) for all exams

### User Side:
2. **Purchased Exams Page** (`/purchased-exams`)
   - Dedicated page showing only purchased exams
   - Shows active vs expired exams
   - Displays days remaining
   - Purchase summary cards

## 📋 How to Use

### Admin - Bulk Upload Multiple Exams:

1. **Navigate**: Admin Dashboard → Examinations → Click "Bulk Upload" button

2. **Set Global Settings** (applies to all uploaded files):
   - **Category**: Select exam category *
   - **Duration**: Minutes for exam (default: 60)
   - **Marks Per Question**: Points per question (default: 1)
   - **Price**: ₹ amount (default: 299)
   - **Access Duration**: Days of access (default: 90)
     - Leave empty for lifetime access
   - **Publish Immediately**: Check to publish right away

3. **Upload Files**:
   - Click "Select Multiple Files"
   - Choose PDF, DOC, DOCX, XLSX, XLS, or CSV files
   - Each file will become a separate exam
   - File name becomes exam title (without extension)

4. **Review Selected Files**:
   - See list of files to upload
   - Remove any unwanted files
   - View file sizes

5. **Upload All**:
   - Click "Upload All Exams" button
   - Watch progress for each file:
     - **Pending** (gray) → Waiting
     - **Processing** (blue, spinning) → Uploading
     - **Success** (green checkmark) → Done!
     - **Error** (red X) → Failed (shows error message)

6. **Result**:
   - All successful exams are automatically:
     - ✅ Created in database
     - ✅ Set as LOCKED (requires payment)
     - ✅ Set with specified price and access duration
     - ✅ Published (if enabled)
     - ✅ Questions extracted and saved

### User - View Purchased Exams:

1. **Navigate**: 
   - Direct link: `/purchased-exams`
   - Or add to navigation menu

2. **View Summary**:
   - **Active Exams**: Not expired
   - **Expired Exams**: Past expiry date
   - **Total Purchased**: All time purchases

3. **Exam Cards Show**:
   - Exam title and category
   - Question count, duration, marks
   - Purchase date
   - Days remaining (or "Lifetime")
   - Expiry date
   - Active/Expired status badge

4. **Start Exam**:
   - Click "Start Test" on active exams
   - Expired exams show "Access Expired" (disabled)

## 🔧 Technical Details

### New Files Created:
1. `src/pages/admin/BulkUploadExams.jsx` - Admin bulk upload page
2. `src/pages/public/PurchasedExams.jsx` - User purchased exams page
3. `BULK_UPLOAD_EXAMS_GUIDE.md` - This guide

### Routes Added:
- **Admin**: `/admin/examinations/bulk-upload`
- **User**: `/purchased-exams`

### Database:
- Uses existing `examinations` table
- Uses existing `user_exam_access` table (from paid mock tests feature)
- All uploaded exams set with:
  - `is_free = false`
  - `requires_payment = true`
  - Specified `price` and `access_duration_days`

## 🎨 Features:

### Admin Bulk Upload:
- ✅ Multiple file upload at once
- ✅ Real-time upload progress per file
- ✅ Auto-extract questions from files
- ✅ Auto-generate exam titles from filenames
- ✅ Global settings for all exams
- ✅ Success/error tracking
- ✅ All exams locked by default

### User Purchased Exams:
- ✅ Separate dedicated page
- ✅ Summary statistics (active/expired/total)
- ✅ Visual status badges (ACTIVE/EXPIRED)
- ✅ Days remaining countdown
- ✅ Purchase date tracking
- ✅ Lifetime access support
- ✅ Direct exam start buttons
- ✅ Disabled buttons for expired exams

## 📝 Example Workflow:

**Admin uploads 10 mock test PDFs:**
1. Goes to Bulk Upload page
2. Sets: Category=FSO, Price=₹299, Duration=90 days
3. Selects 10 PDF files (FSO Mock Test 1.pdf, FSO Mock Test 2.pdf, etc.)
4. Clicks "Upload All Exams"
5. System creates 10 separate locked exams, each with questions from their respective PDF

**User purchases and accesses:**
1. User sees locked exams in Examinations page
2. Purchases "FSO Mock Test 1" for ₹299
3. Gets 90 days access
4. Can view in both:
   - Examinations page (shows UNLOCKED badge)
   - Purchased Exams page (dedicated view)
5. After 90 days, exam shows as EXPIRED in Purchased Exams page

## 🚀 Integration Points:

The bulk upload feature integrates with:
- ✅ Existing examination system
- ✅ Existing payment/purchase system
- ✅ Existing file parsing utilities
- ✅ Existing access control (paid mock tests)
- ✅ Existing exam attempt system

No additional SQL migrations needed if you've already run:
- `setup-paid-mock-tests.sql`

## 💡 Tips:

1. **File Naming**: Use descriptive filenames as they become exam titles
   - Good: "FSO Mock Test 2024 - Paper 1.pdf"
   - Bad: "test1.pdf"

2. **File Quality**: Ensure files have properly formatted questions
   - Follow the existing question format
   - Include options A, B, C, D
   - Mark correct answers

3. **Batch Processing**: Upload similar exams together
   - Group by category
   - Use same pricing/duration for each batch

4. **User Navigation**: Add "Purchased Exams" link to main menu for easy access

## 🎯 Next Steps:

1. Test bulk upload with sample files
2. Add "Purchased Exams" link to user navigation menu
3. Test purchase flow end-to-end
4. Test access expiry (you can manually set dates in database for testing)

Enjoy the new bulk upload feature! 🚀
