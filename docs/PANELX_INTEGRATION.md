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
