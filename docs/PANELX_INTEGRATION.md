# Incodee PanelX Integration

PanelX is a centralized authentication and subscription management system. Quote Force integrates with PanelX to provide single sign-on (SSO) across multiple Incodee applications.

---

## Overview

**Purpose:** Centralized user authentication and subscription management across Incodee apps (Quote Force, ProspectIQ, Traffic CRM, etc.)

**Authentication Flow:**
1. User registers in Quote Force → also registered in PanelX (same credentials)
2. User logs in → authenticated via PanelX (if configured) or local auth fallback
3. PanelX issues JWT tokens with 7-day expiry
4. JWT tokens can be used to authenticate with other Incodee services (like Traffic CRM)

---

## Base URL

```
Default: https://incodee-panelx.replit.app
Configurable via: PANELX_BASE_URL environment variable or admin settings
```

---

## Authentication Header

All PanelX API calls require an X-API-Key header:

```typescript
headers: {
  'X-API-Key': 'your-panelx-api-key',
  'Content-Type': 'application/json'
}
```

For token verification, also include Authorization header:
```typescript
headers: {
  'X-API-Key': 'your-panelx-api-key',
  'Authorization': 'Bearer jwt-token-here'
}
```

---

## API Endpoints

### Register User

**Endpoint:** `POST /api/auth/register`

**Description:** Creates a new user in PanelX. Called automatically when users register in Quote Force.

**Request Body:**
```json
{
  "username": "user@example.com",
  "password": "user-password",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response (200):**
```json
{
  "userId": "uuid-here",
  "username": "user@example.com",
  "message": "User registered successfully"
}
```

**Error (400):**
```json
{
  "error": "Username already exists"
}
```

**Our Function:** `registerUserInPanelX(apiKey, baseUrl, username, password, email, firstName, lastName)`

**Status:** ✅ Implemented

---

### Login User

**Endpoint:** `POST /api/auth/login`

**Description:** Authenticates user and returns a JWT token. The token can be used for subsequent API calls to PanelX and other Incodee services.

**Request Body:**
```json
{
  "username": "user@example.com",
  "password": "user-password"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid-here",
    "username": "user@example.com",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "status": "active"
  }
}
```

**Error (401):**
```json
{
  "error": "Invalid credentials"
}
```

**Our Function:** `loginUserViaPanelX(apiKey, baseUrl, username, password)`

**Status:** ✅ Implemented

---

### Verify Token

**Endpoint:** `GET /api/auth/verify`

**Description:** Validates a JWT token and returns user information if valid.

**Headers:**
```
X-API-Key: your-api-key
Authorization: Bearer jwt-token-here
```

**Response (200):**
```json
{
  "valid": true,
  "user": {
    "id": "uuid-here",
    "username": "user@example.com",
    "email": "user@example.com"
  }
}
```

**Error (401):**
```json
{
  "valid": false,
  "error": "Token expired or invalid"
}
```

**Our Function:** `verifyTokenWithPanelX(apiKey, baseUrl, token)`

**Status:** ✅ Implemented

---

### Validate Access

**Endpoint:** `POST /api/auth/validate-access`

**Description:** Checks if a user has an active subscription for Quote Force.

**Request Body:**
```json
{
  "userId": "panelx-user-uuid"
}
```

**Response (200):**
```json
{
  "hasAccess": true,
  "user": {
    "id": "uuid-here",
    "username": "user@example.com"
  },
  "app": {
    "id": "app-uuid",
    "code": "quoteforce",
    "name": "Quote Force"
  },
  "subscription": {
    "id": "sub-uuid",
    "status": "active",
    "plan": "premium",
    "startedAt": "2025-01-01T00:00:00.000Z",
    "expiresAt": "2026-01-01T00:00:00.000Z"
  }
}
```

**Response (No Access):**
```json
{
  "hasAccess": false,
  "error": "No active subscription found"
}
```

**Our Function:** `validateUserAccess(apiKey, baseUrl, userId)`

**Status:** ✅ Implemented

---

## Implementation Status

| Endpoint | Function | Status |
|----------|----------|--------|
| Register User | `registerUserInPanelX` | ✅ Working |
| Login User | `loginUserViaPanelX` | ✅ Working |
| Verify Token | `verifyTokenWithPanelX` | ✅ Working |
| Validate Access | `validateUserAccess` | ✅ Working |
| JWT API Auth | `verifyPanelXJwt` middleware | ✅ Working |

---

## JWT API Authentication

External applications can use PanelX JWT tokens to authenticate with QuoteForce APIs. This enables seamless integration with other Incodee apps like ProspectIQ and Traffic CRM.

### How It Works

1. **Get JWT Token** - Login via PanelX to get a JWT token
2. **Use Bearer Auth** - Include the token in API requests: `Authorization: Bearer <token>`
3. **Automatic Verification** - QuoteForce verifies the token with PanelX
4. **Subscription Check** - User must have an active QuoteForce subscription in PanelX
5. **Auto-Provisioning** - New users are automatically created in QuoteForce on first access

### Usage Example

```bash
# Step 1: Login to PanelX to get a JWT token
TOKEN=$(curl -X POST https://incodee-panelx.replit.app/api/auth/login \
  -H "X-API-Key: $PANELX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"username": "user@example.com", "password": "password"}' \
  | jq -r '.token')

# Step 2: Use the token to access QuoteForce APIs
curl https://quoteforce.example.com/api/quotes \
  -H "Authorization: Bearer $TOKEN"

# Create a quote
curl -X POST https://quoteforce.example.com/api/quotes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "client-uuid",
    "title": "Office Renovation",
    "lineItems": [
      {"description": "Labor", "quantity": 10, "unitPrice": 100, "unit": "hours"}
    ]
  }'

