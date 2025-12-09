# ProspectIQ External API

ProspectIQ is a CRM/lead management system that integrates with Quote Force. This API allows ProspectIQ to create quotes and retrieve quote data.

---

## Overview

**Purpose:** Allow external systems (primarily ProspectIQ) to create and manage quotes programmatically.

**Authentication:** API Key-based authentication via `X-API-Key` header.

**Key Types:**
- **Regular API Key** - Access only quotes owned by the key's user
- **Master API Key** - Access all quotes across all users (admin use)

---

## Base URL

```
Your Quote Force instance URL
Example: https://your-app.replit.app
```

---

## Authentication

All API calls require an `X-API-Key` header:

```typescript
headers: {
  'X-API-Key': 'your-api-key-here',
  'Content-Type': 'application/json'
}
```

### API Key Types

| Type | Description | Access Level |
|------|-------------|--------------|
| `default` | Regular user key | Own quotes only |
| `master` | Master/admin key | All quotes |

---

## Endpoints

### Create Quote

**Endpoint:** `POST /api/external/quotes`

**Description:** Creates a new quote with client and line items. If the client email already exists, reuses the existing client record.

**Request Body:**
```json
{
  "client": {
    "name": "John Doe (required)",
    "email": "john@example.com (optional)",
    "phone": "+1-555-0123 (optional)",
    "address": "123 Main St (optional)",
    "city": "New York (optional)",
    "state": "NY (optional)",
    "postalCode": "10001 (optional)",
    "country": "USA (optional)"
  },
  "quote": {
    "title": "Website Development (required)",
    "notes": "Project notes (optional)",
    "terms": "Net 30 (optional)",
    "validUntil": "2025-02-01 (optional)",
    "taxRate": "8.5 (optional)",
    "discountPercent": "10 (optional)",
    "shippingCost": "25.00 (optional)"
  },
  "lineItems": [
    {
      "description": "Web Design (required)",
      "details": "Custom responsive design (optional)",
      "quantity": "1 (required)",
      "unitPrice": "5000.00 (required)",
      "unit": "project (optional)"
    },
    {
      "description": "Development",
      "quantity": "40",
      "unitPrice": "150.00",
      "unit": "hours"
    }
  ]
}
```

**Response (201):**
```json
{
  "success": true,
  "quote": {
    "id": "quote-uuid",
    "number": "Q-001",
    "title": "Website Development",
    "status": "draft",
    "subtotal": "11000.00",
    "taxAmount": "935.00",
    "discountAmount": "1100.00",
    "total": "9860.00",
    "client": {
      "id": "client-uuid",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "lineItems": [
      {
        "description": "Web Design",
        "quantity": "1",
        "unitPrice": "5000.00",
        "total": "5000.00"
      }
    ],
    "createdAt": "2025-01-01T00:00:00.000Z"
  },
  "message": "Quote created successfully"
}
```

**Error (400):**
```json
{
  "success": false,
  "message": "Validation error message"
}
```

**Error (401):**
```json
{
  "message": "API key required"
}
```

**Status:** ✅ Implemented

---

### Get Quote by ID

**Endpoint:** `GET /api/external/quotes/:id`

**Description:** Retrieves a specific quote by its UUID.

**URL Parameters:**
- `id` - Quote UUID

**Response (200):**
```json
{
  "quote": {
    "id": "quote-uuid",
    "number": "Q-001",
    "title": "Website Development",
    "status": "draft",
    "subtotal": "11000.00",
    "taxAmount": "935.00",
    "discountAmount": "1100.00",
    "total": "9860.00",
    "client": {
      "id": "client-uuid",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "lineItems": [...],
    "createdAt": "2025-01-01T00:00:00.000Z",
    "validUntil": "2025-02-01T00:00:00.000Z"
  }
}
```

**Error (404):**
```json
{
  "message": "Quote not found"
}
```

**Access Control:**
- Regular API key: Can only access quotes owned by the key's user
- Master API key: Can access any quote

**Status:** ✅ Implemented

---

### List Quotes

**Endpoint:** `GET /api/external/quotes`

