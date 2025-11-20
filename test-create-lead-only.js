/**
 * Test creating a lead directly in Traffic CRM
 * Skip the fetch existing leads step
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');
const TRAFFIC_PROJECT_ID = parseInt(process.env.TRAFFIC_PROJECT_ID || '0');

console.log('=== Testing Direct Lead Creation in Traffic ===\n');
console.log('Configuration:');
console.log(`  Base URL: ${TRAFFIC_BASE_URL}`);
console.log(`  Project ID: ${TRAFFIC_PROJECT_ID}`);
console.log(`  API Key: ${TRAFFIC_API_KEY}\n`);

async function testCreateLead() {
  try {
    // Create a test lead with unique email
    const timestamp = Date.now();
    const testEmail = `test.${timestamp}@quotingtest.com`;
    
    console.log('📝 Creating test lead...');
    const testLead = {
      name: 'Test Client - Quote System',
      company: 'Test Company Inc.',
      email: testEmail,
      phone: '+63 912 345 6789',
      status: 'contacted',
      priority: 'medium',
      estimatedValue: 5000,
      source: 'website',
      notes: 'Test lead created by quoting system - Direct creation test',
      metadata: [
        { key: 'test_timestamp', value: timestamp.toString() },
        { key: 'created_by', value: 'Quoting System Test' }
      ]
    };

    console.log('Lead data:');
    console.log(JSON.stringify(testLead, null, 2));
    console.log('');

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

    console.log(`Response Status: ${createResponse.status} ${createResponse.statusText}`);

    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error('❌ Failed to create lead');
      console.error('Error response:', errorText);
      return null;
    }

    const createdLead = await createResponse.json();
    console.log('\n✅ Lead created successfully!');
    console.log('Lead details:');
    console.log(JSON.stringify(createdLead, null, 2));

    // Now try to create a task for this lead
    console.log('\n📋 Creating task for the lead...');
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

    console.log('Task data:');
    console.log(JSON.stringify(taskData, null, 2));
    console.log('');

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

    console.log(`Task Response Status: ${taskResponse.status} ${taskResponse.statusText}`);

    if (!taskResponse.ok) {
      const errorText = await taskResponse.text();
      console.error('❌ Failed to create task');
      console.error('Error response:', errorText);
      return;
    }

    const createdTask = await taskResponse.json();
    console.log('\n✅ Task created successfully!');
    console.log('Task details:');
    console.log(JSON.stringify(createdTask, null, 2));

    console.log('\n=== ✅ SUCCESS! ===');
    console.log('\nThe quoting system can successfully:');
    console.log('  ✓ Create leads in Traffic CRM');
    console.log('  ✓ Create tasks in Traffic CRM');
    console.log('\nCheck your Traffic CRM Quote Force project to see:');
    console.log(`  - New lead: ${createdLead.name} (${testEmail})`);
    console.log(`  - New task: ${createdTask.task?.title || 'Test Client - Quote Sent'}`);

  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
  }
}

testCreateLead();
