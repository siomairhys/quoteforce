# Quote Management System - API Documentation

## Table of Contents
1. [Authentication](#authentication)
2. [Subscription Management](#subscription-management)
3. [Company Management](#company-management)
4. [Client Management](#client-management)
5. [Quote Management](#quote-management)
6. [Line Items](#line-items)
7. [API Key Management](#api-key-management)
8. [External API (CRM Integration)](#external-api-crm-integration)
9. [Admin Endpoints](#admin-endpoints)
10. [PanelX Integration](#panelx-integration-centralized-authentication)
11. [SSO Callback](#sso-callback-cross-app-authentication)
12. [Traffic CRM Integration](#traffic-crm-integration)

---

## Base URL
```
http://localhost:5000/api
```

## Authentication Methods

### 1. Session-Based Authentication (Web Application)
- Used for web application login
- Session cookies are automatically managed by the browser
- Session expires after 24 hours of inactivity

### 2. API Key Authentication (External Integration)
- Used for CRM systems and external integrations
- Include API key in the `X-API-Key` header
- Two types: Default keys (user-scoped) and Master keys (access all quotes)

---

## Authentication

### Register User
**POST** `/auth/register`

Creates a new user account.

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

**Response (201):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "subscriptionTier": "free",
    "createdAt": "2025-10-21T12:00:00Z"
  }
}
```

---

### Login
**POST** `/auth/login`

Authenticates a user and creates a session.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "subscriptionTier": "premium",
    "subscriptionEndDate": "2026-10-21T12:00:00Z"
  }
}
```

---

### Logout
**POST** `/auth/logout`

Destroys the current session.

**Response (200):**
```json
{
  "message": "Logged out successfully"
}
```

---

### Get Current User
**GET** `/auth/me`

Returns the currently authenticated user.

**Headers:**
```
Cookie: connect.sid=<session-cookie>
```

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "subscriptionTier": "premium",
    "subscriptionStartDate": "2025-10-21T12:00:00Z",
    "subscriptionEndDate": "2026-10-21T12:00:00Z",
    "subscriptionAutoRenew": true
  }
}
```

---

### Update Profile
**PUT** `/auth/profile`

Updates the current user's profile.

**Request Body:**
```json
{
  "username": "johnsmith",
  "email": "johnsmith@example.com"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "username": "johnsmith",
    "email": "johnsmith@example.com"
  }
}
```

---

### Promote to Admin
**POST** `/auth/promote-to-admin`

Promotes the current user to admin role (development only).

**Response (200):**
```json
{
  "message": "User promoted to admin successfully"
}
```

---

## Subscription Management

### Get Subscription
**GET** `/subscription`

Returns the current user's subscription details.

**Response (200):**
```json
{
  "subscriptionTier": "premium",
  "subscriptionStartDate": "2025-10-21T12:00:00Z",
  "subscriptionEndDate": "2026-10-21T12:00:00Z",
  "subscriptionAutoRenew": true
}
```

---

### Update Subscription (Upgrade/Cancel)
**PUT** `/subscription`

Upgrades to a paid tier or cancels subscription.

**For Upgrade (Premium/VIP):**
```json
{
  "tier": "premium",
  "paymentIntentId": "pi_xxxxxxxxxxxx",
  "name": "John Doe",
  "email": "john@example.com"
}
```

**For Cancellation (Downgrade to Free):**
```json
{
  "tier": "free"
}
```

**Response (200) - Upgrade:**
```json
{
  "subscriptionTier": "premium",
  "subscriptionStartDate": "2025-10-21T12:00:00Z",
  "subscriptionEndDate": "2026-10-21T12:00:00Z",
  "subscriptionAutoRenew": true
}
```

**Response (200) - Cancellation:**
```json
{
  "subscriptionTier": "premium",
  "subscriptionStartDate": "2025-10-21T12:00:00Z",
  "subscriptionEndDate": "2026-10-21T12:00:00Z",
  "subscriptionAutoRenew": false,
  "message": "Your subscription will remain active until 10/21/2026"
}
```

**Note:** When cancelling, you retain access to your current tier until the subscription end date.

---

### Create Payment Intent
**POST** `/subscription/create-payment-intent`

Creates a Stripe payment intent for subscription upgrade.

**Request Body:**
```json
{
  "tier": "premium",
  "email": "john@example.com"
}
```

**Response (200):**
```json
{
  "clientSecret": "pi_xxxx_secret_yyyy"
}
```

---

### Check Quote Limit
**GET** `/subscription/quote-limit`

Returns the user's quote usage for the current month.

**Response (200):**
```json
{
  "tier": "free",
  "limit": 10,
  "used": 3,
  "remaining": 7,
  "canCreateMore": true
}
```

---

## Company Management

### Get Company
**GET** `/company`

Returns the current user's company information.

**Response (200):**
```json
{
  "company": {
    "id": "uuid",
    "userId": "uuid",
    "name": "ABC Construction",
    "email": "contact@abc.com",
    "phone": "+1-555-0100",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "postalCode": "10001",
    "country": "Philippines",
    "logo": "data:image/png;base64,...",
    "autoPopulateFromSection": true
  }
}
```

---

### Create Company
**POST** `/company`

Creates company information for the current user.

**Request Body:**
```json
{
  "name": "ABC Construction",
  "email": "contact@abc.com",
  "phone": "+1-555-0100",
  "address": "123 Main St",
  "city": "New York",
  "state": "NY",
  "postalCode": "10001",
  "country": "Philippines"
}
```

**Response (201):**
```json
{
  "company": { /* same as GET response */ }
}
```

---

### Update Company
**PUT** `/company/:id`

Updates company information.

**Request Body:** (all fields optional)
```json
{
  "name": "ABC Construction Ltd",
  "phone": "+1-555-0200"
}
```

**Response (200):**
```json
{
  "company": { /* updated company data */ }
}
```

---

### Upload Company Logo
**POST** `/company/logo`

Uploads a company logo (base64 encoded).

**Request Body:**
```json
{
  "logo": "data:image/png;base64,iVBORw0KGgoAAAANS..."
}
```

**Response (200):**
```json
{
  "company": { /* updated company with logo */ }
}
```

---

## Client Management

### Get All Clients
**GET** `/clients`

Returns all clients for the current user.

**Response (200):**
```json
{
  "clients": [
    {
      "id": "uuid",
      "userId": "uuid",
      "name": "John Smith",
      "email": "jsmith@example.com",
      "phone": "+1-555-0123",
      "company": "Smith Industries",
      "address": "456 Oak Ave",
      "city": "Los Angeles",
      "state": "CA",
      "postalCode": "90001",
      "country": "Philippines",
      "createdAt": "2025-10-21T12:00:00Z"
    }
  ]
}
```

---

### Create Client
**POST** `/clients`

Creates a new client.

**Request Body:**
```json
{
  "name": "John Smith",
  "email": "jsmith@example.com",
  "phone": "+1-555-0123",
  "company": "Smith Industries",
  "address": "456 Oak Ave",
  "city": "Los Angeles",
  "state": "CA",
  "postalCode": "90001",
  "country": "Philippines"
}
```

**Response (201):**
```json
{
  "client": { /* created client data */ }
}
```

---

### Update Client
**PUT** `/clients/:id`

Updates an existing client.

**Request Body:** (all fields optional)
```json
{
  "name": "John M. Smith",
  "phone": "+1-555-0124"
}
```

**Response (200):**
```json
{
  "client": { /* updated client data */ }
}
```

---

### Delete Client
**DELETE** `/clients/:id`

Deletes a client.

**Response (200):**
```json
{
  "message": "Client deleted successfully"
}
```

---

## Quote Management

### Get All Quotes
**GET** `/quotes`

Returns all quotes for the current user.

**Response (200):**
```json
{
  "quotes": [
    {
      "id": "uuid",
      "userId": "uuid",
      "clientId": "uuid",
      "number": "Q-001",
      "publicToken": "uuid",
      "title": "Office Renovation",
      "description": "Complete office renovation project",
      "status": "pending",
      "subtotal": "5000.00",
      "taxRate": "10.00",
      "taxAmount": "500.00",
      "discountPercent": "5.00",
      "discountAmount": "250.00",
      "shippingCost": "100.00",
      "total": "5350.00",
      "terms": "Payment due within 30 days",
      "validUntil": "2025-11-21T12:00:00Z",
      "createdAt": "2025-10-21T12:00:00Z",
      "updatedAt": "2025-10-21T12:00:00Z"
    }
  ]
}
```

---

### Get Quote by ID
**GET** `/quotes/:id`

Returns a specific quote with all line items.

**Response (200):**
```json
{
  "quote": {
    "id": "uuid",
    "number": "Q-001",
    "title": "Office Renovation",
    "status": "pending",
    "total": "5350.00",
    "lineItems": [
      {
        "id": "uuid",
        "description": "Drywall installation",
        "details": "100 sq ft of drywall",
        "quantity": "100.00",
        "unitPrice": "15.00",
        "total": "1500.00",
        "unit": "sq ft",
        "sortOrder": 0
      }
    ],
    "client": {
      "name": "John Smith",
      "email": "jsmith@example.com"
    }
  }
}
```

---

### Get Public Quote (No Auth Required)
**GET** `/quotes/public/:token`

Returns a quote accessible via public token.

**Response (200):**
```json
{
  "quote": { /* same as GET /quotes/:id */ }
}
```

---

### Download Quote PDF
**GET** `/quotes/:id/pdf`

Downloads the quote as a PDF file.

**Response (200):**
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="quote-Q-001.pdf"

<PDF binary data>
```

---

### Download Public Quote PDF
**GET** `/quotes/public/:token/pdf`

Downloads a public quote as PDF (no auth required).

**Response (200):**
```
Content-Type: application/pdf
<PDF binary data>
```

---

### Create Quote
**POST** `/quotes`

Creates a new quote with line items.

**Request Body:**
```json
{
  "clientId": "uuid",
  "title": "Office Renovation",
  "description": "Complete office renovation",
  "taxRate": "10.00",
  "discountPercent": "5.00",
  "shippingCost": "100.00",
  "terms": "Payment due within 30 days",
  "validUntil": "2025-11-21",
  "lineItems": [
    {
      "description": "Drywall installation",
      "details": "100 sq ft of drywall",
      "quantity": "100.00",
      "unitPrice": "15.00",
      "unit": "sq ft"
    }
  ]
}
```

**Response (201):**
```json
{
  "quote": { /* created quote with line items */ }
}
```

**Note:** Quote numbers are automatically generated per-client (Q-001, Q-002, etc.)

---

### Update Quote
**PUT** `/quotes/:id`

Updates an existing quote.

**Request Body:** (all fields optional)
```json
{
  "title": "Updated Office Renovation",
  "status": "approved",
  "taxRate": "12.00"
}
```

**Response (200):**
```json
{
  "quote": { /* updated quote */ }
}
```

---

### Delete Quote
**DELETE** `/quotes/:id`

Deletes a quote and all associated line items.

**Response (200):**
```json
{
  "message": "Quote deleted successfully"
}
```

---

## Line Items

### Create Line Item
**POST** `/quotes/:quoteId/line-items`

Adds a line item to a quote.

**Request Body:**
```json
{
  "description": "Paint labor",
  "details": "Interior wall painting",
  "quantity": "500.00",
  "unitPrice": "5.00",
  "unit": "sq ft"
}
```

**Response (201):**
```json
{
  "lineItem": {
    "id": "uuid",
    "quoteId": "uuid",
    "description": "Paint labor",
    "quantity": "500.00",
    "unitPrice": "5.00",
    "total": "2500.00",
    "unit": "sq ft"
  }
}
```

---

### Update Line Item
**PUT** `/line-items/:id`

Updates an existing line item.

**Request Body:** (all fields optional)
```json
{
  "quantity": "600.00",
  "unitPrice": "4.50"
}
```

**Response (200):**
```json
{
  "lineItem": { /* updated line item */ }
}
```

---

### Delete Line Item
**DELETE** `/line-items/:id`

Deletes a line item from a quote.

**Response (200):**
```json
{
  "message": "Line item deleted successfully"
}
```

---

## API Key Management

### Get All API Keys
**GET** `/api-keys`

Returns all API keys for the current user.

**Response (200):**
```json
{
  "apiKeys": [
    {
      "id": "uuid",
      "userId": "uuid",
      "name": "Default API Key",
      "key": "qf_xxxxxxxxxxxxxx",
      "isActive": true,
      "type": "default",
      "createdAt": "2025-10-21T12:00:00Z",
      "lastUsedAt": "2025-10-21T14:00:00Z"
    }
  ]
}
```

---

### Generate Default API Key
**POST** `/api-keys/generate-default`

Generates a default API key for the user.

**Response (201):**
```json
{
  "apiKey": {
    "id": "uuid",
    "name": "Default API Key",
    "key": "qf_xxxxxxxxxxxxxx",
    "type": "default"
  }
}
```

---

### Create Custom API Key
**POST** `/api-keys`

Creates a custom named API key.

**Request Body:**
```json
{
  "name": "Production CRM Key"
}
```

**Response (201):**
```json
{
  "apiKey": {
    "id": "uuid",
    "name": "Production CRM Key",
    "key": "qf_xxxxxxxxxxxxxx",
    "type": "default"
  }
}
```

---

### Delete API Key
**DELETE** `/api-keys/:id`

Deletes an API key.

**Response (200):**
```json
{
  "message": "API key deleted successfully"
}
```

---

## External API (CRM Integration)

### Authentication
All external API endpoints require an API key in the header:

```
X-API-Key: qf_xxxxxxxxxxxxxx
```

### Create Quote (External)
**POST** `/external/quotes`

Creates a quote from an external CRM system.

**Headers:**
```
X-API-Key: qf_xxxxxxxxxxxxxx
Content-Type: application/json
```

**Request Body:**
```json
{
  "client": {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+1-555-0199",
    "company": "Doe Enterprises",
    "address": "789 Pine St",
    "city": "Miami",
    "state": "FL",
    "postalCode": "33101",
    "country": "Philippines"
  },
  "quote": {
    "title": "Website Development",
    "description": "E-commerce website",
    "taxRate": "8.00",
    "discountPercent": "0",
    "shippingCost": "0",
    "terms": "50% upfront, 50% on completion",
    "validUntil": "2025-12-31"
  },
  "lineItems": [
    {
      "description": "Frontend Development",
      "details": "React + TypeScript",
      "quantity": "80",
      "unitPrice": "100",
      "unit": "hours"
    },
    {
      "description": "Backend Development",
      "details": "Node.js + PostgreSQL",
      "quantity": "60",
      "unitPrice": "100",
      "unit": "hours"
    }
  ]
}
```

**Response (201):**
```json
{
  "quote": {
    "id": "uuid",
    "number": "Q-001",
    "title": "Website Development",
    "status": "draft",
    "total": "15120.00",
    "lineItems": [ /* created line items */ ]
  }
}
```

**Notes:**
- If client exists (matched by email), existing client is used
- If client doesn't exist, a new client is created
- Quote number is auto-generated per client
- Quote totals are automatically calculated

---

### Get Quote (External)
**GET** `/external/quotes/:id`

Retrieves a specific quote.

**Headers:**
```
X-API-Key: qf_xxxxxxxxxxxxxx
```

**Response (200):**
```json
{
  "quote": {
    "id": "uuid",
    "number": "Q-001",
    "title": "Website Development",
    "status": "draft",
    "total": "15120.00",
    "lineItems": [ /* line items */ ],
    "client": { /* client data */ }
  }
}
```

**Notes:**
- Default API keys can only access quotes they created
- Master API keys can access all quotes

---

### List Quotes (External)
**GET** `/external/quotes`

Lists quotes with filtering options.

**Headers:**
```
X-API-Key: qf_xxxxxxxxxxxxxx
```

**Query Parameters:**
- `billTo` - Filter by client name
- `quoteNumber` - Filter by quote number (e.g., "Q-001")
- `quoteId` - Filter by quote ID
- `status` - Filter by status (draft, pending, approved, rejected)

**Example:**
```
GET /api/external/quotes?status=pending&billTo=Jane Doe
```

**Response (200):**
```json
{
  "quotes": [
    {
      "quoteId": "uuid",
      "quoteNumber": "Q-001",
      "billTo": "Jane Doe",
      "total": 15120.00,
      "status": "pending",
      "createdAt": "2025-10-21T12:00:00Z",
      "redirectUrl": "http://localhost:5000/quotes/uuid"
    }
  ]
}
```

**Notes:**
- Default API keys see only their own quotes
- Master API keys see all quotes
- `redirectUrl` links to the quote in the web application

---

## Admin Endpoints

### Security Audit
**GET** `/admin/security-audit`

Returns system security audit information (admin only).

**Response (200):**
```json
{
  "totalUsers": 150,
  "adminUsers": 3,
  "activeSubscriptions": 45,
  "apiKeysCount": 67,
  "quotesCount": 1203,
  "recentLogins": [ /* recent login data */ ]
}
```

---

### Get All Quotes (Admin)
**GET** `/admin/quotes`

Returns all quotes across all users (admin only).

**Response (200):**
```json
{
  "quotes": [ /* all quotes */ ]
}
```

---

### Get All Users (Admin)
**GET** `/admin/users`

Returns all users in the system (admin only).

**Response (200):**
```json
{
  "users": [
    {
      "id": "uuid",
      "username": "johndoe",
      "email": "john@example.com",
      "role": "user",
      "subscriptionTier": "premium",
      "createdAt": "2025-10-21T12:00:00Z"
    }
  ]
}
```

---

### Update User (Admin)
**PUT** `/admin/users/:id`

Updates any user's information (admin only).

**Request Body:**
```json
{
  "role": "admin",
  "subscriptionTier": "vip"
}
```

**Response (200):**
```json
{
  "user": { /* updated user */ }
}
```

---

### Update Quote Status (Admin)
**PUT** `/admin/quotes/:id/status`

Updates a quote's status (admin only).

**Request Body:**
```json
{
  "status": "approved"
}
```

**Response (200):**
```json
{
  "quote": { /* updated quote */ }
}
```

---

### Get Pricing Rules (Admin)
**GET** `/admin/pricing-rules`

Returns all pricing rules (admin only).

**Response (200):**
```json
{
  "pricingRules": [
    {
      "id": "uuid",
      "name": "Drywall Installation",
      "category": "Construction",
      "basePrice": "12.00",
      "markup": "25.00",
      "isActive": true
    }
  ]
}
```

---

### Create Pricing Rule (Admin)
**POST** `/admin/pricing-rules`

Creates a new pricing rule (admin only).

**Request Body:**
```json
{
  "name": "Electrical Wiring",
  "category": "Electrical",
  "basePrice": "45.00",
  "markup": "30.00"
}
```

**Response (201):**
```json
{
  "pricingRule": { /* created rule */ }
}
```

---

### Update Pricing Rule (Admin)
**PUT** `/admin/pricing-rules/:id`

Updates a pricing rule (admin only).

**Request Body:**
```json
{
  "basePrice": "50.00",
  "isActive": false
}
```

**Response (200):**
```json
{
  "pricingRule": { /* updated rule */ }
}
```

---

## PanelX Integration (Centralized Authentication)

PanelX provides centralized authentication across Incodee apps.

### JWT Bearer Token Authentication

External applications can use PanelX JWT tokens to authenticate with all QuoteForce APIs.

**How to Use:**

1. Login to PanelX to get a JWT token
2. Include the token in the `Authorization` header: `Bearer <token>`
3. QuoteForce verifies the token with PanelX and checks subscription access

**Example:**
```bash
# Get JWT token from PanelX
TOKEN=$(curl -X POST https://incodee-panelx.replit.app/api/auth/login \
  -H "X-API-Key: $PANELX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"username": "user@example.com", "password": "password"}' \
  | jq -r '.token')

# Use JWT token to access QuoteForce APIs
curl https://quoteforce.example.com/api/quotes \
  -H "Authorization: Bearer $TOKEN"

# Create a quote with JWT auth
curl -X POST https://quoteforce.example.com/api/quotes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"clientId": "uuid", "title": "Project", "lineItems": [...]}'
```

**Supported Endpoints:**
All authenticated endpoints (`/api/quotes`, `/api/proposals`, `/api/clients`, `/api/company`, `/api/line-items`, etc.) accept JWT Bearer token authentication.

**JWT-Specific Error Responses:**

| Status | Error | Description |
|--------|-------|-------------|
| 401 | `Invalid or expired JWT token` | Token verification failed with PanelX |
| 403 | `No active QuoteForce subscription` | User doesn't have QuoteForce access in PanelX |
| 409 | `Account linking required` | Email matches existing account - must link via web |
| 503 | `Authentication service unavailable` | PanelX is unreachable |

**Security Notes:**
- JWT authentication is stateless (doesn't create persistent sessions)
- Users must have an active QuoteForce subscription in PanelX
- New users are auto-provisioned on first JWT access
- Existing accounts with matching email must be linked manually via web login

**Implementation Details:**

The JWT verification happens via the `verifyPanelXJwt` middleware in `server/routes.ts`:

```typescript
// Applied to all /api routes
app.use('/api', verifyPanelXJwt);

// Middleware flow:
// 1. Extract Bearer token from Authorization header
// 2. Verify token with PanelX /api/auth/verify
// 3. Check subscription status via /api/auth/validate-access
// 4. Find or create local user by panelxUserId
// 5. Set req.jwtUser (stateless - no session mutation)
// 6. requireAuth sets req.userId from req.jwtUser.id
```

All route handlers use `req.userId` as the unified user identifier, which works for:
- JWT authentication (from `req.jwtUser.id`)
- Session authentication (from `req.session.userId`)
- API key authentication (from `req.apiUserId`)

See `docs/PANELX_INTEGRATION.md` for full implementation code.

---

### Admin PanelX Settings

All PanelX admin endpoints require the `X-API-Key` header.

### PanelX Settings (Admin)
**GET** `/admin/panelx-settings`

Returns system-wide PanelX configuration (admin only).

**Response (200):**
```json
{
  "settings": {
    "baseUrl": "https://incodee-panelx.replit.app",
    "keyName": "Quote Force System Key",
    "hasApiKey": true
  }
}
```

---

### Save PanelX Settings (Admin)
**PUT** `/admin/panelx-settings`

Saves system-wide PanelX configuration (admin only).

**Request Body:**
```json
{
  "baseUrl": "https://incodee-panelx.replit.app",
  "keyName": "Quote Force System Key",
  "apiKey": "pk_xxxxxxxxxxxx"
}
```

**Response (200):**
```json
{
  "message": "PanelX settings saved successfully"
}
```

---

### Get User PanelX Settings
**GET** `/panelx-settings`

Returns per-user PanelX API key configuration.

**Response (200):**
```json
{
  "settings": {
    "keyName": "My PanelX Key",
    "hasApiKey": true
  }
}
```

---

### Check PanelX Status
**GET** `/panelx-status`

Checks if the current user has an active PanelX subscription for Quote Force.

**Response (200):**
```json
{
  "hasAccess": true,
  "subscription": {
    "status": "active",
    "plan": "premium",
    "expiresAt": "2026-01-01T00:00:00.000Z"
  }
}
```

---

## SSO Callback (Cross-App Authentication)

### SSO Callback Endpoint
**GET** `/portal/sso/callback`

Receives SSO redirects from other Incodee apps (ProspectIQ, Traffic CRM).

**Query Parameters:**
- `token` - Single-use SSO token from PanelX

**Flow:**
1. User in another app clicks "Open in Quote Force"
2. That app requests SSO token from PanelX
3. User redirected to `/portal/sso/callback?token=xxx`
4. Quote Force verifies token with PanelX
5. Auto-provisions user if needed
6. Creates session, redirects to target page

**Success:** Redirects to requested page (logged in)

**Error:** Redirects to `/login?error=sso_verification_failed`

---

## Traffic CRM Integration

Traffic CRM integration uses JWT tokens from PanelX for authentication. These are internal functions called by Quote Force, not direct API endpoints.

### Authentication
All Traffic API calls use JWT tokens in the Authorization header:
```
Authorization: Bearer <jwt-token>
```

**Base URL:** `https://traffic-ai.replit.app/api/v1/external`

---

### Project Endpoints

#### Create Project
**Function:** `createProjectWithJwt(jwtToken, title, companyName)`

Creates a new project in Traffic CRM.

**Traffic Endpoint:** `POST /projects`

**Returns:**
```json
{
  "success": true,
  "projectId": 123,
  "projectTitle": "Client Projects 2025"
}
```

---

#### Get Projects
**Function:** `getProjectsWithJwt(jwtToken)`

Lists all projects for the authenticated user.

**Traffic Endpoint:** `GET /projects`

---

#### Get Project by ID
**Function:** `getProjectWithJwt(jwtToken, projectId)`

Gets a single project with members and tasks.

**Traffic Endpoint:** `GET /projects/:id`

---

### Lead Endpoints

#### Create Lead
**Function:** `createLeadWithJwt(jwtToken, projectId, leadData)`

Creates a new lead. Handles duplicates via 409 response.

**Traffic Endpoint:** `POST /projects/:id/leads`

**Lead Data:**
```json
{
  "name": "John Smith",
  "email": "john@example.com",
  "phone": "+1-555-0123",
  "company": "Smith Industries",
  "status": "new",
  "priority": "medium",
  "estimatedValue": 50000,
  "source": "quoteforce",
  "notes": "From Quote Force"
}
```

**Lead Statuses:** `new`, `contacted`, `qualified`, `proposal`, `negotiation`, `won`, `lost`

---

#### Get Lead
**Function:** `getLeadWithJwt(jwtToken, leadId)`

Gets a single lead by ID.

**Traffic Endpoint:** `GET /leads/:id`

---

#### Update Lead
**Function:** `updateLeadWithJwt(jwtToken, leadId, updates)`

Updates lead status, notes, value, etc.

**Traffic Endpoint:** `PATCH /leads/:id`

**Update Fields:**
```json
{
  "status": "won",
  "notes": "Quote accepted",
  "estimatedValue": "75000"
}
```

---

#### Delete Lead
**Function:** `deleteLeadWithJwt(jwtToken, leadId)`

Deletes a lead.

**Traffic Endpoint:** `DELETE /leads/:id`

---

### Task Endpoints

#### Create Task
**Function:** `createTaskWithJwt(jwtToken, projectId, taskData)`

Creates a new task linked to a project.

**Traffic Endpoint:** `POST /tasks`

**Task Data:**
```json
{
  "title": "Client Name - Quote Sent",
  "description": "Quote details here",
  "dueOn": "2025-01-15",
  "priority": "high",
  "status": "quote_sent",
  "cost": "15000"
}
```

---

#### Update Task Status
**Function:** `updateTaskStatusWithJwt(jwtToken, taskId, status, notes)`

Updates task status (e.g., when quote is viewed or accepted).

**Traffic Endpoint:** `PATCH /tasks/:id/status`

**Task Statuses:** `pending`, `to_do`, `in_progress`, `quote_sent`, `quote_viewed`, `won`, `lost`, `paid`, `completed`, `cancelled`, `on_hold`, `expired`

---

#### Update Task (Full)
**Function:** `updateTaskWithJwt(jwtToken, taskId, updates)`

Full task update including title, description, costs, assignee.

**Traffic Endpoint:** `PUT /tasks/:id`

**Update Fields:**
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "status": "in_progress",
  "priority": "high",
  "cost": "20000",
  "laborCost": "10000",
  "materialsCost": "8000",
  "equipmentCost": "2000"
}
```

---

#### Assign Task
**Function:** `assignTaskWithJwt(jwtToken, taskId, assignee)`

Reassigns a task to a different user.

**Traffic Endpoint:** `PATCH /tasks/:id/assign`

**Assignee Options:**
```json
{
  "userId": 456
}
```
or
```json
{
  "portalUserId": "panelx-user-uuid"
}
```

---

#### Create Subtask
**Function:** `createSubtaskWithJwt(jwtToken, parentTaskId, subtaskData)`

Creates a subtask under an existing task.

**Traffic Endpoint:** `POST /tasks/:id/subtasks`

**Subtask Data:**
```json
{
  "title": "Client viewed quote",
  "description": "Viewed at 2:30 PM",
  "status": "completed"
}
```

---

#### Bulk Create Tasks
**Function:** `bulkCreateTasksWithJwt(jwtToken, projectId, tasks, skipDuplicates)`

Creates multiple tasks at once with hierarchy support.

**Traffic Endpoint:** `POST /tasks/bulk`

**Request:**
```json
{
  "projectId": 123,
  "skipDuplicates": true,
  "tasks": [
    {
      "title": "Phase 1",
      "children": [
        { "title": "Subtask 1" },
        { "title": "Subtask 2" }
      ]
    }
  ]
}
```

---

### Member Endpoints

#### Add Member
**Function:** `addMemberWithJwt(jwtToken, projectId, member)`

Adds a user to a project.

**Traffic Endpoint:** `POST /projects/:id/members`

**Member Roles:** `owner`, `manager`, `member`, `viewer`

---

#### Invite Member by Email
**Function:** `inviteMemberWithJwt(jwtToken, projectId, email, role)`

Invites a user by email (best for PanelX users who haven't logged into Traffic).

**Traffic Endpoint:** `POST /projects/:id/members/invite`

---

### Combined Functions

#### Create Lead and Task (Quote Sent)
**Function:** `createTrafficLeadAndTaskWithJwt(jwtToken, projectId, client, quoteOrProposal, type)`

High-level function that creates/finds a lead and creates a task when sending quotes or proposals.

**Parameters:**
- `client` - Client information (name, email, company, trafficLeadId)
- `quoteOrProposal` - Quote details (id, number, title, total)
- `type` - 'quote' or 'proposal'

**Returns:**
```json
{
  "projectId": 123,
  "leadId": 456,
  "taskId": 789,
  "leadWasExisting": false
}
```

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "message": "Validation error message"
}
```

### 401 Unauthorized
```json
{
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "message": "Resource not found"
}
```

### 429 Too Many Requests
```json
{
  "message": "Quote limit exceeded for your tier"
}
```

### 500 Internal Server Error
```json
{
  "message": "An error occurred while processing your request"
}
```

---

## Rate Limits and Subscription Tiers

### Free Tier
- 10 quotes per month
- 1 user account
- Basic features

### Premium Tier ($29/month)
- Unlimited quotes
- Up to 5 users
- API access
- Priority support

### VIP Tier ($99/month)
- Everything in Premium
- Unlimited users
- Advanced analytics
- White-label solution
- Dedicated support

---

## Master API Key

The master API key provides cross-user access for ProspectIQ and Traffic CRM systems:

**Master Key:** `qf_46a6cffd0bd290eb2a65b326449707433147a729230cb22278a0e3e8f6f2e89b`

**Capabilities:**
- Access quotes from all users
- Create quotes for any registered user
- Programmatic user registration for paid customers

**Usage:**
```bash
curl -X GET http://localhost:5000/api/external/quotes \
  -H "X-API-Key: qf_46a6cffd0bd290eb2a65b326449707433147a729230cb22278a0e3e8f6f2e89b"
```

---

## Example: Complete Quote Creation Flow

### 1. Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "contractor1",
    "email": "contractor@example.com",
    "password": "SecurePass123!"
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "contractor@example.com",
    "password": "SecurePass123!"
  }'
```

### 3. Create Client
```bash
curl -X POST http://localhost:5000/api/clients \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "John Smith",
    "email": "jsmith@example.com",
    "company": "Smith Industries"
  }'
```

### 4. Create Quote
```bash
curl -X POST http://localhost:5000/api/quotes \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "clientId": "<client-uuid>",
    "title": "Office Renovation",
    "taxRate": "10.00",
    "lineItems": [
      {
        "description": "Drywall",
        "quantity": "100",
        "unitPrice": "15",
        "unit": "sq ft"
      }
    ]
  }'
```

### 5. Download PDF
```bash
curl -X GET http://localhost:5000/api/quotes/<quote-id>/pdf \
  -b cookies.txt \
  -o quote.pdf
```

---

## Support

For questions or issues, please contact support or refer to the application documentation.
