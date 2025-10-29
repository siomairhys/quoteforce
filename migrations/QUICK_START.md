# Quick Start: Production Migration

## 🚀 5-Minute Migration Guide

### Before You Start
- [ ] Published your app
- [ ] Created database backup in Replit

### Steps

#### 1. Access Production Database
```
Replit → Database Tab → Switch to Production → Open Console
```

#### 2. Check What Will Be Migrated
```sql
SELECT COUNT(*) as proposals_to_migrate 
FROM quotes 
WHERE status = 'proposal';
```

#### 3. Run Migration
1. Open: `migrations/migrate_proposals_to_production.sql`
2. Copy entire file contents
3. Paste into production database console
4. Press Enter/Execute

#### 4. Look for Success Message
You should see:
```
SUCCESS: All data migrated correctly!
```

#### 5. Verify in Your App
- Visit your app's Proposals page
- Confirm all proposals appear
- Check they have P-YYYY-XXX numbers

### Done! 🎉

For detailed instructions and rollback procedures, see [README.md](./README.md)

---

### Common Questions

**Q: Is it safe to run while app is live?**  
A: Yes! The script is designed to run without downtime.

**Q: Can I run it multiple times?**  
A: Yes! The script is idempotent (safe to re-run).

**Q: What if something goes wrong?**  
A: The script creates backup tables. See README.md for rollback steps.

**Q: When should I delete backup tables?**  
A: Wait 24-48 hours after migration, then uncomment Step 7 in the migration script.
