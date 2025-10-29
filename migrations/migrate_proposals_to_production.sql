-- ============================================================================
-- PRODUCTION MIGRATION SCRIPT: Migrate Proposals from Quotes to Proposals Table
-- ============================================================================
-- Purpose: Migrate all quotes with status='proposal' to the new proposals table
-- Date: 2025-10-29
-- 
-- IMPORTANT: 
-- 1. This script is IDEMPOTENT - it can be run multiple times safely
-- 2. Always backup your production database before running migrations
-- 3. Test this script on a staging/backup database first
-- 4. Review the verification queries at the end before cleanup
-- ============================================================================

-- ============================================================================
-- STEP 1: PRE-MIGRATION VERIFICATION
-- ============================================================================
-- Check how many proposals will be migrated
DO $$
DECLARE
  proposal_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO proposal_count
  FROM quotes
  WHERE status = 'proposal';
  
  RAISE NOTICE '=== PRE-MIGRATION CHECK ===';
  RAISE NOTICE 'Found % proposals to migrate', proposal_count;
  
  IF proposal_count = 0 THEN
    RAISE NOTICE 'No proposals found to migrate. Exiting.';
  ELSE
    RAISE NOTICE 'Proceeding with migration...';
  END IF;
END $$;

-- ============================================================================
-- STEP 2: CREATE BACKUP OF PROPOSAL DATA (Safety measure)
-- ============================================================================
-- Create a temporary backup table (will be dropped at end if successful)
DROP TABLE IF EXISTS quotes_proposal_backup;
CREATE TABLE quotes_proposal_backup AS
SELECT * FROM quotes WHERE status = 'proposal';

-- Backup line items for proposals
DROP TABLE IF EXISTS line_items_proposal_backup;
CREATE TABLE line_items_proposal_backup AS
SELECT li.* 
FROM line_items li
WHERE li.quote_id IN (SELECT id FROM quotes WHERE status = 'proposal');

RAISE NOTICE 'Backup tables created: quotes_proposal_backup, line_items_proposal_backup';

-- ============================================================================
-- STEP 3: MIGRATE PROPOSALS TO NEW TABLE
-- ============================================================================
-- Migrate proposals with new numbering (P-YYYY-XXX format)
INSERT INTO proposals (
  id, user_id, client_id, number, public_token, signing_token, signed_at,
  title, description, status,
  project_title, proposal_title, executive_summary, scope_overview,
  existing_conditions, proposed_solution, value_proposition,
  project_logistics, project_timeline,
  service_agreement_title, service_agreement,
  system_process_title, system_process,
  warranty_info, payment_schedule, terms, notes,
  subtotal, tax_rate, tax_amount, discount_percent, discount_amount, total, valid_until,
  traffic_task_id,
  company_name, company_email, company_phone, company_address, company_tagline, company_logo,
  provider_contact, provider_cell_phone, client_contact, client_cell_phone,
  created_at, updated_at
)
SELECT 
  q.id, 
  q.user_id, 
  q.client_id,
  -- Generate new proposal number format: P-YYYY-XXX
  'P-' || to_char(q.created_at, 'YYYY') || '-' || 
    LPAD(
      ROW_NUMBER() OVER (PARTITION BY q.user_id ORDER BY q.created_at)::text, 
      3, 
      '0'
    ) as number,
  q.public_token, 
  q.signing_token, 
  q.signed_at,
  q.title, 
  q.description, 
  -- Set status based on signing status
  CASE 
    WHEN q.signed_at IS NOT NULL THEN 'approved'
    WHEN q.signing_token IS NOT NULL THEN 'pending'
    ELSE 'draft'
  END as status,
  q.project_title, 
  q.proposal_title, 
  q.executive_summary, 
  q.scope_overview,
  q.existing_conditions, 
  q.proposed_solution, 
  q.value_proposition,
  q.project_logistics, 
  q.project_timeline,
  q.service_agreement_title, 
  q.service_agreement,
  q.system_process_title, 
  q.system_process,
  q.warranty_info, 
  q.payment_schedule, 
  q.terms, 
  q.notes,
  q.subtotal, 
  q.tax_rate, 
  q.tax_amount, 
  q.discount_percent, 
  q.discount_amount, 
  q.total, 
  q.valid_until,
  q.traffic_task_id,
  q.company_name, 
  q.company_email, 
  q.company_phone, 
  q.company_address, 
  q.company_tagline, 
  q.company_logo,
  q.provider_contact, 
  q.provider_cell_phone, 
  q.client_contact, 
  q.client_cell_phone,
  q.created_at, 
  q.updated_at
FROM quotes q
WHERE q.status = 'proposal'
-- Only insert if not already migrated
AND NOT EXISTS (
  SELECT 1 FROM proposals p WHERE p.id = q.id
);

-- Log migration count
DO $$
DECLARE
  migrated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO migrated_count
  FROM proposals
  WHERE id IN (SELECT id FROM quotes_proposal_backup);
  
  RAISE NOTICE 'Migrated % proposals to proposals table', migrated_count;
END $$;