# Get proposals
curl https://quoteforce.example.com/api/proposals \
  -H "Authorization: Bearer $TOKEN"
```

### Supported Endpoints

All authenticated API endpoints support JWT authentication:

| Category | Endpoints |
|----------|-----------|
| **Quotes** | GET/POST/PUT/DELETE `/api/quotes`, `/api/quotes/:id`, `/api/quotes/:id/pdf` |
| **Proposals** | GET/POST/PUT/DELETE `/api/proposals`, `/api/proposals/:id`, `/api/proposals/:id/pdf` |
| **Clients** | GET/POST/PUT/DELETE `/api/clients`, `/api/clients/:id` |
| **Company** | GET/POST/PUT `/api/company`, `/api/company/:id` |
| **Line Items** | POST/PUT/DELETE `/api/quotes/:id/line-items`, `/api/line-items/:id` |

### Error Responses

| Status | Error | Description |
|--------|-------|-------------|
| 401 | `Invalid or expired JWT token` | Token verification failed |
| 403 | `No active QuoteForce subscription` | User doesn't have QuoteForce access in PanelX |
| 409 | `Account linking required` | Email matches existing account - user must link via web |
| 503 | `Authentication service unavailable` | PanelX is unreachable |

### Security Features

- **Stateless Authentication** - JWT tokens don't create persistent sessions
- **Subscription Verification** - Users must have active QuoteForce subscription
- **No Auto-Linking** - Existing accounts with matching email must be linked manually via web
- **Username Collision Handling** - Auto-provisioned users get unique usernames if collision occurs

### Implementation

**File:** `server/routes.ts`

**Type Declaration:**
```typescript
declare global {
  namespace Express {
    interface Request {
      userId?: string; // Unified user ID - set by requireAuth from JWT, session, or API key
      jwtUser?: {
        id: string;
        username: string;
        email?: string;
        panelxUserId: string;
      };
    }
  }
}
```

**JWT Verification Middleware:**
```typescript
// JWT verification middleware for PanelX tokens
// Authenticates per-request without creating sessions (stateless auth)
const verifyPanelXJwt = async (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  
  // Skip if no Bearer token (fall through to session auth)
  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }
  
  const token = authHeader.substring(7);
  
  try {
    // Get system PanelX settings (or fall back to env vars)
    const baseUrl = panelxBaseUrlSetting?.value || process.env.PANELX_BASE_URL;
    const apiKey = decrypt(panelxApiKeyEncryptedSetting?.value) || process.env.PANELX_API_KEY;
    
    if (!baseUrl || !apiKey) {
      return next(); // PanelX not configured, skip JWT verification
    }
    
    // Verify the JWT token with PanelX
    const verifyResult = await verifyTokenWithPanelX(apiKey, baseUrl, token);
    
    if (!verifyResult.valid || !verifyResult.user) {
      return res.status(401).json({ error: 'Invalid or expired JWT token' });
    }
    
    // Verify subscription access - require explicit active status
    const accessResult = await validateUserAccess(apiKey, baseUrl, verifyResult.user.id);
    
    if (!accessResult.hasAccess || accessResult.hasAccess !== true) {
      return res.status(403).json({ 
        error: 'No active QuoteForce subscription',
        message: 'Please subscribe to QuoteForce via PanelX to access this API'
      });
    }
    
    if (!accessResult.subscription || accessResult.subscription.status !== 'active') {
      return res.status(403).json({ 
        error: 'Subscription not active',
        message: `Your subscription status is "${accessResult.subscription?.status}". Please renew via PanelX.`
      });
    }
    
    // Find existing user by PanelX ID only (no auto-linking by email for security)
    let localUser = await storage.getUserByPanelxUserId(verifyResult.user.id);
    
    if (!localUser) {
      // Check for existing account with same email - refuse auto-link for security
      if (verifyResult.user.email) {
        const existingByEmail = await storage.getUserByEmail(verifyResult.user.email);
        if (existingByEmail && !existingByEmail.panelxUserId) {
          return res.status(409).json({ 
            error: 'Account linking required',
            message: 'An account with this email exists. Please log in via web to link your PanelX account.'
          });
        }
      }
      
      // Auto-provision new user from PanelX
      let username = verifyResult.user.username;
      const existingByUsername = await storage.getUserByUsername(username);
      if (existingByUsername) {
        // Generate unique username with random suffix
        const suffix = Math.random().toString(36).substring(2, 8);
        username = `${verifyResult.user.username}_${suffix}`;
      }
      
      localUser = await storage.createUser({
        username,
        email: verifyResult.user.email || `${username}@panelx.local`,
        password: null, // No password for PanelX-only users
        role: 'user',
        subscriptionTier: 'free',
        panelxUserId: verifyResult.user.id
      });
    }
    
    // Set JWT user on request (per-request auth, no session mutation)
    req.jwtUser = {
      id: localUser.id,
      username: localUser.username,
      email: localUser.email || undefined,
      panelxUserId: verifyResult.user.id
    };
    
    // DO NOT set req.session.userId - JWT auth is stateless per-request
    next();
  } catch (error) {
    return res.status(503).json({ error: 'Authentication service unavailable' });
  }
};

