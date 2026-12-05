# Requirements Document

## Introduction

This document specifies the requirements for fixing four critical bugs in the FSO Insider examination system. The system is a React-based online examination platform using Supabase as the backend, deployed on Vercel. The bugs affect PDF parsing accuracy, automatic result display, examination saving, and examination starting functionality. Additionally, Row Level Security (RLS) policies need review to ensure production readiness.

## Glossary

- **Examination_System**: The FSO Insider online examination platform built with React 19.3.1, Vite, Supabase, React Router, and TailwindCSS
- **PDF_Parser**: The fileParser.js utility module responsible for extracting MCQ questions from PDF files using pdfjs-dist library
- **Results_Display**: The ExaminationResults.jsx component that shows exam results after completion
- **Exam_Saver**: The CreateExamination.jsx component responsible for creating and saving examination records to Supabase
- **Exam_Starter**: The ExaminationInstructions.jsx component responsible for creating exam attempt records
- **RLS_Policy**: Row Level Security policy in Supabase PostgreSQL database that controls data access permissions
- **MCQ_Question**: A multiple-choice question with four options (A, B, C, D), question text, and correct answer
- **Exam_Attempt**: A record in the exam_attempts table representing a user's attempt at taking an examination
- **Question_Extraction_Rate**: The ratio of successfully parsed questions to total questions in a PDF, expressed as a fraction (e.g., 193/200)
- **Auto_Display_Bug**: The issue where examination results appear immediately without user action
- **Supabase_Client**: The database client library used to interact with Supabase backend

## Requirements

### Requirement 1: PDF Question Parsing Accuracy

**User Story:** As an admin, I want to upload PDF files containing examination questions and have all questions extracted accurately, so that I can create examinations without manual data entry.

#### Acceptance Criteria

1. WHEN a PDF file containing 200 MCQ questions is uploaded, THE PDF_Parser SHALL extract at least 198 questions correctly
2. WHEN the PDF_Parser extracts text from PDF pages, THE PDF_Parser SHALL sort text items by Y-position with 5-pixel threshold for line detection
3. WHEN the PDF_Parser detects MCQ patterns, THE PDF_Parser SHALL recognize question numbers followed by question text, options A through D, and correct answer
4. WHEN option text parsing fails using standard patterns, THE PDF_Parser SHALL attempt alternative regex patterns including simple space separators
5. IF a question is missing any required field, THEN THE PDF_Parser SHALL log the specific missing fields and skip that question
6. WHEN PDF parsing completes, THE PDF_Parser SHALL return an array of question objects with questionNumber, questionText, optionA, optionB, optionC, optionD, correctAnswer, and explanation fields
7. WHEN a question fails validation, THE PDF_Parser SHALL include hasError flag and errorMessage in the question object
8. WHILE parsing PDF text, THE PDF_Parser SHALL maintain console logging of extraction progress for debugging

### Requirement 2: Results Display Control

**User Story:** As a student, I want to view my examination results only when I explicitly click the show results button, so that I have control over when to see my performance.

#### Acceptance Criteria

1. WHEN an exam is submitted and processing completes, THE Results_Display SHALL navigate to the results page without auto-displaying result details
2. THE Results_Display SHALL initially show only the examination title and a "Show Results" button
3. WHEN the user clicks the "Show Results" button, THEN THE Results_Display SHALL display the complete performance summary including percentage, marks obtained, accuracy, and time taken
4. WHEN the user clicks the "Show Solutions" button, THEN THE Results_Display SHALL display the detailed question-by-question review with correct answers
5. THE Results_Display SHALL maintain the hidden state until explicit user action occurs
6. WHEN the results page loads, THE Results_Display SHALL fetch result data from exam_results table but not render it until requested
7. THE Results_Display SHALL prevent automatic expansion of result details on page load or refresh

### Requirement 3: Examination Record Persistence

**User Story:** As an admin, I want to save examination records to the database without errors, so that I can publish examinations for students to attempt.

#### Acceptance Criteria

