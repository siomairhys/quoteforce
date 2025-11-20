/**
 * Test different authentication methods for Traffic CRM
 */

const TRAFFIC_API_KEY = process.env.TRAFFIC_API_KEY;
const TRAFFIC_BASE_URL = process.env.TRAFFIC_BASE_URL?.replace(/\/$/, '');
const TRAFFIC_PROJECT_ID = parseInt(process.env.TRAFFIC_PROJECT_ID || '0');

console.log('=== Testing Traffic CRM Authentication Methods ===\n');

async function testAuthMethods() {
  const methods = [
    {
      name: 'Method 1: Bearer Token in Authorization header',
      headers: {
        'Authorization': `Bearer ${TRAFFIC_API_KEY}`
      }
    },
    {
      name: 'Method 2: X-API-Key header',
      headers: {
        'X-API-Key': TRAFFIC_API_KEY
      }
    },
    {
      name: 'Method 3: API-Key header',
      headers: {
        'API-Key': TRAFFIC_API_KEY
      }
    },
    {
      name: 'Method 4: Token header',
      headers: {
        'Token': TRAFFIC_API_KEY
      }
    },
    {
      name: 'Method 5: Authorization with API key prefix',
      headers: {
        'Authorization': `ApiKey ${TRAFFIC_API_KEY}`
      }
    },
    {
      name: 'Method 6: Plain Authorization',
      headers: {
        'Authorization': TRAFFIC_API_KEY
      }
    }
  ];

  for (const method of methods) {
    console.log(`\n🔐 Testing: ${method.name}`);
    console.log(`   Headers: ${JSON.stringify(method.headers)}`);
    
    try {
      const response = await fetch(
        `${TRAFFIC_BASE_URL}/api/projects/${TRAFFIC_PROJECT_ID}/leads`,
        {
          headers: method.headers
        }
      );

      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log(`   ✅ SUCCESS! This authentication method works!`);
        console.log(`   Response: ${Array.isArray(data) ? `${data.length} leads found` : 'Data received'}`);
        return { method: method.name, headers: method.headers, data };
      } else {
        const errorText = await response.text();
        console.log(`   ❌ Failed: ${errorText.substring(0, 100)}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }

  console.log('\n\n❌ None of the authentication methods worked.');
  console.log('Possible issues:');
  console.log('1. API key might be expired or invalid');
  console.log('2. API endpoint might have changed');
  console.log('3. Account might not have API access enabled');
  console.log('\nPlease verify in Traffic CRM settings.');
}

testAuthMethods();
