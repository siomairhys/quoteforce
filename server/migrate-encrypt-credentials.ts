import { db } from './db.js';
import { paymentSettings } from '../shared/schema.js';
import { encrypt } from './crypto.js';
import { eq } from 'drizzle-orm';

async function migrateEncryptCredentials() {
  console.log('=== MIGRATION: Encrypt Payment Credentials ===');
  
  try {
    const allSettings = await db.select().from(paymentSettings);
    console.log(`Found ${allSettings.length} payment settings records to check`);
    
    let encryptedCount = 0;
    let skippedCount = 0;
    
    for (const setting of allSettings) {
      const updates: any = {};
      let needsUpdate = false;
      
      // Helper to check if a value is already encrypted (has IV:encrypted format)
      const isEncrypted = (value: string | null) => {
        if (!value) return true; // null/empty is fine, skip it
        return value.includes(':'); // Encrypted format has colon separator
      };
      
      // Check and encrypt Stripe credentials
      if (setting.stripeSecretKey && !isEncrypted(setting.stripeSecretKey)) {
        updates.stripeSecretKey = encrypt(setting.stripeSecretKey);
        needsUpdate = true;
        console.log(`  - Encrypting Stripe secret key for user ${setting.userId}`);
      }
      if (setting.stripePublishableKey && !isEncrypted(setting.stripePublishableKey)) {
        updates.stripePublishableKey = encrypt(setting.stripePublishableKey);
        needsUpdate = true;
        console.log(`  - Encrypting Stripe publishable key for user ${setting.userId}`);
      }
      
      // Check and encrypt QuickBooks credentials
      if (setting.quickbooksClientId && !isEncrypted(setting.quickbooksClientId)) {
        updates.quickbooksClientId = encrypt(setting.quickbooksClientId);
        needsUpdate = true;
        console.log(`  - Encrypting QuickBooks client ID for user ${setting.userId}`);
      }
      if (setting.quickbooksClientSecret && !isEncrypted(setting.quickbooksClientSecret)) {
        updates.quickbooksClientSecret = encrypt(setting.quickbooksClientSecret);
        needsUpdate = true;
        console.log(`  - Encrypting QuickBooks client secret for user ${setting.userId}`);
      }
      
      // Check and encrypt PayPal credentials
      if (setting.paypalClientId && !isEncrypted(setting.paypalClientId)) {
        updates.paypalClientId = encrypt(setting.paypalClientId);
        needsUpdate = true;
        console.log(`  - Encrypting PayPal client ID for user ${setting.userId}`);
      }
      if (setting.paypalClientSecret && !isEncrypted(setting.paypalClientSecret)) {
        updates.paypalClientSecret = encrypt(setting.paypalClientSecret);
        needsUpdate = true;
        console.log(`  - Encrypting PayPal client secret for user ${setting.userId}`);
      }
      
      if (needsUpdate) {
        await db.update(paymentSettings)
          .set(updates)
          .where(eq(paymentSettings.id, setting.id));
        encryptedCount++;
        console.log(`✓ Updated payment settings for user ${setting.userId}`);
      } else {
        skippedCount++;
      }
    }
    
    console.log('\n=== MIGRATION COMPLETE ===');
    console.log(`✓ Encrypted: ${encryptedCount} records`);
    console.log(`✓ Skipped (already encrypted): ${skippedCount} records`);
    console.log(`✓ Total processed: ${allSettings.length} records`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run migration
migrateEncryptCredentials()
  .then(() => {
    console.log('\nMigration successful!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nMigration failed:', error);
    process.exit(1);
  });