1. WHEN an admin submits the examination creation form, THE Exam_Saver SHALL validate all required fields including title and duration_minutes
2. WHEN the examination data is valid, THE Exam_Saver SHALL insert a record into the examinations table with created_by field set to the current user ID
3. IF the database insert fails, THEN THE Exam_Saver SHALL log the error message, error code, error details, and error hint to console
4. IF the database insert fails, THEN THE Exam_Saver SHALL display an alert with the error message, error code, and hint to the user
5. WHEN the examination is saved successfully, THE Exam_Saver SHALL navigate to the preview questions page if questions were uploaded
6. WHEN the examination is saved successfully without questions, THE Exam_Saver SHALL navigate to the examinations list page
7. THE Exam_Saver SHALL retrieve the authenticated user from supabase.auth.getUser before attempting to save
8. IF created_by constraint violations occur, THEN THE Exam_Saver SHALL provide specific guidance about the missing user authentication or profile

### Requirement 4: Examination Attempt Initialization

**User Story:** As a student, I want to start an examination and have my attempt record created successfully, so that I can take the exam and have my answers tracked.

#### Acceptance Criteria

1. WHEN a student clicks "Start Examination", THE Exam_Starter SHALL validate that the user is authenticated
2. WHEN creating an exam attempt, THE Exam_Starter SHALL insert a record into exam_attempts table with examination_id, user_id, attempt_number, status as 'in_progress', and started_at timestamp
3. IF the exam attempt creation fails, THEN THE Exam_Starter SHALL log the error message and error code to console with detailed context
4. IF the exam attempt creation fails, THEN THE Exam_Starter SHALL display an alert with the error message to the user
5. WHEN the exam attempt is created successfully, THE Exam_Starter SHALL create corresponding records in exam_attempt_answers for each question
6. WHEN exam_attempt_answers records are created, THE Exam_Starter SHALL set selected_option to null for all questions initially
7. IF exam_attempt_answers creation fails, THEN THE Exam_Starter SHALL log the error and display a detailed error message
8. WHEN all records are created successfully, THE Exam_Starter SHALL navigate to the examination interface with the attempt ID
9. THE Exam_Starter SHALL calculate the next attempt_number by incrementing the attemptCount state variable

### Requirement 5: Row Level Security Policy Validation

**User Story:** As a system administrator, I want all RLS policies reviewed and validated for production deployment, so that the application is secure and prevents unauthorized data access.

#### Acceptance Criteria

1. THE Examination_System SHALL enforce RLS policies on all examination-related tables including examinations, exam_questions, exam_question_options, exam_answer_keys, exam_attempts, exam_attempt_answers, and exam_results
2. WHEN an unauthenticated user attempts to view published examinations, THE RLS_Policy SHALL allow SELECT access
3. WHEN a user attempts to view exam_answer_keys during an active attempt, THE RLS_Policy SHALL deny SELECT access
4. WHEN a user attempts to access their own exam_attempts records, THE RLS_Policy SHALL allow SELECT access
5. WHEN a user attempts to access another user's exam_attempts records, THE RLS_Policy SHALL deny SELECT access
6. WHEN an admin attempts to access any examination data, THE RLS_Policy SHALL allow SELECT access
7. THE RLS_Policy SHALL validate that users can only INSERT exam_attempt_answers for their own attempts
8. THE RLS_Policy SHALL validate that users can only UPDATE exam_attempt_answers for their own attempts
9. WHEN deploying to production, THE Examination_System SHALL have all RLS policies tested with both authenticated and unauthenticated access patterns
10. THE RLS_Policy for exam_answer_keys SHALL prevent leakage of correct answers until exam submission is completed

### Requirement 6: Production Deployment Readiness

**User Story:** As a DevOps engineer, I want the application prepared for Vercel deployment with all necessary configurations, so that it can be deployed to production without issues.

#### Acceptance Criteria

1. THE Examination_System SHALL include all required Supabase environment variables in the deployment configuration
2. WHEN the application is built for production, THE Examination_System SHALL include the pdf.worker.min.mjs file in the public directory
3. THE Examination_System SHALL configure pdfjs-dist worker source to use the public directory path
4. WHEN deployed to Vercel, THE Examination_System SHALL serve static assets from the public directory correctly
5. THE Examination_System SHALL use environment variables for Supabase URL and anonymous key
6. WHEN the production build is created, THE Examination_System SHALL have all dependencies installed including pdfjs-dist, xlsx, papaparse, and mammoth
7. THE Examination_System SHALL have a vercel.json configuration file if custom routing or headers are required
