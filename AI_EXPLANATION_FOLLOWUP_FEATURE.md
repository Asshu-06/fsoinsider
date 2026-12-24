# AI Explanation Follow-up Feature

## Overview
This feature allows users to get AI-generated explanations for exam questions and ask follow-up questions using their personal AI chatbot.

## Flow

### 1. Initial AI Explanation (Uses Admin API)
- After completing a test, users can view correct answers with explanations
- If manual explanation exists: shown first
- If no manual explanation: User can click "Get AI Explanation"
- **API Usage**: Admin's Gemini API key (platform-wide)
- **Location**: `src/components/AIExplanation.jsx`

### 2. Follow-up Question Prompt
After AI explanation is generated, users see:
- **Message**: "Still need help understanding this answer? Ask a follow-up question"
- **Button**: "Ask Follow-up Question in AI Chatbot"
- **Note**: "This will use your personal API key for personalized assistance"

### 3. Redirect to Chatbot with Context
When user clicks the follow-up button:
- Question context is stored in `sessionStorage`
- User is redirected to `/my-chatbot?context=question`
- Context includes:
  - Original question text
  - Correct answer
  - AI-generated explanation
  - Answer options

### 4. Chatbot Interface with Context (Uses User API)
- Context is automatically loaded from `sessionStorage`
- Beautiful context card displays:
  - Question
  - Correct answer
  - Initial explanation
- System message is added to conversation history
- **API Usage**: User's personal Gemini API key
- **Location**: `src/pages/public/MyChatbot.jsx`

## Key Features

### API Credit Management
1. **Admin API Credits** (Initial Explanation)
   - Used for first AI explanation generation
   - Shared across all users
   - If quota exceeded: Shows admin alert to update API key

2. **User API Credits** (Follow-up Questions)
   - Used for all follow-up conversations
   - Personal to each user
   - If quota exceeded: User gets prompt to update their own API key

### User Experience
- Seamless transition from explanation to chatbot
- Context is preserved and displayed clearly
- Users can ask unlimited follow-up questions
- Clear indication of which API is being used
- Tips provided for asking effective questions

## Files Modified

### 1. `src/components/AIExplanation.jsx`
- Added follow-up question section
- Added `handleAskFollowUp` function
- Stores context in sessionStorage
- Navigates to chatbot with URL parameter

### 2. `src/pages/public/MyChatbot.jsx`
- Added `questionContext` state
- Added `loadQuestionContext` function
- Reads context from sessionStorage
- Displays beautiful context card
- Adds system message with context

## Usage Example

### Scenario 1: User needs help with question
1. User completes exam and views results
2. Sees incorrect answer with explanation missing
3. Clicks "Get AI Explanation" → Uses admin API
4. Reads explanation but still confused
5. Clicks "Ask Follow-up Question in AI Chatbot"
6. Redirected to chatbot with context loaded
7. Types: "Why is option A incorrect?"
8. Gets personalized response → Uses user API

### Scenario 2: Admin API quota exceeded
1. User clicks "Get AI Explanation"
2. Sees orange alert: "ADMIN ALERT: API key quota exceeded"
3. Admin updates API key in settings
4. Feature works again for all users

### Scenario 3: User API not configured
1. User clicks "Ask Follow-up Question"
2. Redirected to chatbot
3. Sees prompt to configure personal API key
4. Clicks "Setup API Key" → Goes to settings
5. Adds Gemini API key
6. Returns to chatbot to ask questions

## Benefits

1. **Cost-Effective**
   - Admin only pays for initial explanations
   - Users pay for their extended conversations
   - Fair usage model

2. **Better Learning**
   - Personalized follow-up assistance
   - Unlimited clarification questions
   - Context-aware responses

3. **Clear Separation**
   - Admin API: Platform features
   - User API: Personal assistance
   - Transparent usage indicators

## Technical Details

### SessionStorage Schema
```javascript
{
  "question": "Question text here",
  "correctAnswer": "Option C",
  "explanation": "AI-generated explanation text",
  "options": ["A", "B", "C", "D"]
}
```

### URL Parameters
- `/my-chatbot?context=question` - Indicates context is available

### Error Handling
- Graceful fallback if context parse fails
- Clear error messages for API issues
- Toast notifications for user feedback

## Future Enhancements
1. Save conversation history with context
2. Allow returning to same context conversation
3. Add conversation analytics
4. Export conversation as PDF
5. Share helpful conversations
