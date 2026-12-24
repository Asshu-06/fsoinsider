# Exam Questions: Removed Difficulty Level Fields + Fixed Display Order

## Issues Fixed

### Issue 1: Missing Database Columns
The `ManageExamQuestions.jsx` component was trying to use a `difficulty_level` column that doesn't exist in the database schema, causing a PostgreSQL error:

```
Error updating question: {code: 'PGRST204', message: "Could not find the 'difficulty_level' column of 'exam_questions' in the schema cache"}
```

### Issue 2: Missing display_order in Options
When inserting exam question options, the required `display_order` field was missing, causing:

```
Error updating question: {code: '23502', message: "null value in column 'display_order' of relation 'exam_question_options' violates not-null constraint"}
```

## Solutions Applied

### Solution 1: Removed Unused Fields
Instead of adding missing columns to the database, we removed all references to fields that don't exist:
- `difficulty_level` (easy/medium/hard)
- `subject` 
- `topic`

### Solution 2: Added display_order to Options
Added the required `display_order` field when inserting options:
- Option A: display_order = 1
- Option B: display_order = 2
- Option C: display_order = 3
- Option D: display_order = 4

## Changes Made

### 1. Form State (`useState`)
Removed `subject`, `topic`, and `difficulty_level` from the `formData` state initialization.

### 2. Search Filter
Simplified the search filter to only search by `question_text` (removed subject and topic search).

### 3. Database Operations

#### Add Question
Removed from insert:
- `subject: formData.subject || null`
- `topic: formData.topic || null`
- `difficulty_level: formData.difficulty_level`

Added proper required fields:
- `marks: exam?.marks_per_question || 1`
- `display_order: maxQuestionNumber + 1`

#### Add Question Options (FIXED)
Added `display_order` field to each option:
```javascript
if (formData.option_a) optionsToInsert.push({ 
  question_id: questionData.id, 
  option_key: 'A', 
  option_text: formData.option_a, 
  display_order: 1 
})
```

#### Edit Question
Removed from update:
- `subject: formData.subject || null`
- `topic: formData.topic || null`
- `difficulty_level: formData.difficulty_level`

#### Edit Question Options (FIXED)
Added `display_order` field to each option during edit operation.

### 4. UI Components

#### Question List Display
Removed badges showing:
- Subject (purple badge)
- Topic (green badge)
- Difficulty level (colored badge)

#### Add Question Modal
Removed the entire grid section with 3 fields:
- Subject input field
- Topic input field
- Difficulty dropdown

#### Edit Question Modal
Removed the same grid section with 3 fields.

### 5. Form Reset
Removed `subject`, `topic`, and `difficulty_level` from the `resetForm` function.

### 6. Edit Modal Pre-fill
Removed `subject`, `topic`, and `difficulty_level` from the `openEditModal` function.

## Result
The component now works correctly with the existing database schema:
- **exam_questions** table: `question_text`, `question_number`, `marks`, `display_order`, `examination_id`
- **exam_question_options** table: `question_id`, `option_key`, `option_text`, `display_order`
- **exam_answer_keys** table: related answer keys and explanations

## Files Modified
- `/src/pages/admin/ManageExamQuestions.jsx`

## Testing
✅ File compiles without errors
✅ All database constraints are satisfied
✅ Questions can be added with options
✅ Questions can be edited with options

## Errors Resolved
- ✅ PGRST204: "Could not find the 'difficulty_level' column"
- ✅ 23502: "null value in column 'display_order' violates not-null constraint"
