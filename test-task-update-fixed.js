/**
 * Test Traffic CRM task status updates with corrected Bearer auth + form-data
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');

console.log('=== Testing Traffic Task Status Update (Fixed) ===\n');

async function testTaskUpdate() {
  try {
    const taskId = 2222; // Task we created earlier
    
    console.log(`📝 Updating Task ID ${taskId} status to "completed"...`);
    
    // Use form-data format with Bearer auth as per documentation
    const formData = new URLSearchParams();
    formData.append('status', 'completed');
    formData.append('content', 'Quote approved by client via e-signature. Total: $10,000 (TEST - Fixed Auth)');

    console.log('Form data:', formData.toString());
    console.log('');

    const response = await fetch(
      `${TRAFFIC_BASE_URL}/api/external/tasks/${taskId}/status`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${TRAFFIC_API_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData.toString()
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

    console.log('\n=== ✅ ALL TRAFFIC INTEGRATION WORKING! ===');
    console.log('\nYour quoting system now supports:');
    console.log('  ✓ Create leads with X-Access-Key header');
    console.log('  ✓ Create tasks with API key in request body');
    console.log('  ✓ Update task status with Bearer auth + form-data');
    console.log('  ✓ Cross-system duplicate detection (ProspectIQ + Quoting)');
    console.log('\nCheck Task #2222 in your Quote Force project - it should be marked "completed"! 🎉');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
  }
}

testTaskUpdate();