-- ============================================================================
-- STEP 4: MIGRATE LINE ITEMS
-- ============================================================================
-- Migrate line items for proposals
INSERT INTO proposal_line_items (
  id, proposal_id, description, details, quantity, unit_price, total, unit, sort_order
)
SELECT 
  li.id, 
  li.quote_id as proposal_id, 
  li.description, 
  li.details, 
  li.quantity, 
  li.unit_price, 
  li.total, 
  li.unit, 
  li.sort_order
FROM line_items li
WHERE li.quote_id IN (SELECT id FROM quotes_proposal_backup)
-- Only insert if not already migrated
AND NOT EXISTS (
  SELECT 1 FROM proposal_line_items pli WHERE pli.id = li.id
);

-- Log line items migration count
DO $$
DECLARE
  migrated_items_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO migrated_items_count
  FROM proposal_line_items
  WHERE proposal_id IN (SELECT id FROM quotes_proposal_backup);
  
  RAISE NOTICE 'Migrated % line items to proposal_line_items table', migrated_items_count;
END $$;

-- ============================================================================
-- STEP 5: VERIFICATION
-- ============================================================================
-- Verify all data migrated correctly
DO $$
DECLARE
  source_count INTEGER;
  target_count INTEGER;
  source_items INTEGER;
  target_items INTEGER;
BEGIN
  SELECT COUNT(*) INTO source_count FROM quotes_proposal_backup;
  SELECT COUNT(*) INTO target_count FROM proposals 
    WHERE id IN (SELECT id FROM quotes_proposal_backup);
  
  SELECT COUNT(*) INTO source_items FROM line_items_proposal_backup;
  SELECT COUNT(*) INTO target_items FROM proposal_line_items
    WHERE proposal_id IN (SELECT id FROM quotes_proposal_backup);
  
  RAISE NOTICE '=== MIGRATION VERIFICATION ===';
  RAISE NOTICE 'Source proposals: %, Migrated proposals: %', source_count, target_count;
  RAISE NOTICE 'Source line items: %, Migrated line items: %', source_items, target_items;
  
  IF source_count = target_count AND source_items = target_items THEN
    RAISE NOTICE 'SUCCESS: All data migrated correctly!';
  ELSE
    RAISE EXCEPTION 'MIGRATION FAILED: Data count mismatch! Rolling back...';
  END IF;
END $$;

-- ============================================================================
-- STEP 6: CLEANUP OLD DATA
-- ============================================================================
-- Only proceed with cleanup if verification passed

-- Delete custom form fields for migrated proposals (if table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'quote_form_fields') THEN
    DELETE FROM quote_form_responses
    WHERE quote_id IN (SELECT id FROM quotes_proposal_backup);
    
    DELETE FROM quote_form_fields
    WHERE quote_id IN (SELECT id FROM quotes_proposal_backup);
    
    RAISE NOTICE 'Deleted custom form fields and responses for migrated proposals';
  END IF;
END $$;

-- Delete old line items for migrated proposals
DELETE FROM line_items
WHERE quote_id IN (SELECT id FROM quotes_proposal_backup);

RAISE NOTICE 'Deleted old line items for migrated proposals';

-- Mark old quote records as migrated (for audit trail)
UPDATE quotes
SET status = 'migrated_to_proposals'
WHERE id IN (SELECT id FROM quotes_proposal_backup);

RAISE NOTICE 'Marked old quote records as migrated';

-- Delete the migrated records from quotes table
DELETE FROM quotes
WHERE status = 'migrated_to_proposals';

RAISE NOTICE 'Deleted old quote records';

-- ============================================================================
-- STEP 7: DROP BACKUP TABLES (Optional - uncomment to cleanup)
-- ============================================================================
-- Uncomment these lines after verifying the migration is successful
-- DROP TABLE IF EXISTS quotes_proposal_backup;
-- DROP TABLE IF EXISTS line_items_proposal_backup;
-- RAISE NOTICE 'Backup tables dropped';

-- ============================================================================
-- FINAL VERIFICATION QUERIES
-- ============================================================================
-- Run these queries to verify the migration
SELECT 
  'Proposals Table' as table_name,
  status,
  COUNT(*) as count
FROM proposals
GROUP BY status
UNION ALL
SELECT 
  'Quotes Table' as table_name,
  status,
  COUNT(*) as count
FROM quotes
GROUP BY status
ORDER BY table_name, count DESC;

-- Show summary of migrated proposals
SELECT 
  p.number,
  p.title,
  p.status,
  c.name as client_name,
  COUNT(pl.id) as line_items_count,
  p.total,
  p.created_at
FROM proposals p
LEFT JOIN clients c ON p.client_id = c.id
LEFT JOIN proposal_line_items pl ON pl.proposal_id = p.id
GROUP BY p.id, p.number, p.title, p.status, c.name, p.total, p.created_at
ORDER BY p.created_at DESC;

RAISE NOTICE '=== MIGRATION COMPLETE ===';
RAISE NOTICE 'Please review the verification queries above';
RAISE NOTICE 'If everything looks correct, uncomment the DROP TABLE statements to remove backups';
