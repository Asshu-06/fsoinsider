# FSO Insider - User Migration Guide
## MySQL to Supabase Auth Migration

This guide walks you through safely migrating your existing 331 users from the old Hostinger MySQL database to your new Supabase authentication system.

---

## ⚠️ IMPORTANT SECURITY NOTES

1. **Never commit your Supabase Service Role Key** - Add it to `.env` only
2. **Always run dry-run mode first** - Test before live migration
3. **Backup your Supabase database** - Create a snapshot before migration
4. **Test with a single user** - Verify one account works before migrating all
5. **Plan for password resets** - 186 users have insecure FSO@ pattern passwords

---

## 📋 Prerequisites

### 1. Get Your Supabase Service Role Key

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project: `FSO Insider`
3. Go to **Settings** → **API**
4. Copy the **service_role** key (NOT the anon key!)
5. Add it to your `.env` file:

```bash
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTEwMDUyNTd9.YOUR_ACTUAL_KEY_HERE
```

⚠️ **CRITICAL**: Add `.env` to `.gitignore` if not already there!

### 2. Verify Files

Ensure these files exist in your project root:
- ✅ `users.sql` - Your MySQL dump file
- ✅ `migrate-users-to-supabase.js` - The migration script
- ✅ `.env` - Environment variables with service key

---

## 🧪 Step 1: Dry-Run (Safe Testing)

**Always start with a dry-run to validate everything without making changes:**

```bash
node migrate-users-to-supabase.js --dry-run
```

### Expected Output:

```
================================================================================
🚀 FSO INSIDER - USER MIGRATION TOOL
================================================================================
Mode: 🧪 DRY-RUN (Safe Testing)
================================================================================

📖 Reading SQL dump from: ./users.sql
✅ Parsed 331 users from SQL dump

📦 Migrating 331 users in batches of 10...

[DRY-RUN] Would migrate user: codetrickz22@gmail.com
[DRY-RUN] Would migrate user: chinmoya.padhi@gmail.com
⚠️  WARNING: Skipping user with insecure FSO@ password: kalpanafoodsafety@gmail.com
...

================================================================================
📊 MIGRATION SUMMARY
================================================================================
Mode:                DRY-RUN
Total Users:         331
✅ Success:          145
❌ Failed:           0
⏭️  Skipped:          186
🔄 Duplicates:       0
🔐 Password Migrated: 130
👤 Google OAuth:     15
⚠️  Insecure Passwords: 186
================================================================================

📄 Migration log saved to: migration-log.json

⚠️  186 users with insecure passwords were skipped.
   List saved to: users-need-password-reset.json
   These users will need to use "Forgot Password" to set a new password.
```

### Review the Results:

1. Check `migration-log.json` for detailed logs
2. Review `users-need-password-reset.json` - users with FSO@ passwords
3. Verify the stats match expectations

---

## 🧪 Step 2: Test Single User

**Test with ONE actual user before migrating everyone:**

```bash
node migrate-users-to-supabase.js --test codetrickz22@gmail.com
```

### After Migration Test:

1. Try logging in to your app with the migrated user
2. Verify their profile data loaded correctly
3. Check if purchased items are still accessible
4. Confirm Google OAuth users can still log in with Google

If the test user works perfectly, proceed to live migration.

---

## ⚠️ Step 3: Live Migration

**Once dry-run and test user succeed, run the live migration:**

```bash
node migrate-users-to-supabase.js --live
```

### During Migration:

- ✅ Users are created in Supabase Auth with bcrypt password hashes
- ✅ Profiles table is populated with user data
- ✅ Google OAuth users are migrated without passwords
- ✅ Insecure FSO@ passwords are skipped (require reset)
- ✅ Duplicate accounts are prevented
- ✅ All actions are logged to `migration-log.json`

### Expected Timeline:

- **331 users** ÷ **10 per batch** × **100ms delay** = **~4-5 minutes**

---

## 📊 Understanding the Results

### Migration Statistics Explained:

| Stat | Description |
|------|-------------|
| **Total Users** | Total users found in SQL dump (331) |
| **Success** | Users successfully migrated to Supabase |
| **Failed** | Users that encountered errors during migration |
| **Skipped** | Users with insecure FSO@ pattern passwords |
| **Duplicates** | Users already existing in Supabase (not overwritten) |
| **Password Migrated** | Users with bcrypt passwords successfully preserved |
| **Google OAuth** | Users with Google sign-in (no password needed) |
| **Insecure Passwords** | Users requiring password reset (FSO@MonthYear pattern) |

---

## 🔐 Handling Insecure Passwords

**Problem**: 186 users (56%) have predictable default passwords:
- `FSO@Sep2026` (54 users)
- `FSO@Oct2026` (48 users)
- `FSO@Nov2026` (58 users)
- `FSO@Dec2026` (23 users)
- etc.

### Solution Options:

#### Option 1: Skip Insecure Passwords (Recommended - Default)

The script automatically skips users with FSO@ passwords and generates `users-need-password-reset.json`.

**Next steps:**
1. Email these users asking them to use "Forgot Password"
2. They'll receive a Supabase password reset email
3. They set a new strong password
4. They can then log in normally

#### Option 2: Migrate With Insecure Passwords (Not Recommended)

If you want to migrate ALL users including those with weak passwords:

```javascript
// In migrate-users-to-supabase.js, change line 26:
SKIP_INSECURE_PASSWORDS: false,  // Set to false
```

Then run:
```bash
node migrate-users-to-supabase.js --live
```

