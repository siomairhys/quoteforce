#!/usr/bin/env npx tsx
/**
 * Test: Add Project Member using X-Access-Key
 * 
 * This script tests if we can add a user to a project as "owner" 
 * using the X-Access-Key (System Admin) authentication.
 * 
 * If this works, we don't need to store user passwords!
 */

const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL;
const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_PROJECT_ID = process.env.TRAFFIC_PROJECT_ID;

// User to add
const USER_EMAIL = 'philipgeneral86@gmail.com';

async function main() {
  console.log('\n=== Test: Add Project Member with X-Access-Key ===\n');

  if (!TRAFFIC_BASE_URL || !TRAFFIC_API_KEY) {
    console.log('❌ Missing TRAFFIC_BASE_URL or TRAFFIC_API_KEY');
    process.exit(1);
  }

  const cleanBaseUrl = TRAFFIC_BASE_URL.replace(/\/$/, '');
  console.log(`Base URL: ${cleanBaseUrl}`);
  console.log(`Project ID: ${TRAFFIC_PROJECT_ID}`);
  console.log(`User Email: ${USER_EMAIL}`);
  console.log('');

  // Step 1: Find user by email
  console.log('Step 1: Finding user by email...');
  
  try {
    // Try to search for user by email using leads endpoint (which searches by email)
    const searchResponse = await fetch(
      `${cleanBaseUrl}/api/external/leads/search?email=${encodeURIComponent(USER_EMAIL)}`,
      {
        method: 'GET',
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`   Search response status: ${searchResponse.status}`);
    
    if (searchResponse.ok) {
      const searchData = await searchResponse.json();
      console.log('   Search result:', JSON.stringify(searchData, null, 2));
    }
  } catch (error) {
    console.log(`   Search error: ${error}`);
  }

  // Step 2: Try to get user info directly
  console.log('\nStep 2: Trying to get users list...');
  
  try {
    // Try users endpoint if it exists
    const usersResponse = await fetch(
      `${cleanBaseUrl}/api/users?email=${encodeURIComponent(USER_EMAIL)}`,
      {
        method: 'GET',
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`   Users response status: ${usersResponse.status}`);
    
    if (usersResponse.ok) {
      const usersData = await usersResponse.json();
      console.log('   Users result:', JSON.stringify(usersData, null, 2));
    } else {
      const errorText = await usersResponse.text();
      console.log(`   Users error: ${errorText}`);
    }
  } catch (error) {
    console.log(`   Users error: ${error}`);
  }

  // Step 3: Try external users endpoint
  console.log('\nStep 3: Trying external users endpoint...');
  
  try {
    const extUsersResponse = await fetch(
      `${cleanBaseUrl}/api/external/users?email=${encodeURIComponent(USER_EMAIL)}`,
      {
        method: 'GET',
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`   External users response status: ${extUsersResponse.status}`);
    
    if (extUsersResponse.ok) {
      const extUsersData = await extUsersResponse.json();
      console.log('   External users result:', JSON.stringify(extUsersData, null, 2));
    } else {
      const errorText = await extUsersResponse.text();
      console.log(`   External users error: ${errorText}`);
    }
  } catch (error) {
    console.log(`   External users error: ${error}`);
  }

  // Step 4: Try to get project members (to see the format)
  console.log('\nStep 4: Getting current project members...');
  
  try {
    const membersResponse = await fetch(
      `${cleanBaseUrl}/api/projects/${TRAFFIC_PROJECT_ID}/members`,
      {
        method: 'GET',
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`   Members response status: ${membersResponse.status}`);
    
    if (membersResponse.ok) {
      const membersData = await membersResponse.json();
      console.log('   Current members:', JSON.stringify(membersData, null, 2));
      
      // Extract user IDs from current members
      if (Array.isArray(membersData)) {
        console.log('\n   Member user IDs found:');
        membersData.forEach((m: any) => {
          console.log(`   - User ID: ${m.userId}, Role: ${m.role}, Status: ${m.status}`);
        });
      }
    } else {
      const errorText = await membersResponse.text();
      console.log(`   Members error: ${errorText}`);
    }
  } catch (error) {
    console.log(`   Members error: ${error}`);
  }

  // Step 5: Try adding a member with a known user ID (we'll try a few approaches)
  console.log('\nStep 5: Testing add member endpoint with X-Access-Key...');
  
  // First, let's try to find projects to see if we can get user info from there
  try {
    const projectResponse = await fetch(
      `${cleanBaseUrl}/api/projects/${TRAFFIC_PROJECT_ID}`,
      {
        method: 'GET',
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log(`   Project response status: ${projectResponse.status}`);
    
    if (projectResponse.ok) {
      const projectData = await projectResponse.json();
      console.log('   Project data:', JSON.stringify(projectData, null, 2));
    } else {
      const errorText = await projectResponse.text();
      console.log(`   Project error: ${errorText}`);
    }
  } catch (error) {
    console.log(`   Project error: ${error}`);
  }

  console.log('\n=== Test Complete ===\n');
  console.log('Next steps:');
  console.log('1. If we found a user ID, we can test adding them as owner');
  console.log('2. Check if there\'s a user lookup endpoint in Traffic API docs');
  console.log('');
}

main().catch(console.error);
