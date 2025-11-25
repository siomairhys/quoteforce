/**
 * Test Traffic CRM Project Creation API
 * Tests if projects can be created via external API
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');

console.log('=== Testing Traffic CRM Project Creation API ===\n');
console.log(`Base URL: ${TRAFFIC_BASE_URL}`);
console.log(`API Key: ${TRAFFIC_API_KEY ? '✓ Present' : '✗ Missing'}\n`);

async function testProjectAPI() {
  const timestamp = Date.now();
  
  // TEST 1: Create a new project with Bearer token
  console.log('📁 Test 1: Create Project with Bearer Token');
  console.log('   Endpoint: POST /api/projects');
  
  const newProject = {
    title: `Quote System Test Project ${timestamp}`,
    description: 'Test project created from quoting system integration',
    status: 'active',
    enableBudgeting: false,
    enableBidding: false,
    enableTaskStatuses: true,
    enableTaskPriorities: true
  };

  console.log(`   Project: ${newProject.title}`);

  try {
    const createResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/projects`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TRAFFIC_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newProject)
      }
    );

    console.log(`   Status: ${createResponse.status} ${createResponse.statusText}`);

    if (createResponse.ok) {
      const createdProject = await createResponse.json();
      console.log(`   ✅ SUCCESS: Project created with ID ${createdProject.id}`);
      console.log(`   Details:`);
      console.log(`      Title: ${createdProject.title}`);
      console.log(`      Status: ${createdProject.status}`);
      console.log(`      ID: ${createdProject.id}`);
    } else {
      const errorText = await createResponse.text();
      console.log(`   ❌ FAILED: ${errorText}`);
      
      // Try with X-Access-Key instead
      console.log('\n📁 Test 1b: Try with X-Access-Key instead');
      
      const retryResponse = await fetch(
        `${TRAFFIC_BASE_URL}/api/projects`,
        {
          method: 'POST',
          headers: {
            'X-Access-Key': TRAFFIC_API_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newProject)
        }
      );

      console.log(`   Status: ${retryResponse.status} ${retryResponse.statusText}`);

      if (retryResponse.ok) {
        const createdProject = await retryResponse.json();
        console.log(`   ✅ SUCCESS: Project created with ID ${createdProject.id}`);
      } else {
        const retryError = await retryResponse.text();
        console.log(`   ❌ FAILED: ${retryError}`);
      }
    }
  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}`);
  }

  // TEST 2: Check if there's an external project creation endpoint
  console.log('\n📁 Test 2: Try External Project Creation Endpoint');
  console.log('   Endpoint: POST /api/external/projects/create-with-key');
  
  try {
    const externalResponse = await fetch(
      `${TRAFFIC_BASE_URL}/api/external/projects/create-with-key`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...newProject,
          title: `Quote System Test Project B ${timestamp}`,
          apiKey: TRAFFIC_API_KEY
        })
      }
    );

    console.log(`   Status: ${externalResponse.status} ${externalResponse.statusText}`);

    if (externalResponse.ok) {
      const createdProject = await externalResponse.json();
      console.log(`   ✅ SUCCESS: Project created with ID ${createdProject.id || createdProject.project?.id}`);
    } else {
      const errorText = await externalResponse.text();
      console.log(`   ❌ FAILED: ${errorText}`);
      console.log('   ℹ️  External project creation endpoint may not exist');
    }
  } catch (error) {
    console.log(`   ❌ ERROR: ${error.message}`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Summary');
  console.log('='.repeat(60));
  console.log('\nProject creation typically requires user session authentication.');
  console.log('For external integrations, use the pre-configured TRAFFIC_PROJECT_ID.');
  console.log('\nCurrent project ID: ' + process.env.TRAFFIC_PROJECT_ID);
}

testProjectAPI();
