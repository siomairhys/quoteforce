/**
 * Test Traffic CRM with X-Access-Key header
 * Based on the correct documentation
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');
const TRAFFIC_PROJECT_ID = parseInt(process.env.TRAFFIC_PROJECT_ID || '0');

console.log('=== Testing Traffic with X-Access-Key Header ===\n');
console.log('Configuration:');
console.log(`  Base URL: ${TRAFFIC_BASE_URL}`);
console.log(`  Project ID: ${TRAFFIC_PROJECT_ID}`);
console.log(`  API Key: ${TRAFFIC_API_KEY}\n`);

async function testWithAccessKey() {
  try {
    // Test 1: Fetch existing leads
    console.log('📋 Test 1: Fetching existing leads with X-Access-Key...');
    const leadsResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/projects/${TRAFFIC_PROJECT_ID}/leads`,
      {
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
        }
      }
    );

    console.log(`Response Status: ${leadsResponse.status} ${leadsResponse.statusText}`);

    if (!leadsResponse.ok) {
      const errorText = await leadsResponse.text();
      console.error('❌ Failed to fetch leads:', errorText);
    } else {
      const leads = await leadsResponse.json();
      console.log(`✅ Successfully fetched ${Array.isArray(leads) ? leads.length : 0} leads`);
      if (Array.isArray(leads) && leads.length > 0) {
        console.log(`   Example: ${leads[0].name} (${leads[0].email || 'no email'})`);
      }
    }
    console.log('');

    // Test 2: Create a new lead
    const timestamp = Date.now();
    const testEmail = `test.${timestamp}@quotingtest.com`;
    
    console.log('📝 Test 2: Creating new lead with X-Access-Key...');
    const testLead = {
      name: 'Test Client - Quoting System',
      company: 'Test Company Inc.',
      email: testEmail,
      phone: '+63 912 345 6789',
      status: 'new',
      priority: 'high',
      estimatedValue: '5000',
      source: 'Quoting System Integration',
      notes: 'Test lead created by quoting system - Using X-Access-Key',
      metadata: [
        { key: 'test_timestamp', value: timestamp.toString() },
        { key: 'created_by', value: 'Quoting System' },
        { key: 'quote_number', value: 'TEST-001' }
      ]
    };

    console.log('Lead data:', JSON.stringify(testLead, null, 2));

    const createResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/projects/${TRAFFIC_PROJECT_ID}/leads`,
      {
        method: 'POST',
        headers: {
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(testLead)
      }
    );

    console.log(`Response Status: ${createResponse.status} ${createResponse.statusText}`);

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error('❌ Failed to create lead:', errorText);
      return;
    }

    const createdLead = await createResponse.json();
    console.log('\n✅ Lead created successfully!');
    console.log(JSON.stringify(createdLead, null, 2));

    // Test 3: Create a task
    console.log('\n📋 Test 3: Creating task...');
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    const taskData = {
      title: 'Test Client - Quote Sent',
      description: `Test quote from quoting system\nTotal: $5,000\nContact: ${testEmail}\n\nLead ID: ${createdLead.id}`,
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
          'X-Access-Key': TRAFFIC_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      }
    );

    console.log(`Task Response Status: ${taskResponse.status} ${taskResponse.statusText}`);

    if (!taskResponse.ok) {
      const errorText = await taskResponse.text();
      console.error('❌ Failed to create task:', errorText);
    } else {
      const createdTask = await taskResponse.json();
      console.log('\n✅ Task created successfully!');
      console.log(JSON.stringify(createdTask, null, 2));
    }

    console.log('\n=== ✅ SUCCESS! ===');
    console.log('\nCheck your Traffic CRM Quote Force project:');
    console.log(`  → Lead: ${createdLead.name}`);
    console.log(`  → Email: ${testEmail}`);

  } catch (error) {
    console.error('\n❌ Test failed:', error);
  }
}

testWithAccessKey();
