/**
 * Incodee PanelX Integration Service
 * Handles centralized authentication and user management
 * 
 * Authentication Flow:
 * 1. User registers in Quote Force → also registered in PanelX
 * 2. User logs in → credentials verified against PanelX
 * 3. PanelX issues JWT token with 7-day expiry
 * 4. Subscription access checked via PanelX
 * 
 * All API calls require X-API-Key header for app authentication
 */

import { decrypt } from "./crypto.js";

const DEFAULT_PANELX_BASE_URL = "https://incodee-panelx.replit.app";

interface PanelXUser {
  id: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  status?: string;
}

interface PanelXRegisterResult {
  success: boolean;
  userId?: string;
  username?: string;
  message?: string;
  error?: string;
}

interface PanelXLoginResult {
  success: boolean;
  token?: string;
  user?: PanelXUser;
  error?: string;
}

interface PanelXVerifyResult {
  valid: boolean;
  user?: PanelXUser;
  error?: string;
}

interface PanelXAccessResult {
  hasAccess: boolean;
  user?: PanelXUser;
  app?: {
    id: string;
    code: string;
    name: string;
  };
  subscription?: {
    id: string;
    status: string;
    plan: string;
    startedAt: string;
    expiresAt: string | null;
  } | null;
  error?: string;
}

export interface SsoVerifyResult {
  valid: boolean;
  user?: {
    id: string;
    username: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
  };
  sourceApp?: {
    id: string;
    code: string;
    name: string;
  };
  tenantId?: string;
  redirectPath?: string;
  expiresAt?: string;
  error?: string;
}

/**
 * Get decrypted PanelX API key for a user
 * @param encryptedApiKey - The encrypted API key from database
 * @returns Decrypted API key or null if not available
 */
function getDecryptedApiKey(encryptedApiKey: string | null): string | null {
  if (!encryptedApiKey) {
    return null;
  }
  try {
    return decrypt(encryptedApiKey);
  } catch (error) {
    console.error("Failed to decrypt PanelX API key:", error);
    return null;
  }
}

/**
 * Register a new user in Incodee PanelX
 * Called when a user registers in Quote Force to create them in the central system
 * 
 * @param apiKey - Decrypted PanelX API key
 * @param baseUrl - PanelX portal base URL
 * @param username - User's username
 * @param password - User's password (hashed by PanelX)
 * @param email - User's email (optional)
 * @param firstName - User's first name (optional)
 * @param lastName - User's last name (optional)
 * @returns Registration result with userId
 */
export async function registerUserInPanelX(
  apiKey: string,
  baseUrl: string,
  username: string,
  password: string,
  email?: string,
  firstName?: string,
  lastName?: string
): Promise<PanelXRegisterResult> {
  try {
    console.log(`🔐 Registering user in PanelX: ${username}`);

    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
        email,
        firstName,
        lastName,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`❌ PanelX registration failed: ${response.status}`);
      console.error(`   Error: ${data.error || data.message}`);
      return {
        success: false,
        error: data.error || data.message || `Registration failed: ${response.status}`,
      };
    }

    console.log(`✅ User registered in PanelX: ${data.userId}`);
    return {
      success: true,
      userId: data.userId,
      username: data.username,
      message: data.message,
    };
  } catch (error) {
    console.error("❌ PanelX registration error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during registration",
    };
  }
}

/**
 * Login a user via Incodee PanelX
 * Returns a JWT token that can be used for subsequent requests
 * 
 * @param apiKey - Decrypted PanelX API key
 * @param baseUrl - PanelX portal base URL
 * @param username - User's username
 * @param password - User's password
 * @returns Login result with JWT token
 */
export async function loginUserViaPanelX(
  apiKey: string,
  baseUrl: string,
  username: string,
  password: string
): Promise<PanelXLoginResult> {
  try {
    console.log(`🔐 Authenticating user via PanelX: ${username}`);

    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`❌ PanelX login failed: ${response.status}`);
      return {
        success: false,
        error: data.error || data.message || "Invalid credentials",
      };
    }

    console.log(`✅ User authenticated via PanelX: ${data.user?.id}`);
    return {
      success: true,
      token: data.token,
      user: data.user,
    };
  } catch (error) {
    console.error("❌ PanelX login error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during login",
    };
  }
}

/**
 * Verify a JWT token with Incodee PanelX
 * 
 * @param apiKey - Decrypted PanelX API key
 * @param baseUrl - PanelX portal base URL
 * @param token - JWT token to verify
 * @returns Verification result with user info if valid
 */