**Description:** Lists all quotes with optional filtering. Returns redirect URLs for linking back to Quote Force.

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `billTo` | string | Filter by client name (case-insensitive partial match) |
| `quoteNumber` | string | Filter by quote number (exact match) |
| `quoteId` | string | Filter by quote ID (exact match) |
| `status` | string | Filter by status: `draft`, `pending`, `approved` |

**Example Requests:**
```
GET /api/external/quotes
GET /api/external/quotes?billTo=John
GET /api/external/quotes?status=pending
GET /api/external/quotes?quoteNumber=Q-001
GET /api/external/quotes?billTo=Acme&status=draft
```

**Response (200):**
```json
{
  "quotes": [
    {
      "id": "quote-uuid",
      "number": "Q-001",
      "title": "Website Development",
      "billTo": "John Doe",
      "company": "Acme Corp",
      "email": "john@example.com",
      "status": "draft",
      "subtotal": "11000.00",
      "total": "9860.00",
      "createdAt": "2025-01-01T00:00:00.000Z",
      "validUntil": "2025-02-01T00:00:00.000Z",
      "redirectUrl": "https://your-app.replit.app/quotes/quote-uuid/edit"
    }
  ],
  "total": 1
}
```

**Access Control:**
- Regular API key: Returns only quotes owned by the key's user
- Master API key: Returns all quotes across all users

**Status:** ✅ Implemented

---

## Implementation Status

| Endpoint | Method | Description | Status |
|----------|--------|-------------|--------|
| `/api/external/quotes` | POST | Create quote | ✅ Working |
| `/api/external/quotes/:id` | GET | Get quote by ID | ✅ Working |
| `/api/external/quotes` | GET | List/filter quotes | ✅ Working |

---

## Client Matching

When creating a quote:
1. If `client.email` is provided, system searches for existing client with that email
2. If found, the existing client record is reused
3. If not found, a new client is created
4. Quote is linked to the client

This prevents duplicate client records when creating multiple quotes for the same person.

---

## Quote Numbering

Quote numbers are automatically generated:
- Format: `Q-001`, `Q-002`, etc.
- Numbers are unique per user + client combination
- Auto-increments for each new quote

---

## Redirect URLs

The `redirectUrl` field in list responses provides a direct link to edit the quote in Quote Force UI:

```
https://your-app.replit.app/quotes/{quote-id}/edit
```

ProspectIQ can use this to link users directly to Quote Force for viewing/editing quotes.

---

## API Key Management

API keys are managed through Quote Force settings:

1. User goes to Settings → API Keys
2. Creates a new API key with a name
3. Key is displayed once (store securely!)
4. Key can be deactivated if compromised

Admin users can create Master keys that have access to all quotes.

---

## Error Handling

| Status Code | Meaning |
|-------------|---------|
| 200 | Success |
| 201 | Created successfully |
| 400 | Invalid request data |
| 401 | Missing or invalid API key |
| 404 | Quote not found |
| 500 | Server error |

---

## Example: Create Quote from ProspectIQ

```javascript
const response = await fetch('https://quoteforce.replit.app/api/external/quotes', {
  method: 'POST',
  headers: {
    'X-API-Key': 'your-api-key-here',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    client: {
      name: 'Jane Smith',
      email: 'jane@techcorp.com',
      phone: '+1-555-9876',
      company: 'TechCorp Inc'
    },
    quote: {
      title: 'Consulting Services',
      notes: 'Monthly retainer for technical consulting',
      validUntil: '2025-03-01',
      taxRate: '0'
    },
    lineItems: [
      {
        description: 'Technical Consulting',
        quantity: '20',
        unitPrice: '200.00',
        unit: 'hours'
      }
    ]
  })
});

const data = await response.json();
console.log('Created quote:', data.quote.number);
console.log('Edit URL:', `https://quoteforce.replit.app/quotes/${data.quote.id}/edit`);
```

---

## Example: Search Quotes by Client

```javascript
const response = await fetch(
  'https://quoteforce.replit.app/api/external/quotes?billTo=TechCorp&status=pending',
  {
    headers: {
      'X-API-Key': 'your-api-key-here'
    }
  }
);

const data = await response.json();
console.log(`Found ${data.total} quotes`);
data.quotes.forEach(q => {
  console.log(`- ${q.number}: ${q.title} ($${q.total})`);
});
```

---

## File Location

External API routes are in: `server/routes.ts` (search for `/api/external/`)
