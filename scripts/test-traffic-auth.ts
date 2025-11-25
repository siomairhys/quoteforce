#!/usr/bin/env npx tsx
/**
 * Traffic CRM Integration Test with User Authentication
 * 
 * This script tests creating a project in Traffic CRM using your account credentials.
 * The project will be associated with YOUR account, making it visible in your Traffic dashboard.
 * 
 * Usage:
 *   TRAFFIC_EMAIL="your@email.com" TRAFFIC_PASSWORD="yourpassword" npx tsx scripts/test-traffic-auth.ts
 * 
 * Or run interactively - the script will prompt you if env vars are not set.
 */

import { 
  loginToTraffic, 
  createTrafficProject, 
  createTrafficLeadWithAuth 
} from "../server/traffic-integration";

async function main() {
  console.log('\n=== Traffic CRM User Authentication Test ===\n');

  // Get credentials from environment
  const email = process.env.TRAFFIC_EMAIL;
  const password = process.env.TRAFFIC_PASSWORD;

  if (!email || !password) {
    console.log('❌ Missing credentials!');
    console.log('');
    console.log('Run this script with your Traffic CRM credentials:');
    console.log('');
    console.log('  TRAFFIC_EMAIL="your@email.com" TRAFFIC_PASSWORD="yourpassword" npx tsx scripts/test-traffic-auth.ts');
    console.log('');
    console.log('This creates a project associated with YOUR account, visible in your Traffic dashboard.');
    process.exit(1);
  }

  // Step 1: Login
  console.log(`🔐 Logging in as: ${email}`);
  const loginResult = await loginToTraffic(email, password);

  if (!loginResult.success || !loginResult.sessionToken) {
    console.log(`❌ Login failed: ${loginResult.error}`);
    process.exit(1);
  }

  console.log(`✅ Login successful! User ID: ${loginResult.userId}`);
  console.log('');

  // Step 2: Create project
  const projectTitle = `Quoting System - ${new Date().toISOString().split('T')[0]}`;
  console.log(`📁 Creating project: ${projectTitle}`);
  
  const projectResult = await createTrafficProject(
    loginResult.sessionToken,
    projectTitle,
    'Project for Quoting System integration - leads and tasks from quotes/proposals'
  );

  if (!projectResult.success || !projectResult.projectId) {
    console.log(`❌ Project creation failed: ${projectResult.error}`);
    process.exit(1);
  }

  console.log(`✅ Project created! ID: ${projectResult.projectId}`);
  console.log('');

  // Step 3: Create a test lead
  console.log(`👤 Creating test lead in project ${projectResult.projectId}...`);
  
  const leadResult = await createTrafficLeadWithAuth(
    loginResult.sessionToken,
    projectResult.projectId,
    {
      name: 'Test Client - Quoting System',
      email: 'test-client@example.com',
      company: 'Test Company Inc',
      phone: '555-123-4567',
      status: 'new',
      priority: 'medium',
      estimatedValue: 5000,
      source: 'website',
      notes: 'Test lead created from Quoting System integration'
    }
  );

  if (leadResult.success) {
    console.log(`✅ Lead created! ID: ${leadResult.leadId}`);
  } else {
    console.log(`⚠️  Lead creation failed: ${leadResult.error}`);
  }

  console.log('');

  // Step 4: Test task creation
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;

  if (trafficApiKey && trafficBaseUrl) {
    console.log(`📋 Creating test task in project ${projectResult.projectId}...`);
    
    const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    try {
      const taskResponse = await fetch(
        `${cleanBaseUrl}/api/external/tasks/create-with-key`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: 'Test Task - Quoting System',
            description: 'Test task created from Quoting System integration',
            projectId: projectResult.projectId,
            priority: 'medium',
            status: 'todo',
            dueOn: dueDate.toISOString(),
            apiKey: trafficApiKey
          })
        }
      );

      if (taskResponse.ok) {
        const task = await taskResponse.json();
        console.log(`✅ Task created! ID: ${task.task?.id}`);
      } else {
        const error = await taskResponse.text();
        console.log(`⚠️  Task creation failed: ${error}`);
      }
    } catch (error) {
      console.log(`⚠️  Task creation error: ${error}`);
    }
  } else {
    console.log('⚠️  Skipping task test (TRAFFIC_API_KEY or TRAFFIC_BASE_URL not set)');
  }

  console.log('');
  console.log('=== Test Complete ===');
  console.log('');
  console.log('✅ SUCCESS! Your new project is visible in your Traffic CRM account.');
  console.log('');
  console.log('Next steps:');
  console.log(`1. Log into Traffic CRM and verify you can see the project: "${projectTitle}"`);
  console.log(`2. To use this project for quotes/proposals, update your TRAFFIC_PROJECT_ID to: ${projectResult.projectId}`);
  console.log('');
}

main().catch(console.error);
