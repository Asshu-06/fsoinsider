# Data Migration from MySQL to Supabase

## Overview
This document outlines the process of migrating data from the old MySQL database (`u306170136_fsoinsider.sql`) to the current Supabase (PostgreSQL) database.

## Migration Strategy

### Mode: **MERGE** (Add new data, keep existing data)

### Data to Migrate:
1. ✅ Admins
2. ✅ Users
3. ✅ Ebooks (with PDFs, galleries, reviews, FAQs)
4. ✅ Ebook Categories
5. ✅ Courses (with modules, reviews)
6. ✅ Course Categories
7. ✅ Blogs and Blog Categories
8. ✅ Purchase Transactions
9. ✅ Free Resources
10. ✅ FAQs
11. ✅ Testimonials
12. ✅ Settings

## Schema Mapping

### Old MySQL → New Supabase

| MySQL Table | Supabase Table | Notes |
|-------------|----------------|-------|
| `users` | `users` (via Supabase Auth) | Need to handle authentication |
| `admins` | `profiles` (with admin role) | Map to Supabase users |
| `ebooks` | `ebooks` | Direct mapping |
| `ebook_pdfs` | `ebooks` | PDF URL stored in ebook record |
| `ebook_categories` | `ebook_categories` | Direct mapping |
| `course_lists` | `courses` | Direct mapping |
| `course_categories` | `course_categories` | Direct mapping |
| `blogs` | `blogs` (if exists) | May need to create |
| `user_ebook_purchase_transactions` | `purchases` | Transform to new structure |

## Critical Issues to Solve

### 1. User Authentication
- Old system: Laravel password hashes (`$2y$12$...`)
- New system: Supabase Auth
- **Solution**: Users will need to reset passwords after migration

### 2. File References
- Old: `uploads/2026/08/filename.webp`
- New: Need to either:
  - Upload files to Supabase Storage
  - Or keep old URLs if files are on Hostinger

### 3. UUID vs Auto-increment IDs
- Old system uses: `bigint` auto-increment IDs
- New system may use: UUIDs
- **Solution**: Generate new UUIDs, maintain relationship mapping

### 4. Timestamps
- Old: Laravel timestamps (`created_at`, `updated_at`)
- New: Supabase timestamps
- **Solution**: Preserve original timestamps

## Migration Steps

### Phase 1: Prepare Supabase
1. Backup current Supabase data
2. Ensure all tables exist
3. Create missing tables if needed

### Phase 2: Extract Data from MySQL
1. Parse SQL file
2. Extract INSERT statements
3. Convert to JSON format

### Phase 3: Transform Data
1. Map old schema to new schema
2. Generate UUIDs
3. Transform password format indicators
4. Convert file paths
5. Handle relationships

### Phase 4: Load into Supabase
1. Create users in Supabase Auth (without passwords - they'll need to reset)
2. Insert into Supabase tables
3. Verify relationships
4. Test data integrity

### Phase 5: Verification
1. Count records (MySQL vs Supabase)
2. Verify sample data
3. Test application functionality

## Risks & Mitigation

### Risk 1: Data Loss
**Mitigation**: Backup before migration, run in test mode first

### Risk 2: Duplicate Records
**Mitigation**: Check for existing records by email/unique fields before inserting

### Risk 3: Broken Relationships
**Mitigation**: Maintain ID mapping table during migration

### Risk 4: Authentication Issues
**Mitigation**: Send password reset emails to all migrated users

## Timeline Estimate
- **Small dataset** (<1000 records): 2-3 hours
- **Medium dataset** (1000-10000 records): 4-6 hours
- **Large dataset** (>10000 records): 8-12 hours

## Post-Migration Checklist
- [ ] Verify user count
- [ ] Verify ebook count
- [ ] Verify course count
- [ ] Test ebook purchases
- [ ] Test course enrollment
- [ ] Send password reset emails to migrated users
- [ ] Update file URLs if needed
- [ ] Test admin login
- [ ] Verify all relationships

## Important Notes
1. **Users will need to reset passwords** - old Laravel hashes won't work with Supabase Auth
2. **File uploads** - Old file paths need to be verified/updated
3. **Testing required** - Test thoroughly before going live
4. **Backup everything** - Always have a rollback plan

---

**Status**: Ready to begin migration
**Created**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
