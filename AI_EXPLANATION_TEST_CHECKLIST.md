# AI Explanation Feature - Test Checklist

## ✅ Pre-Testing Setup

- [ ] Admin has configured Google Gemini API key in `/admin/ai-settings`
- [ ] API key status shows as "Active" in admin dashboard
- [ ] At least one exam exists with questions
- [ ] At least one student has attempted the exam

---

## 🧪 Test Cases

### Test 1: Basic AI Explanation Generation
**Steps:**
1. Login as a student
2. Navigate to exam results
3. Click "View Solutions"
4. Click "Reveal Answer & Explanation" for any question
5. Click "Get AI Explanation" button

**Expected Result:**
- [ ] Loading spinner appears with text "Generating AI Explanation..."
- [ ] After 2-5 seconds, AI explanation appears
- [ ] Explanation is formatted nicely with sections:
  - Why this answer is correct
  - Key concepts involved
  - Important points to remember
- [ ] "Regenerate Explanation" button appears
- [ ] "Ask Follow-up Question" section appears

---

### Test 2: Question with Manual Explanation
**Setup:** Add a manual explanation to a question in the database

**Steps:**
1. View solutions for a question that has a manual explanation
2. Click "Reveal Answer & Explanation"

**Expected Result:**
- [ ] Manual explanation shows first in blue box
- [ ] "Get AI Explanation" button appears below manual explanation
- [ ] Can click to also get AI explanation
- [ ] Both explanations are visible (manual + AI)

---

### Test 3: Question without Manual Explanation
**Steps:**
1. View solutions for a question without manual explanation
2. Click "Reveal Answer & Explanation"

**Expected Result:**
- [ ] No manual explanation shown
- [ ] "Get AI Explanation" button appears immediately
- [ ] Can click to generate AI explanation
- [ ] No error messages about "No explanation available"

---

### Test 4: Regenerate Explanation
**Steps:**
1. Generate an AI explanation
2. Click "Regenerate Explanation" button

**Expected Result:**
- [ ] Loading spinner appears again
- [ ] New explanation is generated (may be slightly different)
- [ ] Previous explanation is replaced with new one

---

### Test 5: Follow-up Question Feature
**Setup:** Configure your personal API key in `/my-chatbot-settings`

**Steps:**
1. Generate an AI explanation
2. Click "Ask Follow-up Question in AI Chatbot"

**Expected Result:**
- [ ] Redirected to `/my-chatbot` page
- [ ] Chatbot opens with question context pre-loaded
- [ ] Can ask follow-up questions about the explanation
- [ ] Toast message: "Opening AI Chatbot with question context..."

---

### Test 6: 503 Error Handling (Retry Logic)
**Setup:** Test during peak hours OR temporarily break API key

**Steps:**
1. Click "Get AI Explanation"
2. If 503 error occurs (simulated or real)

**Expected Result:**
- [ ] App automatically retries 3 times
- [ ] User sees loading state during retries
- [ ] If all retries fail, shows friendly message:
  - "⏳ The AI service is temporarily experiencing high demand. Please wait a moment and try again."
- [ ] "Try Again" button appears
- [ ] Can manually retry by clicking button

---

### Test 7: API Key Not Configured
**Setup:** Remove admin API key

**Steps:**
1. Click "Get AI Explanation"

**Expected Result:**
- [ ] Error message: "AI explanations are currently unavailable. The administrator needs to configure the API key."
- [ ] No infinite loading
- [ ] Clear call to action for admin

---

### Test 8: Quota Exceeded
**Setup:** Use API key until quota exhausted

**Steps:**
1. Click "Get AI Explanation" after quota exhausted

**Expected Result:**
- [ ] Error message starts with "⚠️ ADMIN ALERT:"
- [ ] Clear message: "The admin API key has exceeded its free tier quota..."
- [ ] Orange/red warning box
- [ ] Suggests admin update API key in settings

---

### Test 9: Invalid API Key
**Setup:** Configure an invalid/expired API key

**Steps:**
1. Click "Get AI Explanation"

**Expected Result:**
- [ ] Error message: "AI explanation service is currently unavailable. The admin API key is invalid."
- [ ] Suggests contacting administrator
- [ ] "Try Again" button available

---

### Test 10: Multiple Questions Navigation
**Steps:**
1. Generate AI explanation for Question 1
2. Click "Next" to go to Question 2
3. Click "Get AI Explanation" for Question 2
4. Click "Previous" to go back to Question 1

**Expected Result:**
- [ ] Question 1's AI explanation is preserved (not regenerated)
- [ ] Question 2 gets new AI explanation
- [ ] Navigation works smoothly
- [ ] Each question maintains its own explanation state

---

### Test 11: Filter Questions with Explanations
**Steps:**
1. Generate explanations for some questions
2. Use filters: "All", "Correct", "Incorrect", "Unanswered"

**Expected Result:**
- [ ] Filtering works correctly
- [ ] Generated explanations are preserved when switching filters
- [ ] Can navigate filtered questions and get explanations

