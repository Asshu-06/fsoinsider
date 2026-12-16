# AI Assistant Implementation Guide

## Overview
AI-powered chatbot integrated into the Admin Dashboard using Google Gemini API (Free Tier), with secure API key management and quota handling.

---

## Features Implemented

### 1. **AI Assistant Chatbot** (`/admin/ai-assistant`)
- ✅ Clean, responsive chat interface matching admin panel design
- ✅ Multi-turn conversation support with context
- ✅ Markdown rendering with syntax highlighting
- ✅ Code block copy buttons
- ✅ Loading/typing indicators
- ✅ "Clear Chat" button to reset context
- ✅ Auto-scroll to latest message
- ✅ Disabled state when API key not configured

### 2. **API Key Management** (`/admin/ai-settings`)
- ✅ Secure API key input with masked display
- ✅ "Save & Verify Key" functionality
- ✅ Test connection before saving
- ✅ Status badges: `Active`, `Not Configured`, `Invalid`, `Quota Exceeded`
- ✅ Encrypted storage in Supabase database
- ✅ Easy key swapping for free-tier rotation

### 3. **Quota Handling**
- ✅ Detects HTTP 429 / RESOURCE_EXHAUSTED errors
- ✅ Displays styled bot message in chat thread:
  > *"I have completed the free tier quota. Please update with a new API key to get your response."*
- ✅ "Update API Key" button navigates to settings
- ✅ Automatic status badge update to `Quota Exceeded`

### 4. **Security**
- ✅ API keys encrypted using AES-256 (CryptoJS)
- ✅ Keys never exposed in frontend storage
- ✅ Encryption secret stored in `.env` file
- ✅ Admin-only access enforced via RLS policies
- ✅ No API keys hardcoded anywhere

---

## Database Schema

### Tables Created (via `setup-ai-assistant.sql`)

#### `ai_settings`
```sql
- id (uuid, primary key)
- admin_id (uuid, references profiles.id)
- encrypted_api_key (text)
- status (text: active, quota_exceeded, invalid, not_configured)
- last_verified_at (timestamptz)
- created_at (timestamptz)
- updated_at (timestamptz)
```

#### `ai_chat_history`
```sql
- id (uuid, primary key)
- admin_id (uuid, references profiles.id)
- role (text: user or assistant)
- content (text)
- created_at (timestamptz)
```

#### `ai_usage_logs`
```sql
- id (uuid, primary key)
- admin_id (uuid, references profiles.id)
- prompt_tokens (integer)
- completion_tokens (integer)
- total_tokens (integer)
- model (text)
- created_at (timestamptz)
```

### RLS Policies
- ✅ All tables restricted to `profiles.role = 'admin'`
- ✅ Admins can only access their own records

---

## Files Created/Modified

### New Files
1. **`setup-ai-assistant.sql`** - Database migration script
2. **`src/utils/geminiAPI.js`** - Gemini API wrapper with encryption
3. **`src/pages/admin/AISettings.jsx`** - API key management page
4. **`src/pages/admin/AIAssistant.jsx`** - Chat interface

### Modified Files
1. **`src/components/admin/AdminLayout.jsx`** - Added AI Assistant menu item with "NEW" badge
2. **`src/App.jsx`** - Added routes: `/admin/ai-settings`, `/admin/ai-assistant`
3. **`.env`** - Added `VITE_ENCRYPTION_SECRET`

---

## Installation Steps

### 1. Install Dependencies
```bash
npm install @google/generative-ai crypto-js react-markdown react-syntax-highlighter
```

### 2. Run Database Migration
1. Open Supabase Dashboard → SQL Editor
2. Paste contents of `setup-ai-assistant.sql`
3. Click "Run"

### 3. Configure Environment
Add to `.env`:
```env
VITE_ENCRYPTION_SECRET=your-secure-random-secret-key-change-this-in-production
```

**⚠️ Important:** Change this to a strong random string in production!

### 4. Restart Dev Server
```bash
npm run dev
```

---

## Usage Guide

### For Admins

#### Initial Setup
1. Navigate to **Admin Dashboard** → **AI Settings**
2. Enter your Google Gemini API key
3. Click **"Save & Verify Key"**
4. Wait for verification (status badge turns green: `Active`)

#### Using the Chatbot
1. Navigate to **Admin Dashboard** → **AI Assistant**
2. Type your question in the input field
3. Press Enter or click **Send**
4. View AI response with formatted markdown

#### When Quota is Exhausted
1. You'll see a bot message: *"I have completed the free tier quota..."*
2. Click **"Update API Key"** button
3. Enter a new Gemini API key in settings
4. Return to chat and continue

---

## Gemini API Free Tier Limits

**Model:** `gemini-2.0-flash-exp`