// Apply JWT verification middleware to all API routes
app.use('/api', verifyPanelXJwt);
```

**Updated requireAuth Middleware:**
```typescript
// Auth middleware - supports session, JWT, and API key authentication
// Sets req.userId as a unified accessor for downstream routes
const requireAuth = (req: any, res: any, next: any) => {
  // Check for JWT-authenticated user first (stateless - no session mutation)
  if (req.jwtUser) {
    req.userId = req.jwtUser.id;
    return next();
  }
  
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ message: "Authentication required" });
  }

  // Set unified req.userId for session-based auth too
  req.userId = req.session.userId;
  next();
};
```

---

## Helper Functions

### registerUserWithPanelX
High-level wrapper that handles API key decryption and name splitting.

### authenticateViaPanelX
High-level wrapper that handles API key decryption for login.

### checkPanelXConfiguration
Checks if PanelX is configured for a user/system.

---

## Configuration

### System-Level (Admin Settings)

Stored encrypted in `system_settings` table:
- `panelx_base_url` - PanelX portal URL
- `panelx_key_name` - Display name for the API key
- `panelx_api_key` - Encrypted system API key

### Environment Variables (Fallback)

```bash
PANELX_BASE_URL=https://incodee-panelx.replit.app
PANELX_API_KEY=your-api-key-here
```

### Per-User Settings

Users can configure their own PanelX API key:
- `panelxApiKeyName` - Display name
- `panelxApiKey` - Encrypted per-user API key

---

## Database Fields

**Users Table:**
- `panelxUserId` - UUID from PanelX (links local user to PanelX user)
- `panelxApiKeyName` - Per-user API key name
- `panelxApiKey` - Per-user encrypted API key

**System Settings Table:**
- `panelx_base_url` - System-wide PanelX URL
- `panelx_key_name` - System API key name
- `panelx_api_key` - System encrypted API key

---

## API Routes in Quote Force

| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/admin/panelx-settings` | GET | Get system config | Admin |
| `/api/admin/panelx-settings` | PUT | Save system config | Admin |
| `/api/admin/panelx-settings` | DELETE | Remove system config | Admin |
| `/api/panelx-settings` | GET | Get user's config | User |
| `/api/panelx-settings` | PUT | Save user's config | User |
| `/api/panelx-settings` | DELETE | Remove user's config | User |
| `/api/panelx-status` | GET | Check subscription status | User |

