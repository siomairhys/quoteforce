import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

// Encryption key MUST be stored in environment variable for security
// Generate one with: openssl rand -hex 32
if (!process.env.ENCRYPTION_KEY) {
  throw new Error('ENCRYPTION_KEY environment variable is required for encrypting sensitive data. Generate one with: openssl rand -hex 32');
}

// Parse the hex-encoded encryption key and validate it's exactly 32 bytes (256 bits)
const ENCRYPTION_KEY_BUFFER = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
if (ENCRYPTION_KEY_BUFFER.length !== 32) {
  throw new Error(`ENCRYPTION_KEY must be exactly 32 bytes (64 hex characters). Current length: ${ENCRYPTION_KEY_BUFFER.length} bytes. Generate a valid key with: openssl rand -hex 32`);
}

// Encrypt sensitive data before storing in database
export function encrypt(text: string): string {
  if (!text) return text;
  
  try {
    const iv = randomBytes(16);
    const cipher = createCipheriv('aes-256-cbc', ENCRYPTION_KEY_BUFFER, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Prepend IV to encrypted data (IV doesn't need to be secret)
    return iv.toString('hex') + ':' + encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt data');
  }
}

// Decrypt sensitive data when retrieving from database
export function decrypt(encryptedText: string): string {
  if (!encryptedText) return encryptedText;
  
  try {
    const parts = encryptedText.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    const decipher = createDecipheriv('aes-256-cbc', ENCRYPTION_KEY_BUFFER, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt data');
  }
}