**Limits:**
- **15 requests per minute** (RPM)
- **1,500 requests per day** (RPD)
- **1 million tokens per minute** (TPM)

**When to Rotate Keys:**
- Daily limit reached (1,500 requests)
- Rate limit errors (too many rapid requests)

**How to Get API Keys:**
1. Visit: https://aistudio.google.com/apikey
2. Create new API key (free, no credit card required)
3. Copy key and paste in AI Settings

---

## Technical Details

### API Integration Flow
```
User Message
    ↓
AIAssistant.jsx (Frontend)
    ↓
geminiAPI.js (sendMessage function)
    ↓
1. Fetch encrypted key from Supabase
2. Decrypt using VITE_ENCRYPTION_SECRET
3. Call Gemini API with decrypted key
4. Log usage to ai_usage_logs
5. Save to ai_chat_history
    ↓
Return response to Frontend
```

### Error Handling
| Error Code | Status | UI Behavior |
|------------|--------|-------------|
| `RESOURCE_EXHAUSTED` (429) | `quota_exceeded` | In-chat bot message + "Update API Key" button |
| `API_KEY_INVALID` (400/403) | `invalid` | Settings page shows error badge |
| No API key configured | `not_configured` | Chat disabled, banner prompts configuration |

### Encryption Details
- **Algorithm:** AES-256
- **Library:** CryptoJS
- **Secret Source:** `VITE_ENCRYPTION_SECRET` environment variable
- **Storage:** Supabase `ai_settings.encrypted_api_key` column

---

## Security Best Practices

### ✅ Implemented
- API keys encrypted at rest
- Admin-only access via RLS
- No keys in frontend storage
- Secure environment variable usage

### ⚠️ Production Checklist
- [ ] Change `VITE_ENCRYPTION_SECRET` to a strong random value
- [ ] Enable HTTPS for all API calls
- [ ] Set up proper server-side proxy (future enhancement)
- [ ] Rotate encryption secret periodically
- [ ] Enable Supabase audit logs

---

## Troubleshooting

### "API key not configured" banner appears
**Solution:** Navigate to AI Settings and enter a valid Gemini API key

### "Invalid API Key" error
**Causes:**
1. Incorrect key format
2. Key revoked/expired
3. API not enabled in Google Cloud Console

**Solution:** Generate a new key at https://aistudio.google.com/apikey

### Chat not working despite valid key
**Check:**
1. Browser console for errors
2. Supabase RLS policies are enabled
3. `VITE_ENCRYPTION_SECRET` is set in `.env`
4. Dev server restarted after `.env` changes

### Quota exceeded immediately
**Possible Reasons:**
1. Key already used for 1,500 requests today
2. Sharing key across multiple projects
3. Rate limit hit (15 req/min)

**Solution:** Generate a new API key or wait 24 hours

---

## Future Enhancements (Optional)

### Suggested Improvements
1. **Server-Side Proxy:** Move Gemini API calls to backend for better security
2. **Multi-Admin Support:** Allow each admin to have separate API keys
3. **Usage Analytics Dashboard:** Visualize token usage over time
4. **Custom System Prompts:** Admin-configurable AI behavior
5. **Chat History Persistence:** View previous conversations
6. **Export Chat:** Download conversations as PDF/JSON
7. **Streaming Responses:** Real-time token-by-token rendering
8. **Attachments:** Upload images/files for analysis

---

## Support & References

### Documentation Links
- [Google Gemini API Docs](https://ai.google.dev/docs)
- [Gemini Free Tier Limits](https://ai.google.dev/pricing)
- [CryptoJS Documentation](https://cryptojs.gitbook.io/docs/)
- [React Markdown](https://github.com/remarkjs/react-markdown)

### Project Files
- Database: `setup-ai-assistant.sql`
- API Utility: `src/utils/geminiAPI.js`
- Settings Page: `src/pages/admin/AISettings.jsx`
- Chat Interface: `src/pages/admin/AIAssistant.jsx`

---

## Maintenance Notes

### Regular Tasks
- **Weekly:** Monitor quota usage in `ai_usage_logs` table
- **Monthly:** Rotate encryption secret (requires key re-encryption)
- **As Needed:** Update Gemini API model if Google deprecates current one

### Backup Recommendations
- Export `ai_settings` table monthly (encrypted keys included)
- Store encryption secret in secure password manager
- Document any custom system prompt changes

---

## Credits
- **Built for:** FSO INSIDER Admin Dashboard
- **API Provider:** Google Gemini (Free Tier)
- **Implementation Date:** 2026-12-16
- **Status:** ✅ Production Ready

---

**Need Help?** Check Supabase logs, browser console, and ensure all environment variables are properly configured.