---

## Graceful Degradation

If PanelX is not configured or fails:
1. Local authentication still works
2. User can log in with local credentials
3. Error is logged but does not block login

---

## Auto-Provisioning

When a user exists in PanelX but not in Quote Force:
1. PanelX login succeeds
2. Quote Force checks if local user exists
3. If not, creates local user with PanelX user ID
4. User is logged in seamlessly

---

## SSO Callback (Cross-App Authentication)

Quote Force supports receiving SSO callbacks from other Incodee apps (ProspectIQ, Traffic CRM).

### Verify SSO Token

**Endpoint:** `POST /api/sso/verify`

**Description:** Verifies a single-use SSO token from PanelX.

**Request Body:**
```json
{
  "token": "sso_abc123..."
}
```

**Response (200):**
```json
{
  "valid": true,
  "user": {
    "id": "panelx-user-id",
    "username": "john.smith",
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Smith"
  },
  "sourceApp": {
    "id": "app-id",
    "code": "prospectiq",
    "name": "ProspectIQ"
  },
  "redirectPath": "/quotes",
  "expiresAt": "2025-12-08T15:30:00Z"
}
```

**Our Function:** `verifySsoToken(token)`

**Status:** ✅ Implemented

---

### SSO Callback Endpoint

**Quote Force Endpoint:** `GET /portal/sso/callback?token=xxx`

**Description:** Receives SSO redirect from other apps, verifies token, creates session.

**Flow:**
1. User in ProspectIQ clicks "Open in Quote Force"
2. ProspectIQ requests SSO token from PanelX
3. User redirected to `/portal/sso/callback?token=xxx`
4. Quote Force verifies token with PanelX
5. Auto-provisions user if needed
6. Creates session, redirects to target page

**Auto-Provisioning:** If user exists in PanelX but not Quote Force, a local user is created automatically.

**Status:** ✅ Implemented

---

## File Location

All PanelX integration code is in: `server/panelx-integration.ts`

---

## Related Documentation

- [Traffic API Integration](./TRAFFIC_API_INTEGRATION.md) - Traffic CRM integration
- [SSO Callback Integration](./SSO_CALLBACK_INTEGRATION.md) - Detailed SSO flow
- [ProspectIQ API](./PROSPECTIQ_API.md) - External quote creation
