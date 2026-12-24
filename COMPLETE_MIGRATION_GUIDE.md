# Complete Data Migration Guide

## 🎯 Overview

This guide covers migrating ALL data from MySQL to Supabase:
- ✅ Categories (Ebooks, Courses, Blogs)
- ✅ Ebooks
- ✅ Courses  
- ✅ Blogs
- ✅ Users (with password reset requirement)
- ✅ Purchase history
- ✅ Reviews and other data

## ⚠️ IMPORTANT: Read This First

### User Authentication
- **Old users have Laravel password hashes** that won't work with Supabase
- **Solution**: Users are created WITHOUT passwords
- **Users MUST use "Forgot Password" to set new passwords**
- **You need to communicate this to your users!**

### File URLs
- Old files: `uploads/2026/08/file.pdf`
- Converted to: `https://fsoinsider.com/uploads/2026/08/file.pdf`
- **Files must exist on old server** or you'll see broken links

### Backup First!
-Before migration, **backup your Supabase database**
- In Supabase Dashboard → Database → Backups
- Or export tables manually

## 📋 Migration Steps

### Step 1: Run Individual Migrations (Recommended)

This approach lets you test each type of data separately:

```bash
# 1. Migrate Ebooks
node migrate-ebooks.js

# 2. Migrate all other data
node migrate-all-data.js
```

**Why separate?**
- Easier to troubleshoot
- Can verify each step
- Safer rollback if needed

### Step 2: Verify After Each Migration

After running each script:

1. **Check Supabase Dashboard**
   - Go to Table Editor
   - Verify record counts
   - Spot-check data quality

2. **Check Website**
   - Visit https://fsoinsider.com
   - Verify content displays
   - Test functionality

## 📊 What Gets Migrated

### migrate-ebooks.js
- ✅ Ebook records
- ✅ Title, description, author, publisher
- ✅ Pricing information
- ✅ Featured images
- ✅ PDF file links
- ✅ Metadata (SEO)

### migrate-all-data.js
- ✅ **Ebook Categories**
- ✅ **Blogs** (with categories)
- ✅ **Users** (Auth users, NO passwords)
- ⏸️ Courses (can be enabled)
- ⏸️ Course categories (can be enabled)
- ⏸️ Blog categories (can be enabled)

## 🔧 Customizing the Migration

### To Enable Course Migration

Edit `migrate-all-data.js`:

Uncomment these lines (remove `//`):
```javascript
// await migrateCourseCategories(sqlContent)
// await migrateCourses(sqlContent)
```

### To Enable Blog Categories

Uncomment:
```javascript
// await migrateBlogCategories(sqlContent)
```

### To Skip User Migration

Comment out:
```javascript
await migrateUsers(sqlContent)  // Add // at the start
```

## 👥 User Migration Details

### What Happens
1. Script reads user emails from MySQL
2. Creates Supabase Auth users
3. Sets `email_confirm: true` (no verification needed)
4. Adds metadata: `migrated_from_mysql: true`
5. **NO PASSWORD IS SET**

### After User Migration

**You MUST:**
1. Send email to all users explaining the migration
2. Tell them to use "Forgot Password" to set new password
3. Provide support for login issues

**Email Template:**
```
Subject: Password Reset Required - FSO Insider Platform Update

Dear [User],

We've upgraded the FSO Insider platform to provide you with a better experience.

As part of this upgrade, you'll need to reset your password:

1. Go to: https://fsoinsider.com/login
2. Click "Forgot Password"
3. Enter your email: [user@email.com]
4. Check your email for reset link
5. Set your new password

Your account data, purchases, and courses remain intact.

If you have any issues, please contact support.

Thank you,
FSO Insider Team
```

## 📈 Expected Timeline

| Task | Estimated Time |
|------|----------------|
| Ebook migration (100 records) | 5 minutes |
| Category migration (20 records) | 1 minute |
| Blog migration (50 records) | 3 minutes |
| User migration (500 users) | 15-20 minutes |
| Course migration (50 courses) | 5 minutes |
| **Total** | **~30 minutes** |

*Times vary based on data volume and internet speed*

## 🐛 Troubleshooting

### "Duplicate key" errors
**Meaning**: Record already exists
**Solution**: This is normal! Script skips duplicates automatically

### "Foreign key constraint" errors
**Meaning**: Referenced category doesn't exist
**Solution**: Migrate categories BEFORE content that references them

### Users created but can't login
**Meaning**: They haven't reset password yet
**Solution**: User must use "Forgot Password" flow

### Images don't display
**Meaning**: Files not at expected URL
**Solution**: 
- Verify files exist at: `https://fsoinsider.com/uploads/...`
- Or upload files to Supabase Storage (requires separate script)

### Migration very slow
**Solution**: 
- Script has rate limiting (100-200ms between records)
- This prevents Supabase API rate limits
- Let it run, don't interrupt

## ✅ Post-Migration Checklist

- [ ] All ebooks migrated and visible
- [ ] All categories exist
- [ ] Blogs display correctly
- [ ] Images load (or acceptable if from old server)
- [ ] PDFs open when clicked
- [ ] User count matches MySQL database
- [ ] Test user password reset flow
- [ ] Send notification email to all users
- [ ] Update documentation
- [ ] Monitor for user support requests

## 🎯 Success Criteria

**Migration is successful when:**
1. ✅ Record counts match (MySQL vs Supabase)
2. ✅ Sample content displays correctly on website
3. ✅ No broken images (or acceptable if from old source)
4. ✅ Users can reset passwords and login
5. ✅ No duplicate records created
6. ✅ Relationships preserved (categories, etc.)

## 📞 Support

If migration fails or you encounter issues:
1. Check error messages in console
2. Verify Supabase table structure matches requirements
3. Ensure MySQL SQL file is complete and not corrupted
4. Contact for assistance with error logs

## 🚀 Ready to Start?

**Recommended Order:**

```bash
# 1. Check schema
node check-supabase-schema.js

# 2. Migrate ebooks first (test run)
node migrate-ebooks.js

# 3. Verify ebooks work on website

# 4. If successful, migrate everything else
node migrate-all-data.js

# 5. Verify all data

# 6. Send user communication emails
```

---

**Remember**: 
- ✅ Backup before migration
- ✅ Test after each step
- ✅ Communicate with users about password reset
- ✅ Keep old server running until files are migrated

Good luck! 🎉