---

### Test 12: Mobile Responsiveness
**Steps:**
1. Test on mobile device or mobile viewport
2. Click "Get AI Explanation"

**Expected Result:**
- [ ] Button is fully clickable on mobile
- [ ] Explanation is readable and properly formatted
- [ ] No horizontal scrolling
- [ ] All features work on mobile

---

### Test 13: Performance - Multiple Explanations
**Steps:**
1. Generate AI explanations for 10 different questions

**Expected Result:**
- [ ] Each explanation generates within 2-10 seconds
- [ ] No memory leaks or slowdown
- [ ] Browser remains responsive
- [ ] No console errors

---

### Test 14: Admin Verification with 503 Error
**Steps:**
1. As admin, go to `/admin/ai-settings`
2. Try to verify API key during peak hours (or simulate 503)

**Expected Result:**
- [ ] Shows warning: "API key saved but could not be verified due to high demand"
- [ ] API key is still saved in database
- [ ] Suggests trying verification later
- [ ] Can click "Test API Key" button to retry

---

### Test 15: Error Recovery
**Steps:**
1. Click "Get AI Explanation"
2. While loading, lose internet connection
3. Wait for error to appear
4. Restore internet connection
5. Click "Try Again"

**Expected Result:**
- [ ] Shows appropriate error message when disconnected
- [ ] "Try Again" button appears
- [ ] After reconnecting, can successfully generate explanation
- [ ] No app crash or infinite loading

---

## 📊 Performance Metrics

### Expected Performance:
- [ ] AI explanation generation: **2-5 seconds** (normal)
- [ ] With retry (503): **5-15 seconds** (3 retries with backoff)
- [ ] Component render time: **< 100ms**
- [ ] No memory leaks after 20+ explanations

### API Quota Monitoring:
- [ ] Check API usage logs in Supabase
- [ ] Verify token counting is accurate
- [ ] Monitor daily quota consumption
- [ ] Set up alerts for quota approaching limit

---

## 🐛 Bug Checks

### Common Issues to Check:
- [ ] No infinite loading states
- [ ] No console errors
- [ ] No React warnings
- [ ] API key not exposed in frontend code
- [ ] Error messages are user-friendly
- [ ] All buttons are clickable
- [ ] Loading states are clear
- [ ] Markdown formatting works correctly

### Edge Cases:
- [ ] Very long questions (> 500 characters)
- [ ] Questions with special characters
- [ ] Questions with no options (essay type)
- [ ] Multiple users requesting explanations simultaneously
- [ ] Rapid clicking of "Get AI Explanation" button

---

## ✅ Acceptance Criteria

Before marking as complete, verify:

- [ ] ✅ Students can generate AI explanations for any question
- [ ] ✅ Manual explanations (if exist) are shown alongside AI
- [ ] ✅ No "No explanation available" error appears
- [ ] ✅ 503 errors are handled gracefully with auto-retry
- [ ] ✅ Error messages are clear and actionable
- [ ] ✅ Follow-up questions feature works
- [ ] ✅ Admin can configure and verify API key
- [ ] ✅ Quota exceeded scenarios are handled
- [ ] ✅ Feature works on mobile devices
- [ ] ✅ No performance issues or memory leaks
- [ ] ✅ No security vulnerabilities (API key not exposed)
- [ ] ✅ All console errors are resolved

---

## 📝 Test Results

### Date Tested: __________
### Tested By: __________

| Test Case | Status | Notes |
|-----------|--------|-------|
| Test 1: Basic Generation | ⬜ Pass ⬜ Fail | |
| Test 2: Manual Explanation | ⬜ Pass ⬜ Fail | |
| Test 3: No Manual Explanation | ⬜ Pass ⬜ Fail | |
| Test 4: Regenerate | ⬜ Pass ⬜ Fail | |
| Test 5: Follow-up Question | ⬜ Pass ⬜ Fail | |
| Test 6: 503 Error Handling | ⬜ Pass ⬜ Fail | |
| Test 7: API Not Configured | ⬜ Pass ⬜ Fail | |
| Test 8: Quota Exceeded | ⬜ Pass ⬜ Fail | |
| Test 9: Invalid API Key | ⬜ Pass ⬜ Fail | |
| Test 10: Navigation | ⬜ Pass ⬜ Fail | |
| Test 11: Filtering | ⬜ Pass ⬜ Fail | |
| Test 12: Mobile | ⬜ Pass ⬜ Fail | |
| Test 13: Performance | ⬜ Pass ⬜ Fail | |
| Test 14: Admin Verification | ⬜ Pass ⬜ Fail | |
| Test 15: Error Recovery | ⬜ Pass ⬜ Fail | |

---

## 🚀 Post-Launch Monitoring

After deployment, monitor:

- [ ] API usage patterns
- [ ] Error rates
- [ ] User feedback
- [ ] Quota consumption
- [ ] Response times
- [ ] 503 error frequency

---

**Last Updated**: Dec 17, 2026
