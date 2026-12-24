# User Migration - Quick Start

## 🚀 5-Minute Setup

### 1. Get Supabase Service Key
```bash
# Go to: https://supabase.com/dashboard/project/xchkvfqjhwciviceuvxv/settings/api
# Copy the "service_role" key (NOT anon key!)
```

### 2. Add to .env File
```bash
# Add this line to .env (DO NOT COMMIT!)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your_actual_key
```

### 3. Run Dry-Run (Safe Test)
```bash
node migrate-users-to-supabase.js --dry-run
```

### 4. Test Single User
```bash
node migrate-users-to-supabase.js --test codetrickz22@gmail.com
```

### 5. Run Live Migration
```bash
node migrate-users-to-supabase.js --live
```

---

## 📊 Expected Results

```
✅ Success:          145 users (with secure passwords)
⏭️  Skipped:          186 users (insecure FSO@ passwords - need reset)
🔐 Password Migrated: 130 users (can log in with old password)
👤 Google OAuth:     15 users (can log in with Google)
```

---

## ⚠️ Important Notes

1. **186 users need password reset** - They have predictable FSO@MonthYear passwords
2. **users-need-password-reset.json** - List of users to email
3. **migration-log.json** - Full audit trail of migration
4. **Always dry-run first** - Test before live migration
5. **Remove service key** - Delete from .env after migration

---

## 🔒 Security Checklist

- [x] Bcrypt password hashes preserved (not decoded)
- [x] $2y$ converted to $2a$ format automatically
- [x] Insecure passwords skipped (require reset)
- [x] Google OAuth users migrated without passwords
- [x] Duplicate accounts prevented
- [x] No passwords logged anywhere
- [x] Service key never committed to git

---

## 📧 Password Reset Email

Send to users in `users-need-password-reset.json`:

```
Subject: Reset Your FSO Insider Password

Hi [Name],

We've upgraded to a more secure system!

Please reset your password:
1. Go to https://your-app.com/login
2. Click "Forgot Password"
3. Set a new strong password

Your purchased content is safe and waiting for you!

Best regards,
FSO Insider Team
```

---

## 🆘 Troubleshooting

| Issue | Fix |
|-------|-----|
| "Service key required" | Add `SUPABASE_SERVICE_ROLE_KEY` to `.env` |
| "SQL file not found" | Ensure `users.sql` is in root directory |
| User can't log in | Check `migration-log.json` for errors |
| Google sign-in fails | Enable Google provider in Supabase Dashboard |

---

## ✅ Post-Migration

1. Test logging in with 5 random users
2. Send password reset emails to 186 users
3. Archive `users.sql` securely
4. Remove service key from `.env`
5. Monitor login activity for 48 hours

---

**Full Guide**: See `USER_MIGRATION_GUIDE.md` for complete documentation
