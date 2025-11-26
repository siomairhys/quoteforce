#!/usr/bin/env npx tsx
/**
 * Test: Create new project and add member using X-Access-Key
 * This is the critical test to see if we need user credentials or not
 */

const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL;
const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;

const TARGET_USER_ID = 66; // Philip General
const TARGET_EMAIL = 'philipgeneral86@gmail.com';

async function main() {
  console.log('\n=== Critical Test: X-Access-Key for Project Membership ===\n');

  if (!TRAFFIC_BASE_URL || !TRAFFIC_API_KEY) {
    console.log('❌ Missing configuration');
    process.exit(1);
  }

  const cleanBaseUrl = TRAFFIC_BASE_URL.replace(/\/$/, '');

  // Step 1: Create a new test project using X-Access-Key
  console.log('Step 1: Creating test project with X-Access-Key...');
  
  const projectData = {
    title: `Test Project - ${new Date().toISOString()}`,
    description: 'Testing if X-Access-Key can add members',
    status: 'active',
    enableTaskStatuses: true
  };

  const createResponse = await fetch(
    `${cleanBaseUrl}/api/external/projects`,
    {
      method: 'POST',
      headers: {
        'X-Access-Key': TRAFFIC_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(projectData)
    }
  );

  console.log(`   Create response status: ${createResponse.status}`);

  if (!createResponse.ok) {
    const error = await createResponse.text();
    console.log(`❌ Failed to create project: ${error}`);
    process.exit(1);
  }

  const project = await createResponse.json();
  console.log(`✅ Project created!`);
  console.log(`   Project ID: ${project.id || project.project?.id}`);
  console.log(`   Title: ${project.title || project.project?.title}`);
  
  const projectId = project.id || project.project?.id;
  console.log('');

  // Step 2: Check if project has any members
  console.log(`Step 2: Checking members of new project ${projectId}...`);
  
  const membersResponse = await fetch(
    `${cleanBaseUrl}/api/projects/${projectId}/members`,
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
    console.log(`   Current members: ${members.length}`);
    if (members.length > 0) {
      members.forEach((m: any) => {
        console.log(`   - User ${m.userId}: ${m.role} (${m.status})`);
      });
    } else {
      console.log(`   Project has NO members (orphaned)`);
    }
  }
  console.log('');

  // Step 3: THE CRITICAL TEST - Add member using X-Access-Key
  console.log(`Step 3: Adding user ${TARGET_USER_ID} (${TARGET_EMAIL}) as OWNER...`);
  console.log(`   Using X-Access-Key authentication...`);
  
  const addMemberResponse = await fetch(
    `${cleanBaseUrl}/api/projects/${projectId}/members`,
    {
      method: 'POST',
      headers: {
        'X-Access-Key': TRAFFIC_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId: TARGET_USER_ID,
        role: 'owner'
      })
    }
  );

  console.log(`   Add member response status: ${addMemberResponse.status}`);
  
  const responseText = await addMemberResponse.text();
  console.log(`   Response body: ${responseText}`);
  
  if (addMemberResponse.status === 200 || addMemberResponse.status === 201) {
    console.log('');
    console.log('🎉🎉🎉 SUCCESS! 🎉🎉🎉');
    console.log('');
    console.log('X-Access-Key CAN add members to projects!');
    console.log('');
    console.log('=== THIS MEANS: ===');
    console.log('✅ We do NOT need to store user passwords');
    console.log('✅ We only need to store the user\'s Traffic userId');
    console.log('✅ When creating a project, we can add the user as owner');
    console.log('✅ User will see the project in their Traffic dashboard');
    console.log('');
    console.log(`Please check Traffic CRM - you should see project "${projectData.title}"!`);
  } else if (addMemberResponse.status === 401) {
    console.log('');
    console.log('❌ X-Access-Key is NOT authorized for adding members');
    console.log('');
    console.log('=== THIS MEANS: ===');
    console.log('❌ We need Bearer token (user login) to add members');
    console.log('❌ We must store user credentials (email/password)');
    console.log('');
  } else {
    console.log('');
    console.log(`⚠️ Unexpected response: ${addMemberResponse.status}`);
    console.log('');
  }

  // Step 4: Verify the member was added
  console.log('Step 4: Verifying member was added...');
  
  const verifyResponse = await fetch(
    `${cleanBaseUrl}/api/projects/${projectId}/members`,
    {
      method: 'GET',
      headers: {
        'X-Access-Key': TRAFFIC_API_KEY,
        'Content-Type': 'application/json'
      }
    }
  );

  if (verifyResponse.ok) {
    const members = await verifyResponse.json();
    console.log(`   Members after adding: ${members.length}`);
    const addedMember = members.find((m: any) => m.userId === TARGET_USER_ID);
    if (addedMember) {
      console.log(`   ✅ User ${TARGET_USER_ID} found as ${addedMember.role} (${addedMember.status})`);
    } else {
      console.log(`   ❌ User ${TARGET_USER_ID} not found in members list`);
    }
  }

  console.log('\n=== Test Complete ===\n');
  console.log(`Test project ID: ${projectId}`);
  console.log('You can delete this test project from Traffic if needed.');
}

main().catch(console.error);
