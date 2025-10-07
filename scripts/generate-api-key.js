#!/usr/bin/env node

/**
 * API Key Generator for Production
 * 
 * This script generates a secure API key that can be manually added to the production database.
 * Usage: node scripts/generate-api-key.js
 */

const crypto = require('crypto');

// Generate a secure API key
const apiKey = `qf_${crypto.randomBytes(32).toString('hex')}`;

console.log('\n=== API Key Generated ===\n');
console.log('API Key:', apiKey);
console.log('\n=== SQL Command for Production Database ===\n');
console.log(`-- Replace USER_ID with the actual user UUID from your production database`);
console.log(`-- Replace KEY_NAME with a descriptive name for this API key\n`);
console.log(`INSERT INTO api_keys (id, user_id, name, key, is_active, created_at)`);
console.log(`VALUES (`);
console.log(`  gen_random_uuid(),`);
console.log(`  'USER_ID',  -- Replace with actual user ID`);
console.log(`  'KEY_NAME', -- Replace with key name (e.g., 'Production API Key')`);
console.log(`  '${apiKey}',`);
console.log(`  true,`);
console.log(`  NOW()`);
console.log(`);\n`);
console.log('=== Instructions ===');
console.log('1. Copy the SQL command above');
console.log('2. Replace USER_ID with your production user\'s UUID');
console.log('3. Replace KEY_NAME with a descriptive name');
console.log('4. Run the SQL in your production database panel');
console.log('5. Give the API key to your user securely\n');
