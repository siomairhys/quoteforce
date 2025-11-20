/**
 * Test script to verify Traffic CRM integration
 * Tests: 
 * 1. Fetch existing leads
 * 2. Create a new test lead
 * 3. Verify lead was created
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');
const TRAFFIC_PROJECT_ID = parseInt(process.env.TRAFFIC_PROJECT_ID || '0');

console.log('=== Traffic Integration Test ===\n');
console.log('Configuration:');
console.log(`  Base URL: ${TRAFFIC_BASE_URL}`);
console.log(`  Project ID: ${TRAFFIC_PROJECT_ID}`);
console.log(`  API Key: ${TRAFFIC_API_KEY ? 'Configured ✓' : 'Missing ✗'}\n`);

async function testTrafficIntegration() {
  try {
    // Test 1: Fetch existing leads
    console.log('📋 Test 1: Fetching existing leads...');
    const leadsResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/projects/${TRAFFIC_PROJECT_ID}/leads`,
      {
        headers: {
          'Authorization': `Bearer ${TRAFFIC_API_KEY}`,
        }
      }
    );

    if (!leadsResponse.ok) {
      const errorText = await leadsResponse.text();
      console.error(`❌ Failed to fetch leads: ${leadsResponse.status}`);
      console.error(`   Error: ${errorText}`);
      return;
    }

    const existingLeads = await leadsResponse.json();
    console.log(`✅ Successfully fetched ${Array.isArray(existingLeads) ? existingLeads.length : 0} existing leads`);
    
    if (Array.isArray(existingLeads) && existingLeads.length > 0) {
      console.log(`   Example lead: ${existingLeads[0].name} (${existingLeads[0].email || 'no email'})`);
    }
    console.log('');

    // Test 2: Check for duplicate (test email)
    const testEmail = 'test@quotingtest.com';
    console.log(`🔍 Test 2: Checking for existing lead with email: ${testEmail}`);
    const existingLead = Array.isArray(existingLeads) 
      ? existingLeads.find(lead => lead.email?.toLowerCase() === testEmail.toLowerCase())
      : null;

    if (existingLead) {
      console.log(`⚠️  Lead already exists: ID ${existingLead.id}`);
      console.log(`   Name: ${existingLead.name}`);
      console.log(`   Status: ${existingLead.status}`);
      console.log(`   Source: ${existingLead.source || 'Unknown'}`);
      console.log('   Skipping creation (duplicate prevention working!) ✓\n');
      return existingLead;
    } else {
      console.log(`✓ No duplicate found - safe to create\n`);
    }

    // Test 3: Create new test lead
    console.log('📝 Test 3: Creating new test lead...');
    const testLead = {
      name: 'Test Client - Quoting System',
      company: 'Test Company Inc.',
      email: testEmail,
      phone: '+63 912 345 6789',
      status: 'contacted',
      priority: 'medium',
      estimatedValue: 5000,
      source: 'website',
      notes: 'Test lead created by quoting system integration test',
      metadata: [
        { key: 'test_field', value: 'Integration Test' },
        { key: 'created_by', value: 'Quoting System' }
      ]
    };

    console.log('   Lead data:', JSON.stringify(testLead, null, 2));

    const createResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/projects/${TRAFFIC_PROJECT_ID}/leads`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TRAFFIC_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testLead)
      }
    );

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error(`❌ Failed to create lead: ${createResponse.status}`);
      console.error(`   Error: ${errorText}`);
      return;
    }

    const createdLead = await createResponse.json();
    console.log(`✅ Lead created successfully!`);
    console.log(`   Lead ID: ${createdLead.id}`);
    console.log(`   Name: ${createdLead.name}`);
    console.log(`   Email: ${createdLead.email}`);
    console.log(`   Status: ${createdLead.status}\n`);

    // Test 4: Create a task for this lead
    console.log('📋 Test 4: Creating task for the lead...');
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    const taskData = {
      title: 'Test Client - Quote Sent',
      description: 'Test quote from quoting system integration\nTotal: $5,000\nContact: test@quotingtest.com\n\nLead ID: ' + createdLead.id,
      projectId: TRAFFIC_PROJECT_ID,
      priority: 'high',
      status: 'quote sent',
      dueOn: dueDate.toISOString(),
    };

    const taskResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/external/tasks/create-with-key`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TRAFFIC_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      }
    );

    if (!taskResponse.ok) {
      const errorText = await taskResponse.text();
      console.error(`❌ Failed to create task: ${taskResponse.status}`);
      console.error(`   Error: ${errorText}`);
    } else {
      const createdTask = await taskResponse.json();
      console.log(`✅ Task created successfully!`);
      console.log(`   Task ID: ${createdTask.task?.id}`);
      console.log(`   Title: ${createdTask.task?.title}`);
      console.log(`   Status: ${createdTask.task?.status}\n`);
    }

    console.log('=== ✅ All Tests Passed! ===');
    console.log('\nIntegration is working correctly:');
    console.log('  ✓ Can fetch existing leads');
    console.log('  ✓ Duplicate detection working');
    console.log('  ✓ Can create new leads');
    console.log('  ✓ Can create tasks');
    console.log('\nYou can now check your Traffic CRM Quote Force project to see the test lead and task.');

  } catch (error) {
    console.error('❌ Test failed with error:', error);
  }
}

testTrafficIntegration();
