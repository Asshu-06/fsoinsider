# FSO Insider Legacy Data Migration System

## Overview
This migration system safely migrates data from the legacy Laravel/MySQL FSO Insider website to the new React + Supabase architecture.

## ⚠️ IMPORTANT SECURITY NOTES
1. **NEVER commit these files to Git:**
   - `.env` file
   - `../u306170136_fsoinsider.sql`
   - `../uploads.zip`
   - `extracted/` directory
   - Any customer data or credentials

2. **Keep service role keys secure** - only use on server-side, never in browser code

## Setup

### 1. Install Dependencies
```bash
cd migration
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your actual Supabase credentials
```

**Required credentials:**
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_ANON_KEY` - Anon key (for verification)
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key (required for migration)

### 3. Verify File Locations
Ensure these files exist:
- `../u306170136_fsoinsider.sql` (legacy database dump)
- `../uploads.zip` (legacy media files)

## Migration Phases

### Phase 1: Audit (Read-Only)
Analyze both legacy and existing Supabase data:

```bash
# Audit legacy SQL file
npm run audit:legacy

# Audit existing Supabase schema
npm run audit:supabase

# Run both audits
npm run audit:all
```

**Output:** Detailed reports in `reports/` directory

### Phase 2: Dry Run
Test migration without making changes:

```bash
npm run migrate:dry-run
```

**This will:**
- Parse legacy data
- Validate mappings
- Identify conflicts
- Generate migration plan
- **NOT modify database**

### Phase 3: Staged Migration
Execute migration in stages:

```bash
# 1. Migrate users first
npm run migrate:users

# 2. Migrate content (ebooks, courses, blogs, etc.)
npm run migrate:content

# 3. Migrate purchases and payment history
npm run migrate:purchases

# 4. Upload media files to Supabase Storage
npm run migrate:storage
```

### Phase 4: Full Migration
Run complete migration (requires confirmation):

```bash
npm run migrate:all
```

### Phase 5: Verification
Verify migration results:

```bash
npm run verify
```

### Phase 6: Rollback (if needed)
Rollback migration (removes only migrated data):

```bash
npm run rollback
```

## Migration Order

The migration follows this dependency order:

1. **Categories** (ebook_categories, course_categories, blog_categories, fssai_categories)
2. **Users** (users table, Supabase Auth)
3. **Content** (ebooks, courses, blogs, fssai_updates, free_resources, vacancy_alerts)
4. **Relationships** (ebook_pdfs, ebook_gallery, course_modules, reviews, FAQs)
5. **Purchases** (user_ebooks, user_courses, purchase transactions)
6. **Support** (testimonials, support_tickets, consultation bookings)
7. **Media Files** (Supabase Storage upload)

## Data Mapping

### Users
- Legacy: `users` table with bcrypt passwords
- Destination: Supabase Auth + `profiles` table
- Strategy: Create auth users with password reset workflow

### Ebooks
- Legacy: `ebooks`, `ebook_categories`, `ebook_pdfs`, `ebook_gallery_images`
- Destination: `ebooks`, `ebook_categories` (with relationships preserved)
- Files: PDFs → private storage, images → public storage

### Courses
- Legacy: `course_lists`, `course_modules`
- Destination: `courses`, `course_modules`
- Files: Videos and PDFs → private storage

### Purchases
- Legacy: `user_ebooks`, `user_ebook_purchase_transactions`
- Destination: `purchases`, `user_product_access`
- **Critical:** Only grant access for verified successful payments

## Safety Features

### 1. Dry Run Mode
- Set `DRY_RUN=true` in `.env`
- All operations simulated, no data written
- Full logs generated

### 2. Checkpoints
- Migration saves checkpoints after each major step
- Resume from last checkpoint if interrupted
- Prevents duplicate processing

### 3. Duplicate Detection
- Legacy ID mapping maintained
- Re-running migration won't create duplicates
- Uses `migration_legacy_id` column for tracking

### 4. Idempotency
- Safe to run multiple times
- Skips already-migrated records
- Updates only if source changed

### 5. Rollback Support
- Tracks all created records
- Rollback removes only migration-created data
- Never touches existing production data

## Reports Generated

After each phase, reports are generated in `reports/`:

- `audit-legacy.json` - Legacy database inventory
- `audit-supabase.json` - Current Supabase schema
- `migration-plan.json` - Detailed migration plan
- `migration-results.json` - Actual migration results
- `missing-files.txt` - Files referenced but not found
- `duplicate-records.txt` - Duplicate detection results
- `reconciliation.csv` - Source vs destination comparison

## Troubleshooting

### "Service role key required"
- Add `SUPABASE_SERVICE_ROLE_KEY` to `.env`
- Get from Supabase Dashboard → Settings → API

### "File not found"
- Verify `../u306170136_fsoinsider.sql` exists
- Verify `../uploads.zip` exists
- Check file paths in `.env`

### "Duplicate key violation"
- Migration likely already partially completed
- Check `reports/` for status
- Use rollback if needed: `npm run rollback`

### "Storage quota exceeded"
- Check Supabase plan limits
- May need to upgrade plan for media files
- Large PDFs may need chunked upload

### "RLS policy violation"
- Service role key bypasses RLS
- Verify service role key is correct
- Check `.env` configuration

## Production Migration Checklist

Before running in production:

- [ ] Backup existing Supabase database
- [ ] Backup existing Supabase Storage
- [ ] Test complete migration in staging environment
- [ ] Verify rollback works in staging
- [ ] Review all generated reports
- [ ] Set `ALLOW_PRODUCTION_MIGRATION=true` in `.env`
- [ ] Notify team of maintenance window
- [ ] Have rollback plan ready
- [ ] Monitor Supabase dashboard during migration
- [ ] Run verification after migration
- [ ] Test critical user flows (login, purchases, PDF access)

## Support

For issues during migration:
1. Check `reports/migration.log` for detailed errors
2. Review checkpoint files in `checkpoints/`
3. Consult generated reports in `reports/`
4. Use `npm run verify` to check current state

## Migration Time Estimates

Based on preliminary counts:

- Users: ~338 users → ~2-5 minutes
- Ebooks: ~8 ebooks → ~1 minute
- Courses: ~1 course → <1 minute
- Purchases: ~200 purchases → ~2-3 minutes
- Storage: ~156 files (~100MB total) → ~5-10 minutes
- **Total: ~15-25 minutes**

*Actual time depends on network speed and Supabase API performance*
