# Handling Gemini API 503 Errors

## What is a 503 Error?

A **503 Service Unavailable** error means Google's Gemini API servers are temporarily experiencing high demand. This is **not an issue with your application** - it's Google's servers being overloaded.

## Error Message

```
[GoogleGenerativeAI Error]: Error fetching from
https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent
[503] This model is currently experiencing high demand. Spikes in demand are usually temporary. 
Please try again later.
```

## What Was Fixed

### 1. **Added Automatic Retry Logic** ✅

The application now automatically retries failed requests with **exponential backoff**:
- **1st attempt**: Immediate
- **2nd attempt**: Wait 1 second
- **3rd attempt**: Wait 2 seconds
- **4th attempt**: Wait 4 seconds

This happens automatically in the background without user intervention.

### 2. **Better Error Handling** ✅

When a 503 error occurs during API key verification:
- ✅ The API key is **still saved successfully**
- ⚠️ Shows a warning: "API key saved but could not be verified due to high demand"
- 💡 Suggests trying again later

### 3. **User-Friendly Messages** ✅

Instead of showing a scary error, users now see:
- Clear explanation that Google's servers are busy
- Confirmation that their API key was saved
- Suggestion to try again in a few minutes

## Updated Files

1. **`src/utils/geminiAPI.js`**
   - Added `retryWithBackoff()` helper function
   - Updated `verifyGeminiAPIKey()` with retry logic
   - Added special handling for 503 errors

2. **`src/pages/admin/AISettings.jsx`**
   - Updated error handling to distinguish 503 errors
   - Shows appropriate warning message for temporary issues

3. **`fix-ai-settings-add-context-column.sql`**
   - Migration to add missing `context` column

## How to Use

### For Admins Adding API Keys

1. Enter your Gemini API key in the admin settings
2. Click "Save & Verify"
3. If you see a 503 error:
   - ✅ Your API key **is saved**
   - ⏰ Wait 2-5 minutes
   - 🔄 Click "Test API Key" to verify later

### For Developers

The retry logic is automatic. No code changes needed when making API calls:

```javascript
// This already has retry logic built-in
const result = await verifyGeminiAPIKey(apiKey)

// Will automatically retry 3 times on 503 errors
// Returns SERVICE_UNAVAILABLE error only after all retries fail
```

## Testing

To test the 503 handling:
1. Add an API key during peak hours (when Google's API is busy)
2. The app should retry automatically
3. If all retries fail, you'll see a friendly warning message
4. Try again later manually

## Prevention Tips

1. **Use during off-peak hours**: Early morning or late night (in your timezone)
2. **Wait between retries**: Don't hammer the API repeatedly
3. **Monitor status**: Check [Google AI Status](https://status.google.com/) for outages
4. **Free tier limits**: Remember, free tier has generous limits:
   - 15 requests per minute
   - 1,500 requests per day
   - 1 million tokens per day

## Support

If you continue seeing 503 errors:
- ✅ Your setup is correct
- ⏰ It's just Google's server load
- 🔄 Try again later (usually resolves within 5-30 minutes)
- 📊 Peak hours typically see more 503 errors

---

**Last Updated**: Dec 17, 2026
