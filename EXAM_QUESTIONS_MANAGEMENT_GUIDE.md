# 📝 Examination Questions Management Guide

## Overview

The **Manage Exam Questions** feature provides a complete interface for viewing, adding, editing, and deleting individual questions in examination papers. This is essential for maintaining question banks after bulk uploads and creating custom question sets.

## 🎯 Key Features

### 1. **Preview All Questions**
- View all questions in an examination with their options and correct answers
- See question metadata (subject, topic, difficulty level)
- Search and filter questions
- Visual indicators for correct answers

### 2. **Add New Questions Manually**
- Create questions one at a time
- Add up to 4 options (A, B, C, D)
- Mark the correct answer
- Add explanation for the correct answer
- Categorize by subject, topic, and difficulty

### 3. **Edit Existing Questions**
- Modify question text
- Update options
- Change correct answer
- Update explanations
- Modify metadata (subject, topic, difficulty)

### 4. **Delete Questions**
- Remove individual questions permanently
- Confirmation prompt prevents accidental deletion
- Cascading delete removes options and answer keys

### 5. **Preview Modes**
- **Student View**: See exactly what students will see (without answers)
- **Admin View**: See questions with correct answers and explanations

---

## 📋 How to Use

### Accessing Question Management

1. **Navigate** to Admin Dashboard → Examinations
2. **Click** the green **List icon** (📋) next to any examination
3. You'll be taken to the **Manage Questions** page

---

### Viewing Questions

The main page shows:
- **Examination details** at the top (title, category, duration, marks, status)
- **Search bar** to filter questions by text, subject, or topic
- **Add New Question button** in the top right
- **List of all questions** with:
  - Question number and text
  - All 4 options (A, B, C, D)
  - Correct answer highlighted in green
  - Subject, topic, difficulty tags (if available)
  - Explanation (if provided)
  - Action buttons (Preview, Edit, Delete)

---

### Adding a New Question

1. **Click** "Add New Question" button
2. **Fill in the form**:
   - **Question Text** * (required)
   - **Option A** * (required)
   - **Option B** * (required)
   - **Option C** (optional)
   - **Option D** (optional)
   - **Correct Option** * (select A, B, C, or D)
   - **Explanation** (optional - explain why the answer is correct)
   - **Subject** (optional - e.g., "Mathematics")
   - **Topic** (optional - e.g., "Algebra")
   - **Difficulty** (easy, medium, or hard)
3. **Click** "Add Question"
4. Question is immediately added to the examination

**Tips**:
- At least 2 options (A and B) are required
- You can skip options C and D if needed
- Explanations help students learn from their mistakes
- Subject/topic tagging helps with performance analytics

---

### Editing a Question

1. **Click** the green **Edit icon** (✏️) next to any question
2. **Modify** any fields you want to change
3. **Click** "Update Question"
4. Changes are saved immediately

**You Can Edit**:
- Question text
- All options (A, B, C, D)
- Correct answer
- Explanation
- Subject, topic, difficulty

**Note**: Editing a question does NOT affect past attempts or results

---

### Deleting a Question

1. **Click** the red **Delete icon** (🗑️) next to any question
2. **Confirm** the deletion in the popup
3. Question is permanently deleted

**Warning**:
- Deletion is permanent and cannot be undone
- All associated data (options, answer key) is also deleted
- Question numbers will be re-indexed after deletion

---

### Preview Mode

**Student View** (👁️‍🗨️):
- Shows exactly what students see during the exam
- Options displayed without indicating correct answer
- No explanation visible
- Useful for: checking question clarity, spotting typos

**Admin View** (👁️):
- Shows correct answer highlighted in green
- Displays explanation below options
- Shows all metadata (subject, topic, difficulty)
- Useful for: verifying answers, checking explanations

**How to Use**:
1. Click the blue **Preview icon** (👁️) next to any question
2. Toggle between "Student View" and "Admin View" buttons
3. Close preview when done

---

## 🔄 Workflow Examples

### Example 1: Review Uploaded Questions

**Scenario**: You uploaded 50 questions via Excel file and want to review them

1. Go to **Admin → Examinations**
2. Click the **List icon** next to your exam
3. **Scroll through** all questions
4. Use **Preview** to see student view
5. **Edit** any questions with typos or errors
6. **Delete** duplicate or incorrect questions

---

### Example 2: Manually Create a Custom Exam

**Scenario**: You want to create a 10-question quiz manually

1. Create the examination in **Create Examination** page
2. Click **Manage Questions** after saving
3. Click **Add New Question** 10 times
4. Fill in each question with:
   - Clear question text
   - 4 options
   - Correct answer
   - Helpful explanation
5. Preview each question in **Student View**
6. Publish the examination

---

### Example 3: Update Question After Student Feedback

**Scenario**: Students reported a typo in Question 5

1. Go to **Manage Questions** page
2. **Search** for the question text or scroll to Question 5
3. Click **Edit** button
4. Fix the typo in question text or options
5. Click **Update Question**
6. Optionally add explanation if needed

---

### Example 4: Mix Uploaded and Manual Questions

**Scenario**: You uploaded 40 questions but want to add 10 more manually

1. Upload your 40 questions via Excel
2. Go to **Manage Questions** page
3. Verify the 40 uploaded questions look correct
4. Click **Add New Question**
5. Add your 10 additional questions manually
6. Final exam will have 50 questions (40 uploaded + 10 manual)