⚠️ **Security Risk**: Users will have predictable passwords. Force password change on first login!

---

## 🔄 Password Reset Email Template

Send this email to users in `users-need-password-reset.json`:

```
Subject: Action Required: Reset Your FSO Insider Password

Dear [User Name],

We've upgraded FSO Insider to a new, more secure platform!

Your account has been migrated, but for security reasons, you need to set a new password.

Please follow these steps:

1. Go to: https://your-app.com/login
2. Click "Forgot Password?"
3. Enter your email: [user email]
4. Check your inbox for a password reset link
5. Set a strong, unique password

Your exam papers, bundles, and purchased content are all safely preserved.

If you have any issues, reply to this email or contact support.

Best regards,
FSO Insider Team
```

---

## 🔧 Troubleshooting

### Error: "SUPABASE_SERVICE_ROLE_KEY environment variable is required"

**Fix**: Add your service role key to `.env`:
```bash
SUPABASE_SERVICE_ROLE_KEY=your_actual_key_here
```

Then restart the migration.

---

### Error: "SQL file not found: ./users.sql"

**Fix**: Ensure `users.sql` is in the same directory as the script:
```bash
ls users.sql  # Should show the file
```

---

### Error: "Supabase Auth error: User already registered"

**Solution**: This is expected for duplicate users. The script automatically:
- Detects existing users
- Skips them without errors
- Logs them as "duplicates"

No action needed - this is safe behavior.

---

### Password Migration Fails

**Symptoms**: Users can't log in with old passwords

**Possible Causes**:
1. Bcrypt format incompatibility ($2y$ vs $2a$)
2. Password was changed after SQL dump
3. User has Google OAuth instead of password

**Solutions**:
1. Check `migration-log.json` for specific errors
2. Verify user in `users.sql` has bcrypt hash
3. Ask user to use "Forgot Password" to reset

---

### Google OAuth Users Can't Sign In

**Symptoms**: "Invalid credentials" for Google users

**Causes**:
- Google provider not enabled in Supabase
- User's Google email doesn't match SQL dump email

**Fix**:
1. Go to Supabase Dashboard → Authentication → Providers
2. Enable Google OAuth
3. Configure OAuth credentials
4. Ensure redirect URLs are set correctly

---

## 📂 Migration Files Explained

### Generated Files:

| File | Purpose |
|------|---------|
| `migration-log.json` | Complete log of all migration activity |
| `users-need-password-reset.json` | List of users with insecure FSO@ passwords |
| `migration-backup.json` | Backup of original user data before migration |

### Keep These Files:
- ✅ Store `migration-log.json` for audit trail
- ✅ Keep `users-need-password-reset.json` for email campaign
- ✅ Backup `users.sql` to external storage
- ❌ Delete after 30 days (contains sensitive data)

---

## ✅ Post-Migration Checklist

After successful migration:

- [ ] Test logging in with 5 random users (email/password)
- [ ] Test logging in with 2 Google OAuth users
- [ ] Verify user profiles display correctly
- [ ] Check purchased exam papers are accessible
- [ ] Confirm bundle purchases work
- [ ] Test payment history shows correctly
- [ ] Send password reset emails to insecure password users
- [ ] Archive `users.sql` to secure backup storage
- [ ] Delete `users.sql` from project directory after 7 days
- [ ] Remove `SUPABASE_SERVICE_ROLE_KEY` from `.env` after migration
- [ ] Update authentication documentation for team

---

## 🔒 Security Best Practices

### After Migration:

1. **Rotate Service Role Key** (if exposed):
   - Generate new service role key in Supabase Dashboard
   - Update any services using the old key

2. **Enable 2FA for Admin Accounts**:
   - Go to Supabase Dashboard → Settings → Account
   - Enable two-factor authentication

3. **Monitor Authentication Logs**:
   - Supabase Dashboard → Authentication → Users
   - Watch for suspicious login attempts

4. **Set Up Email Verification**:
   - Require email verification for new signups
   - Ask unverified old users to verify emails

5. **Implement Rate Limiting**:
   - Protect against brute force attacks
   - Use Supabase Auth rate limiting features

---

## 🆘 Need Help?

If you encounter issues:

1. **Check migration-log.json** for detailed error messages
2. **Review this guide** for troubleshooting steps
3. **Test with single user** before retrying full migration
4. **Contact Supabase support** for Auth-specific issues
5. **Backup Supabase database** before retrying migration

---

## 📈 Migration Success Metrics

After migration, you should see:

- ✅ **145 users** with migrated passwords (can log in with old credentials)
- ✅ **Google OAuth users** can still sign in with Google
- ✅ **User profiles** populated with names, emails, phone numbers
- ✅ **Purchased content** still accessible to respective users
- ✅ **Zero data loss** - all user data preserved
- ⚠️ **186 users** need password reset (sent reset emails)

---

## 🎯 Next Steps

After successful migration:

1. **Announce the migration** to users via email
2. **Monitor login activity** for first 48 hours
3. **Respond to support tickets** quickly
4. **Send password reset reminders** after 7 days
5. **Archive old MySQL database** (keep for 90 days)
6. **Update documentation** with new auth flow
7. **Train support team** on new system

---

**Migration Complete! 🎉**

Your users are now on a modern, secure Supabase authentication system with:
- ✅ Preserved password hashes (seamless login)
- ✅ Google OAuth integration
- ✅ Better security features
- ✅ Scalable infrastructure
- ✅ Real-time capabilities
