
const bcrypt = require('bcrypt');

async function generateHash() {
  const password = 'password123';
  const hash = await bcrypt.hash(password, 12);
  
  console.log('Generated bcrypt hash for "password123":');
  console.log(hash);
  console.log('');
  console.log('SQL command to insert admin:');
  console.log(`INSERT INTO users (username, email, password, role) VALUES ('quote-admin', 'admin@quotes.com', '${hash}', 'admin');`);
}

generateHash().catch(console.error);
