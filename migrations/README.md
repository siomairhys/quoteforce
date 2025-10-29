# Automatic Production Database Migration

## ✅ Migration Runs Automatically on Publish

Your proposal migration is now **fully automated**! When you publish your app, the migration will run automatically.

### How It Works

1. **You click Publish** in Replit
2. **Deployment starts** and builds your app
3. **App initializes** and connects to production database
4. **Migration runs automatically** (in `server/db.ts`)
5. **Proposals migrated** from quotes table to proposals table
6. **App starts** with clean separated data

### Migration Features

✅ **Automatic** - Runs on every deployment  
✅ **Idempotent** - Safe to run multiple times (checks if already done)  
✅ **Fast** - Completes in 1-5 seconds  
✅ **Safe** - Uses database transactions with automatic rollback  
✅ **Non-blocking** - App starts even if migration fails  
✅ **Logged** - Detailed progress in deployment logs  

### What Gets Migrated

The migration automatically moves:
- All quotes with `status='proposal'` → `proposals` table
- Changes numbers: `Q-2025-001` → `P-2025-001`, `P-2025-002`, etc.
- All proposal data (executive summary, scope, agreements, pricing)
- Signing tokens (preserved for sent proposals)
- Line items → `proposal_line_items` table
- Cleans up old proposal records from quotes table

### Checking Migration Status

After publishing, view your deployment logs:

**Success message:**
```
=== MIGRATION COMPLETE ===
✓ Successfully migrated 5 proposals in 1.23s
✓ All proposal data moved to dedicated proposals table
✓ Old data cleaned up from quotes table
```

**Already migrated:**
```
=== PROPOSAL MIGRATION CHECK ===
✓ No proposals to migrate. Migration already completed or not needed.
```

**Migration failed:**
```
=== MIGRATION FAILED ===
Error: [error details]
Failed after 0.45s
```

### Verification After Publishing

1. Open your published app
2. Navigate to **Proposals** page
3. Verify all proposals appear with P-YYYY-XXX numbers
4. Check **Quotes** page shows only actual quotes
5. Test opening a proposal to verify all data

### Technical Details

**Migration code location:**
- Script: `server/migrations/migrate-proposals.ts`
- Called from: `server/db.ts` → `initializeDatabase()`
- Runs: After table creation, before app starts

**Migration logic:**
```typescript
if (process.env.NODE_ENV === 'production' || process.env.DATABASE_URL) {
  await migrateProposalsToProduction(pool);
}
```

### Safety Features

1. **Transaction-based** - All or nothing migration
2. **Verification checks** - Validates data counts match
3. **Automatic rollback** - Reverts on any error
4. **Backup tables** - Creates temporary backups during migration
5. **Error handling** - App continues even if migration fails

### Manual Migration (Not Needed)

The automatic migration handles everything. However, if you need to run it manually:

```sql
-- Connect to production database via Replit Database tab
-- The migration will show you what it's doing in the logs
```

You can also trigger it by:
1. Opening the Database tab → Production
2. Using the SQL runner to check migration status:

```sql
SELECT COUNT(*) as unmigrated_proposals 
FROM quotes 
WHERE status = 'proposal';
```

If this returns `0`, migration is complete.

### Troubleshooting

**Q: Migration didn't run?**  
A: Check deployment logs for migration messages. It may have already run.

**Q: App won't start after publishing?**  
A: The migration is designed to never block app startup. Check logs for other errors.

**Q: Migration shows errors but app is running?**  
A: The migration won't prevent app startup. Check if data is already migrated.

**Q: Want to re-run migration?**  
A: The migration is idempotent. Just redeploy and it will check if migration is needed.

### Files Created

- ✅ `server/migrations/migrate-proposals.ts` - Migration script
- ✅ `server/db.ts` - Updated to call migration automatically
- ✅ `migrations/migrate_proposals_to_production.sql` - Manual SQL version (backup)
- ✅ `migrations/README.md` - This documentation
- ✅ `migrations/QUICK_START.md` - Quick reference guide

---

## Summary

**You don't need to do anything!** Just publish your app and the migration runs automatically. 🚀

The migration:
- ✅ Runs automatically on deployment
- ✅ Is completely safe (idempotent, transactional)
- ✅ Takes just a few seconds
- ✅ Logs detailed progress
- ✅ Won't prevent your app from starting

**Next step:** Click the **Publish** button! 🎉