---

## 🎨 Visual Indicators

| Color | Meaning |
|-------|---------|
| 🟢 Green | Correct answer option |
| 🔵 Blue | Question number badge |
| 🟣 Purple | Subject tag |
| 🟢 Green tag | Topic tag |
| 🟡 Yellow | Medium difficulty |
| 🟢 Green | Easy difficulty |
| 🔴 Red | Hard difficulty |

---

## 📊 Question Metadata

### Subject
- Used for performance analytics
- Example: "Mathematics", "English", "General Knowledge"
- Helps group questions by domain

### Topic
- Sub-category of subject
- Example: "Algebra", "Grammar", "Current Affairs"
- Enables topic-wise analysis

### Difficulty Level
- **Easy**: Basic concepts, recall-based
- **Medium**: Moderate complexity, application-based
- **Hard**: Complex concepts, analysis required
- Affects question weighting in some scoring systems

---

## 🔍 Search & Filter

The search bar filters questions by:
- Question text content
- Subject name
- Topic name

**Example searches**:
- "pythagorean" → finds questions about Pythagorean theorem
- "algebra" → finds all algebra questions
- "verb" → finds grammar questions about verbs

---

## ⚠️ Important Notes

### Data Integrity
- All changes are saved immediately to the database
- No undo feature - be careful with deletes
- Editing questions does NOT affect past exam attempts

### Question Numbering
- Questions are automatically numbered (Q1, Q2, Q3...)
- Numbers update automatically when you add/delete questions
- Question order is preserved from upload or creation order

### Exam Publishing
- You can edit questions even after the exam is published
- Changes take effect immediately for new attempts
- Past attempts remain unchanged

### Performance Considerations
- Large exams (500+ questions) may load slowly
- Use search to quickly find specific questions
- Consider pagination for very large question banks

---

## 🛠️ Technical Details

### Database Structure
```
exam_questions
├── id (UUID)
├── examination_id (UUID) → links to examination
├── question_text (TEXT)
├── question_number (INT)
├── subject (VARCHAR)
├── topic (VARCHAR)
├── difficulty_level (VARCHAR)

exam_question_options
├── id (UUID)
├── question_id (UUID) → links to question
├── option_key (CHAR: A, B, C, D)
├── option_text (TEXT)

exam_answer_keys
├── id (UUID)
├── question_id (UUID) → links to question
├── correct_option (CHAR: A, B, C, D)
├── explanation (TEXT)
```

### API Operations
- **Fetch Questions**: `GET /exam_questions?examination_id=<id>`
- **Add Question**: `POST /exam_questions`
- **Update Question**: `PATCH /exam_questions/<id>`
- **Delete Question**: `DELETE /exam_questions/<id>`

All operations use Supabase RLS policies for access control.

---

## 🎯 Best Practices

### 1. **Clear Question Text**
- Write questions in simple, unambiguous language
- Avoid double negatives
- Keep questions focused on one concept

### 2. **Balanced Options**
- Make all options plausible
- Keep option lengths similar
- Avoid obvious incorrect answers

### 3. **Helpful Explanations**
- Explain WHY the answer is correct
- Reference concepts or formulas
- Keep explanations concise (2-3 sentences)

### 4. **Consistent Formatting**
- Use consistent capitalization
- Use consistent punctuation
- Maintain similar question structure

### 5. **Metadata Tagging**
- Always add subject and topic for analytics
- Use standardized subject/topic names
- Set appropriate difficulty levels

### 6. **Quality Review**
- Preview all questions in Student View
- Check for typos and formatting
- Verify correct answers are marked
- Test explanations are clear

---

## 🚨 Troubleshooting

### "No questions yet" appears but I uploaded questions
- Check if the exam ID is correct in the URL
- Verify questions were successfully imported
- Check database for exam_questions entries

### Questions are not loading
- Check browser console for errors
- Verify Supabase connection
- Check RLS policies allow question access

### Cannot edit/delete questions
- Ensure you're logged in as admin
- Check RLS policies grant admin permissions
- Verify exam is not locked or archived

### Search not finding questions
- Search is case-insensitive
- Check spelling of search terms
- Try searching by subject/topic instead

---

## 📚 Related Features

- **[Bulk Upload](./BULK_UPLOAD_EXAMS_GUIDE.md)**: Upload multiple question papers at once
- **Preview Questions**: Review questions before publishing
- **Examination Results**: View student performance on questions
- **Performance Analytics**: Analyze question-wise accuracy

---

## 💡 Tips & Tricks

1. **Batch Editing**: For bulk changes, consider editing the database directly via SQL
2. **Question Reuse**: Create a master question bank and duplicate exams
3. **Version Control**: Keep backup exports of your questions
4. **A/B Testing**: Create multiple versions with slight variations
5. **Progressive Difficulty**: Order questions from easy to hard

---

## ✅ Summary

The Manage Exam Questions feature gives you complete control over your examination content:

- ✅ View all questions with answers
- ✅ Add new questions manually
- ✅ Edit existing questions
- ✅ Delete unwanted questions
- ✅ Preview in student/admin mode
- ✅ Search and filter questions
- ✅ Organize by subject/topic
- ✅ Set difficulty levels

**Next Steps**:
1. Navigate to any examination
2. Click "Manage Questions" (green list icon)
3. Start adding, editing, or reviewing questions!

---

**Happy Question Management!** 🎓

