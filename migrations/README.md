# Production Database Migration Guide

## Migrating Proposals from Quotes to Proposals Table

### Overview
This migration script moves all quotes with `status='proposal'` from the old `quotes` table to the new dedicated `proposals` and `proposal_line_items` tables.

### Prerequisites
1. ✅ Published application is live
2. ✅ Database backup created
3. ✅ Tested migration on staging/backup database
4. ✅ Scheduled maintenance window (if needed)

### Migration Steps

#### Step 1: Access Production Database
From your Replit workspace:
1. Go to the **Database** tab in the left sidebar
2. Click **Switch to Production** (top right)
3. Click **Open Console** to access the production database

#### Step 2: Backup Your Database
**CRITICAL: Always backup before migrations!**

In the database console, you can:
- Use Replit's built-in backup feature, OR
- Run this command to create a manual backup:

```sql
-- This is handled automatically by the migration script
-- But you should still use Replit's backup feature as an extra safety measure
```

#### Step 3: Run Pre-Migration Check
Copy and paste this verification query first to see what will be migrated:

```sql
SELECT 
  COUNT(*) as proposal_count,
  SUM(total) as total_value,
  array_agg(DISTINCT user_id) as affected_users
FROM quotes
WHERE status = 'proposal';
```

#### Step 4: Execute Migration Script
1. Open the file: `migrations/migrate_proposals_to_production.sql`
2. Copy the **entire contents** of the file
3. Paste into the production database console
4. Review the output carefully - it will show:
   - Number of proposals found
   - Migration progress
   - Verification results
   - Final summary

#### Step 5: Verify Migration Success
The script includes automatic verification. Look for these messages:

✅ **Success indicators:**
- `SUCCESS: All data migrated correctly!`
- Source count matches target count
- Line items count matches

❌ **Failure indicators:**
- `MIGRATION FAILED: Data count mismatch!`
- Transaction will automatically rollback

#### Step 6: Manual Verification (Recommended)
After the script completes successfully, run these queries:

```sql
-- Check proposals migrated
SELECT COUNT(*) as migrated_proposals 
FROM proposals;

-- Check proposal details
SELECT number, title, status, total 
FROM proposals 
ORDER BY created_at DESC 
LIMIT 10;

-- Verify no orphaned data in quotes
SELECT COUNT(*) 
FROM quotes 
WHERE status = 'proposal';
```

Expected result: Last query should return `0`

#### Step 7: Cleanup Backup Tables (Optional)
After confirming everything is working correctly for 24-48 hours:

1. Open `migrations/migrate_proposals_to_production.sql`
2. Find the "STEP 7: DROP BACKUP TABLES" section
3. Uncomment the DROP TABLE statements
4. Run just that section to clean up backup tables

### Rollback Procedure

If something goes wrong BEFORE cleanup:

```sql
-- Restore from backup tables
INSERT INTO quotes 
SELECT * FROM quotes_proposal_backup;

-- Restore line items
INSERT INTO line_items 
SELECT * FROM line_items_proposal_backup;

-- Remove failed migration data
DELETE FROM proposals 
WHERE id IN (SELECT id FROM quotes_proposal_backup);

DELETE FROM proposal_line_items 
WHERE proposal_id IN (SELECT id FROM quotes_proposal_backup);
```

If something goes wrong AFTER cleanup:
- Use Replit's database restore feature to restore from your pre-migration backup

### Post-Migration Checklist

- [ ] All proposals appear in the Proposals page
- [ ] Proposal numbers are in P-YYYY-XXX format
- [ ] Line items are attached correctly
- [ ] Signing tokens are preserved (check by testing a proposal link)
- [ ] No errors in application logs
- [ ] Quotes page shows only actual quotes
- [ ] No `status='proposal'` records remain in quotes table

### Expected Changes

**Before Migration:**
- Quotes table: Contains both quotes AND proposals
- Proposals table: Empty

**After Migration:**
- Quotes table: Contains ONLY quotes (draft, pending, approved, rejected, sent)
- Proposals table: Contains all proposals with new P-YYYY-XXX numbering

### Timeline
- Estimated execution time: 1-5 seconds for most databases
- Recommended downtime: None required (script is safe to run while app is live)
- Backup tables retained until manual cleanup

### Support
If you encounter issues:
1. Check the migration output for specific error messages
2. Verify backup tables exist: `quotes_proposal_backup` and `line_items_proposal_backup`
3. Check application logs for any errors
4. Restore from backup if necessary

### Migration Script Features
✅ **Idempotent**: Can be run multiple times safely  
✅ **Automatic backup**: Creates backup tables before migration  
✅ **Verification**: Validates data integrity automatically  
✅ **Rollback-safe**: Easy to restore if needed  
✅ **Audit trail**: Marks old records before deletion  
✅ **Progress logging**: Shows detailed progress messages  

---

**Last Updated**: 2025-10-29  
**Script Version**: 1.0  
**Tested On**: PostgreSQL 14+
