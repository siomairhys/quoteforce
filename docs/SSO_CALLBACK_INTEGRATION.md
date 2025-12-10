# Cross-App SSO Callback Integration

This document describes the Single Sign-On (SSO) callback implementation in Quote Force, allowing users from other Portal apps (ProspectIQ, Traffic CRM) to authenticate seamlessly.

---

## Overview

When a user clicks a cross-app launch button in another Incodee app (e.g., "Open in Quote Force" from ProspectIQ), they are automatically logged into Quote Force without entering credentials.

### Flow

```
1. User in ProspectIQ clicks "Create Quote in Quote Force"
2. ProspectIQ requests SSO token from PanelX
3. PanelX creates short-lived, single-use token
4. User redirected to Quote Force: /portal/sso/callback?token=xxx
5. Quote Force verifies token with PanelX
6. Quote Force creates session (auto-provisions user if needed)
7. User lands on requested page, already logged in
```

---

## Implementation

### SSO Callback Endpoint

**Endpoint:** `GET /portal/sso/callback`

**Query Parameters:**
- `token` (required) - The SSO token from PanelX

**Location:** `server/routes.ts`

### Token Verification Function

**Function:** `verifySsoToken(token: string)`

**Location:** `server/panelx-integration.ts`

**Returns:**
```typescript
interface SsoVerifyResult {
  valid: boolean;
  user?: {
    id: string;           // PanelX user ID
    username: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
  };
  sourceApp?: {
    id: string;
    code: string;         // e.g., "prospectiq", "traffic"
    name: string;         // e.g., "ProspectIQ", "Traffic CRM"
  };
  tenantId?: string;      // Optional company/tenant context
  redirectPath?: string;  // Where to redirect after login
  expiresAt?: string;
  error?: string;
}
```

---

## User Resolution Logic

When an SSO callback is received:

1. **Find by PanelX ID** - Look up user by `panelxUserId`
2. **Find by Email** - If not found, try matching by email
3. **Link Existing** - If found by email, link to PanelX ID
4. **Auto-Provision** - If no user found, create new user from PanelX data

### Auto-Provisioning

New users created via SSO:
- Username: From PanelX user data
- Email: From PanelX or generated (`username@sso.local`)
- Password: Random secure hash (user won't need it)
- Role: `user` (default)
- PanelX ID: Linked for future SSO logins

---

## Session Data

After successful SSO login, the session contains:

```typescript
req.session.userId = user.id;              // Local Quote Force user ID
req.session.panelxUserId = verification.user.id;  // PanelX user ID
req.session.ssoSource = "prospectiq";      // Source app code
```

---

## Error Handling

| Error Code | Meaning | Redirect |
|------------|---------|----------|
| `invalid_sso_token` | Token missing or malformed | `/login?error=invalid_sso_token` |
| `sso_verification_failed` | PanelX rejected the token | `/login?error=sso_verification_failed` |
| `sso_error` | Internal error during SSO | `/login?error=sso_error` |

---

## PanelX API Endpoints Used

### Verify SSO Token

**Endpoint:** `POST /api/sso/verify`

**Request:**
```json
{
  "token": "sso_abc123..."
}
```

**Response:**
```json
{
  "valid": true,
  "user": {
    "id": "portal-user-id",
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

---

## Security Features

### Token Security
- **5-minute expiry** - Tokens expire quickly after issuance
- **Single-use** - Tokens invalidated after successful verification
- **App-scoped** - Tokens only valid for Quote Force
- **Signed** - PanelX signs tokens to prevent tampering

### Implementation Security
- **HTTPS only** - All SSO redirects must use HTTPS
- **No token logging** - Full SSO tokens never logged
- **Session security** - Standard session cookies (HttpOnly, Secure)

---

## Audit Logging

All SSO events are logged:

```
[SSO] Provisioning new user from ProspectIQ: john.smith
[SSO] Auto-provisioned user: john.smith (panelxUserId: abc-123)
[SSO] User john.smith authenticated via SSO from ProspectIQ
```

---

## Testing

### Manual Testing

1. Log in to ProspectIQ
2. Click an SSO launch button for Quote Force
3. Verify redirect to `/portal/sso/callback?token=...`
4. Verify session created and user logged in
5. Verify redirect to correct final destination

### Test URLs

```
# Valid SSO callback (token from PanelX)
GET /portal/sso/callback?token=sso_valid_token_here

# Missing token (should redirect to login with error)
GET /portal/sso/callback

# Invalid token (should redirect to login with error)
GET /portal/sso/callback?token=invalid
```

---

## Configuration

### Required Environment Variables

```bash
PANELX_API_KEY=your-panelx-api-key
PANELX_BASE_URL=https://incodee-panelx.replit.app
```

Or configure via Admin Settings in the database:
- `panelx_api_key` - Encrypted system API key
- `panelx_base_url` - PanelX portal URL

---

## Example: ProspectIQ Integration

When ProspectIQ wants to send a user to Quote Force:

```javascript
// ProspectIQ requests SSO token from PanelX
const response = await fetch('https://incodee-panelx.replit.app/api/sso/token', {
  method: 'POST',
  headers: {
    'X-API-Key': PROSPECTIQ_API_KEY,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    targetAppCode: 'quote-force',
    userId: currentUser.panelxId,
    redirectPath: '/quotes/new'
  })
});

const { redirectUrl } = await response.json();
// redirectUrl = "https://quoteforce.app/portal/sso/callback?token=sso_abc123..."

// Redirect user to Quote Force
window.location.href = redirectUrl;
```

---

## File Locations

| Component | Location |
|-----------|----------|
| SSO Callback Endpoint | `server/routes.ts` |
| Token Verification | `server/panelx-integration.ts` |
| User Lookup by PanelX ID | `server/storage.ts` |

---

## Related Documentation

- [PanelX Integration](./PANELX_INTEGRATION.md) - Authentication and subscription management
- [Traffic API Integration](./TRAFFIC_API_INTEGRATION.md) - Traffic CRM integration
- [ProspectIQ API](./PROSPECTIQ_API.md) - External quote creation API
