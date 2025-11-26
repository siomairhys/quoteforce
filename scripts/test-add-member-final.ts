#!/usr/bin/env npx tsx
/**
 * Test: Find user and add as project member
 */

const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL;
const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;

const TARGET_EMAIL = 'philipgeneral86@gmail.com';
const TEST_PROJECT_ID = 175; // Quote Force project

async function main() {
  console.log('\n=== Find User and Add to Project ===\n');

  if (!TRAFFIC_BASE_URL || !TRAFFIC_API_KEY) {
    console.log('❌ Missing TRAFFIC_BASE_URL or TRAFFIC_API_KEY');
    process.exit(1);
  }

  const cleanBaseUrl = TRAFFIC_BASE_URL.replace(/\/$/, '');

  // Step 1: Get all users and find the target email
  console.log(`Step 1: Searching for user: ${TARGET_EMAIL}`);
  
  const usersResponse = await fetch(
    `${cleanBaseUrl}/api/users`,
    {
      method: 'GET',
      headers: {
        'X-Access-Key': TRAFFIC_API_KEY,
        'Content-Type': 'application/json'
      }
    }
  );

  if (!usersResponse.ok) {
    console.log(`❌ Failed to get users: ${usersResponse.status}`);
    const error = await usersResponse.text();
    console.log(error);
    process.exit(1);
  }

  const users = await usersResponse.json();
  console.log(`   Total users found: ${users.length}`);
  
  // Find the target user
  const targetUser = users.find((u: any) => 
    u.email?.toLowerCase() === TARGET_EMAIL.toLowerCase()
  );

  if (!targetUser) {
    console.log(`❌ User not found: ${TARGET_EMAIL}`);
    console.log('\n   Available users:');
    users.slice(0, 20).forEach((u: any) => {
      console.log(`   - ID: ${u.id}, Email: ${u.email}, Name: ${u.name}`);
    });
    console.log(`   ... and ${users.length - 20} more`);
    process.exit(1);
  }

  console.log(`✅ Found user!`);
  console.log(`   User ID: ${targetUser.id}`);
  console.log(`   Name: ${targetUser.name}`);
  console.log(`   Email: ${targetUser.email}`);
  console.log('');

  // Step 2: Check current members
  console.log(`Step 2: Checking current members of project ${TEST_PROJECT_ID}...`);
  
  const membersResponse = await fetch(
    `${cleanBaseUrl}/api/projects/${TEST_PROJECT_ID}/members`,
    {
      method: 'GET',
      headers: {
        'X-Access-Key': TRAFFIC_API_KEY,
        'Content-Type': 'application/json'
      }
    }
  );

  if (membersResponse.ok) {
    const members = await membersResponse.json();
    const existingMember = members.find((m: any) => m.userId === targetUser.id);
    
    if (existingMember) {
      console.log(`   User is already a member!`);
      console.log(`   Role: ${existingMember.role}, Status: ${existingMember.status}`);
      console.log('\n✅ No need to add - user already has access!');
      return;
    }
    
    console.log(`   Current member count: ${members.length}`);
    console.log(`   User is NOT a member yet.`);
  }
  console.log('');

  // Step 3: Try to add user as member using X-Access-Key
  console.log(`Step 3: Adding user ${targetUser.id} to project ${TEST_PROJECT_ID}...`);
  console.log(`   Using X-Access-Key authentication...`);
  
  const addMemberResponse = await fetch(
    `${cleanBaseUrl}/api/projects/${TEST_PROJECT_ID}/members`,
    {
      method: 'POST',
      headers: {
        'X-Access-Key': TRAFFIC_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId: targetUser.id,
        role: 'owner'  // Try adding as owner for full access
      })
    }
  );

  console.log(`   Response status: ${addMemberResponse.status}`);
  
  if (addMemberResponse.ok) {
    const result = await addMemberResponse.json();
    console.log(`\n🎉 SUCCESS! User added to project!`);
    console.log(`   Member ID: ${result.id}`);
    console.log(`   Role: ${result.role}`);
    console.log(`   Status: ${result.status}`);
    console.log('');
    console.log('=== This means X-Access-Key works for adding members! ===');
    console.log('We do NOT need to store user passwords!');
  } else {
    const error = await addMemberResponse.text();
    console.log(`\n❌ Failed to add member`);
    console.log(`   Error: ${error}`);
    console.log('');
    console.log('=== X-Access-Key may not work for this endpoint ===');
    console.log('We may need Bearer token (user credentials) instead.');
  }

  console.log('\n=== Test Complete ===\n');
}

main().catch(console.error);
