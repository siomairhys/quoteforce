/**
 * Test Traffic CRM task status updates
 * Tests updating an existing task (Task ID 2222 from our previous test)
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');

console.log('=== Testing Traffic Task Status Update ===\n');

async function testTaskUpdate() {
  try {
    const taskId = 2222; // Task we created earlier
    
    console.log(`📝 Updating Task ID ${taskId} status to "completed"...`);
    
    const updateData = {
      status: 'completed',
      content: 'Quote approved by client via e-signature. Total: $10,000 (TEST)',
      apiKey: TRAFFIC_API_KEY
    };

    console.log('Update data:', JSON.stringify(updateData, null, 2));
    console.log('');

    const response = await fetch(
      `${TRAFFIC_BASE_URL}/api/external/tasks/${taskId}/status`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      }
    );

    console.log(`Response Status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Failed to update task:', errorText);
      return;
    }

    const result = await response.json();
    console.log('\n✅ Task updated successfully!');
    console.log('Response:', JSON.stringify(result, null, 2));

    console.log('\n=== ✅ TASK UPDATE WORKS! ===');
    console.log('\nYour quoting system can now:');
    console.log('  ✓ Create leads in Traffic');
    console.log('  ✓ Create tasks in Traffic');
    console.log('  ✓ Update task status in Traffic');
    console.log('\nThe integration is fully operational! 🎉');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
  }
}

testTaskUpdate();