export async function verifyTokenWithPanelX(
  apiKey: string,
  baseUrl: string,
  token: string
): Promise<PanelXVerifyResult> {
  try {
    const response = await fetch(`${baseUrl}/api/auth/verify`, {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        "Authorization": `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        valid: false,
        error: data.error || data.message || "Token verification failed",
      };
    }

    return {
      valid: data.valid,
      user: data.user,
    };
  } catch (error) {
    console.error("❌ PanelX token verification error:", error);
    return {
      valid: false,
      error: error instanceof Error ? error.message : "Unknown error during verification",
    };
  }
}

/**
 * Validate user access to Quote Force via Incodee PanelX
 * Checks if the user has an active subscription for this app
 * 
 * @param apiKey - Decrypted PanelX API key
 * @param baseUrl - PanelX portal base URL
 * @param userId - PanelX user ID to check access for
 * @returns Access validation result with subscription info
 */
export async function validateUserAccess(
  apiKey: string,
  baseUrl: string,
  userId: string
): Promise<PanelXAccessResult> {
  try {
    console.log(`🔍 Checking PanelX access for user: ${userId}`);

    const response = await fetch(`${baseUrl}/api/auth/validate-access`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`❌ PanelX access check failed: ${response.status}`);
      return {
        hasAccess: false,
        error: data.error || data.message || "Access validation failed",
      };
    }

    console.log(`✅ PanelX access check result: ${data.hasAccess ? "granted" : "denied"}`);
    return {
      hasAccess: data.hasAccess,
      user: data.user,
      app: data.app,
      subscription: data.subscription,
    };
  } catch (error) {
    console.error("❌ PanelX access validation error:", error);
    return {
      hasAccess: false,
      error: error instanceof Error ? error.message : "Unknown error during access validation",
    };
  }
}

/**
 * Helper to check if PanelX integration is configured for a user
 * @param encryptedApiKey - The encrypted API key from user record
 * @returns Object with isConfigured flag and decrypted apiKey if available
 */
export function checkPanelXConfiguration(encryptedApiKey: string | null): {
  isConfigured: boolean;
  apiKey: string | null;
} {
  const apiKey = getDecryptedApiKey(encryptedApiKey);
  return {
    isConfigured: !!apiKey,
    apiKey,
  };
}

/**
 * Full registration flow: Register user in both Quote Force and PanelX
 * This is called during user registration when PanelX is configured
 * 
 * @param encryptedApiKey - Encrypted PanelX API key from admin/system settings
 * @param baseUrl - PanelX portal base URL
 * @param username - User's username
 * @param password - User's password (plaintext - will be hashed by both systems)
 * @param email - User's email
 * @param fullName - User's full name (will be split into firstName/lastName)
 * @returns Registration result with PanelX user ID if successful
 */
export async function registerUserWithPanelX(
  encryptedApiKey: string,
  baseUrl: string,
  username: string,
  password: string,
  email: string,
  fullName?: string
): Promise<PanelXRegisterResult> {
  const apiKey = getDecryptedApiKey(encryptedApiKey);
  
  if (!apiKey) {
    return {
      success: false,
      error: "PanelX API key not configured or decryption failed",
    };
  }

  // Split full name into first and last name
  let firstName: string | undefined;
  let lastName: string | undefined;
  
  if (fullName) {
    const nameParts = fullName.trim().split(/\s+/);
    firstName = nameParts[0];
    lastName = nameParts.slice(1).join(" ") || undefined;
  }

  return registerUserInPanelX(apiKey, baseUrl, username, password, email, firstName, lastName);
}

/**
 * Full login flow: Authenticate user via PanelX
 * 
 * @param encryptedApiKey - Encrypted PanelX API key
 * @param baseUrl - PanelX portal base URL
 * @param username - User's username
 * @param password - User's password
 * @returns Login result with token and user info
 */
export async function authenticateViaPanelX(
  encryptedApiKey: string,
  baseUrl: string,
  username: string,
  password: string
): Promise<PanelXLoginResult> {
  const apiKey = getDecryptedApiKey(encryptedApiKey);
  
  if (!apiKey) {
    return {
      success: false,
      error: "PanelX API key not configured or decryption failed",
    };
  }

  return loginUserViaPanelX(apiKey, baseUrl, username, password);
}

/**
 * Verify an SSO token with PanelX
 * Used for cross-app SSO callback authentication
 * 
 * @param token - The SSO token from the callback URL
 * @returns SSO verification result with user info and redirect path
 */
export async function verifySsoToken(token: string): Promise<SsoVerifyResult> {
  try {
    const { apiKey, baseUrl } = await getSystemPanelXConfig();
    
    if (!apiKey) {
      return { valid: false, error: "PanelX API key not configured" };
    }
    
    console.log(`🔐 Verifying SSO token with PanelX`);
    
    const response = await fetch(`${baseUrl}/api/sso/verify`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      console.error(`❌ SSO token verification failed: ${response.status}`);
      return {
        valid: false,
        error: data.error || data.message || "SSO verification failed",
      };
    }
    
    if (!data.valid) {
      console.warn(`⚠️ SSO token invalid or expired`);
      return {
        valid: false,
        error: data.error || "Token invalid or expired",
      };
    }
    
    console.log(`✅ SSO token verified for user: ${data.user?.username} from ${data.sourceApp?.name}`);
    
    return {
      valid: true,
      user: data.user,
      sourceApp: data.sourceApp,
      tenantId: data.tenantId,
      redirectPath: data.redirectPath,
      expiresAt: data.expiresAt,
    };
  } catch (error) {
    console.error("❌ SSO token verification error:", error);
    return {
      valid: false,
      error: error instanceof Error ? error.message : "Unknown error during SSO verification",
    };
  }
}

/**
 * Get system PanelX configuration
 * Helper to retrieve API key and base URL from environment or database
 * Note: Decrypted API key is returned but should be used immediately and not stored
 */
async function getSystemPanelXConfig(): Promise<{ apiKey: string | null; baseUrl: string }> {
  let apiKey: string | null = null;
  const baseUrl = process.env.PANELX_BASE_URL || DEFAULT_PANELX_BASE_URL;
  
  // Try environment variable first
  if (process.env.PANELX_API_KEY) {
    apiKey = process.env.PANELX_API_KEY;
  } else {
    // Fallback to database
    try {
      const { storage } = await import("./storage.js");
      const apiKeySetting = await storage.getSystemSetting("panelx_api_key");
      if (apiKeySetting?.value) {
        apiKey = decrypt(apiKeySetting.value);
      }
    } catch {
      // Silently fail - caller will handle null apiKey
    }
  }
  
  return { apiKey, baseUrl: baseUrl.replace(/\/$/, "") };
}
