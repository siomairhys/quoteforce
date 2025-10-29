/**
 * Production Data Migration: Quotes to Proposals
 * 
 * This migration automatically runs on deployment to move all proposal data
 * from the quotes table to the new proposals table.
 * 
 * Features:
 * - Idempotent: Safe to run multiple times
 * - Automatic backup: Creates backup before migration
 * - Verification: Validates migration success
 * - Logging: Detailed progress information
 */

import { Pool } from '@neondatabase/serverless';

export async function migrateProposalsToProduction(pool: Pool) {
  const startTime = Date.now();
  
  try {
    console.log('\n=== PROPOSAL MIGRATION CHECK ===');
    
    // Check if migration is needed
    const checkResult = await pool.query(`
      SELECT COUNT(*) as count 
      FROM quotes 
      WHERE status = 'proposal'
    `);
    
    const proposalCount = parseInt(checkResult.rows[0]?.count || '0');
    
    if (proposalCount === 0) {
      console.log('✓ No proposals to migrate. Migration already completed or not needed.');
      return { success: true, migrated: 0, message: 'No migration needed' };
    }
    
    console.log(`Found ${proposalCount} proposals to migrate from quotes table`);
    
    // Start transaction
    console.log('Starting migration transaction...');
    await pool.query('BEGIN');
    
    try {
      // Step 1: Create backup tables
      console.log('Creating backup tables...');
      await pool.query(`
        DROP TABLE IF EXISTS quotes_proposal_backup;
        CREATE TABLE quotes_proposal_backup AS
        SELECT * FROM quotes WHERE status = 'proposal';
      `);
      
      await pool.query(`
        DROP TABLE IF EXISTS line_items_proposal_backup;
        CREATE TABLE line_items_proposal_backup AS
        SELECT li.* 
        FROM line_items li
        WHERE li.quote_id IN (SELECT id FROM quotes WHERE status = 'proposal');
      `);
      
      console.log('✓ Backup tables created');
      
      // Step 2: Migrate proposals
      console.log('Migrating proposals to proposals table...');
      const migrateResult = await pool.query(`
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
          q.id, q.user_id, q.client_id,
          'P-' || to_char(q.created_at, 'YYYY') || '-' || 
            LPAD(ROW_NUMBER() OVER (PARTITION BY q.user_id ORDER BY q.created_at)::text, 3, '0') as number,
          q.public_token, q.signing_token, q.signed_at,
          q.title, q.description,
          CASE 
            WHEN q.signed_at IS NOT NULL THEN 'approved'
            WHEN q.signing_token IS NOT NULL THEN 'pending'
            ELSE 'draft'
          END as status,
          q.project_title, q.proposal_title, q.executive_summary, q.scope_overview,
          q.existing_conditions, q.proposed_solution, q.value_proposition,
          q.project_logistics, q.project_timeline,
          q.service_agreement_title, q.service_agreement,
          q.system_process_title, q.system_process,
          q.warranty_info, q.payment_schedule, q.terms, q.notes,
          q.subtotal, q.tax_rate, q.tax_amount, q.discount_percent, q.discount_amount, q.total, q.valid_until,
          q.traffic_task_id,
          q.company_name, q.company_email, q.company_phone, q.company_address, q.company_tagline, q.company_logo,
          q.provider_contact, q.provider_cell_phone, q.client_contact, q.client_cell_phone,
          q.created_at, q.updated_at
        FROM quotes q
        WHERE q.status = 'proposal'
        AND NOT EXISTS (SELECT 1 FROM proposals p WHERE p.id = q.id)
        RETURNING id
      `);
      
      console.log(`✓ Migrated ${migrateResult.rowCount} proposals`);
      
      // Step 3: Migrate line items
      console.log('Migrating proposal line items...');
      const lineItemsResult = await pool.query(`
        INSERT INTO proposal_line_items (
          id, proposal_id, description, details, quantity, unit_price, total, unit, sort_order
        )
        SELECT 
          li.id, li.quote_id as proposal_id, li.description, li.details, 
          li.quantity, li.unit_price, li.total, li.unit, li.sort_order
        FROM line_items li
        WHERE li.quote_id IN (SELECT id FROM quotes_proposal_backup)
        AND NOT EXISTS (SELECT 1 FROM proposal_line_items pli WHERE pli.id = li.id)
        RETURNING id
      `);
      
      console.log(`✓ Migrated ${lineItemsResult.rowCount} line items`);
      
      // Step 4: Verification
      console.log('Verifying migration...');
      const verifyResult = await pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM quotes_proposal_backup) as source_proposals,
          (SELECT COUNT(*) FROM proposals WHERE id IN (SELECT id FROM quotes_proposal_backup)) as target_proposals,
          (SELECT COUNT(*) FROM line_items_proposal_backup) as source_items,
          (SELECT COUNT(*) FROM proposal_line_items WHERE proposal_id IN (SELECT id FROM quotes_proposal_backup)) as target_items
      `);
      
      const verification = verifyResult.rows[0];
      
      if (verification.source_proposals !== verification.target_proposals) {
        throw new Error(`Proposal count mismatch: ${verification.source_proposals} source, ${verification.target_proposals} target`);
      }
      
      if (verification.source_items !== verification.target_items) {
        throw new Error(`Line items count mismatch: ${verification.source_items} source, ${verification.target_items} target`);
      }
      
      console.log('✓ Verification passed');
      
      // Step 5: Cleanup old data
      console.log('Cleaning up old data...');
      
      // Delete custom form fields if table exists
      const formFieldsExists = await pool.query(`
        SELECT EXISTS (
          SELECT 1 FROM information_schema.tables 
          WHERE table_name = 'quote_form_fields'
        ) as exists
      `);
      
      if (formFieldsExists.rows[0]?.exists) {
        await pool.query(`
          DELETE FROM quote_form_responses
          WHERE quote_id IN (SELECT id FROM quotes_proposal_backup)
        `);
        
        await pool.query(`
          DELETE FROM quote_form_fields
          WHERE quote_id IN (SELECT id FROM quotes_proposal_backup)
        `);
        
        console.log('✓ Deleted custom form fields');
      }
      
      // Delete old line items
      await pool.query(`
        DELETE FROM line_items
        WHERE quote_id IN (SELECT id FROM quotes_proposal_backup)
      `);
      
      console.log('✓ Deleted old line items');
      
      // Delete old quote records
      await pool.query(`
        DELETE FROM quotes
        WHERE id IN (SELECT id FROM quotes_proposal_backup)
      `);
      
      console.log('✓ Deleted old quote records');
      
      // Drop backup tables after successful migration
      await pool.query(`
        DROP TABLE IF EXISTS quotes_proposal_backup;
        DROP TABLE IF EXISTS line_items_proposal_backup;
      `);
      
      console.log('✓ Cleanup complete');
      
      // Commit transaction
      await pool.query('COMMIT');
      
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`\n=== MIGRATION COMPLETE ===`);
      console.log(`✓ Successfully migrated ${proposalCount} proposals in ${duration}s`);
      console.log(`✓ All proposal data moved to dedicated proposals table`);
      console.log(`✓ Old data cleaned up from quotes table\n`);
      
      return {
        success: true,
        migrated: proposalCount,
        duration,
        message: `Successfully migrated ${proposalCount} proposals`
      };
      
    } catch (error) {
      // Rollback on error
      await pool.query('ROLLBACK');
      throw error;
    }
    
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.error('\n=== MIGRATION FAILED ===');
    console.error('Error:', error instanceof Error ? error.message : 'Unknown error');
    console.error(`Failed after ${duration}s\n`);
    
    // Don't throw - allow app to start even if migration fails
    // This prevents deployment failures
    return {
      success: false,
      migrated: 0,
      duration,
      error: error instanceof Error ? error.message : 'Unknown error',
      message: 'Migration failed - manual intervention may be required'
    };
  }
}
