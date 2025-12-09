# Traffic CRM API Integration

This document covers the Traffic CRM API integration for Quote Force. All API calls use JWT authentication via PanelX.

---

## Authentication

All Traffic API calls require a JWT token obtained from PanelX during user login.

```typescript
// JWT token is stored in session during login
const jwtToken = req.session.trafficToken;

// Used in Authorization header
headers: {
  'Authorization': `Bearer ${jwtToken}`,
  'Content-Type': 'application/json'
}
```

---

## Base URL

```
Production: https://traffic-ai.replit.app
Endpoint Prefix: /api/v1/external/
```

---

## Project Endpoints

### Create Project

**Endpoint:** `POST /api/v1/external/projects`

**Description:** Creates a new project. The creator is automatically assigned as project owner.

**Request Body:**
```json
{
  "title": "Project Title (required)",
  "description": "Project description (optional)",
  "startOn": "2025-01-01T00:00:00Z (optional)",
  "dueOn": "2025-12-31T00:00:00Z (optional)",
  "status": "active (optional)",
  "enableBudgeting": false,
  "enableBidding": false,
  "enableTaskStatuses": true,
  "enableTaskPriorities": true
}
```

**Status Values:** `identification`, `preparation`, `implementation`, `completion`, `maintenance`, `decommissioning`, `decommissioned`, `cancelled`

**Response (201):**
```json
{
  "id": 1,
  "title": "New Construction Project",
  "description": "Building renovation project",
  "userId": 123,
  "createdAt": "2025-01-01T00:00:00.000Z"
}
```

**Our Function:** `createProjectWithJwt(jwtToken, title, companyName)`

**Status:** ✅ Implemented

---

### Get Projects

**Endpoint:** `GET /api/v1/external/projects`

**Description:** Lists all projects the user has access to.

**Response (200):**
```json
[
  {
    "id": 1,
    "title": "Project Name",
    "description": "Description",
    "status": "active"
  }
]
```

**Our Function:** `getProjectsWithJwt(jwtToken)`

**Status:** ✅ Implemented

---

## Lead Endpoints

### Get Project Leads

**Endpoint:** `GET /api/v1/external/projects/:projectId/leads`

**Description:** Retrieves all leads for a specific project.

**Query Parameters:**
- `email` (optional) - Filter by email address

**Response (200):**
```json
[
  {
    "id": 1,
    "projectId": 51,
    "name": "John Doe",
    "company": "Acme Corp",
    "email": "john@acme.com",
    "phone": "+1-555-0123",
    "status": "qualified",
    "priority": "high",
    "estimatedValue": "50000.00",
    "source": "referral",
    "notes": "Interested in Q1 2026 project",
    "createdAt": "2025-11-18T04:00:00.000Z"
  }
]
```

**Our Function:** Not implemented

**Status:** ❌ Missing

---

### Create Lead

**Endpoint:** `POST /api/v1/external/projects/:projectId/leads`

**Description:** Creates a new lead for a project. Returns 409 Conflict if duplicate email exists.

**Request Body:**
```json
{
  "name": "string (required)",
  "company": "string (optional)",
  "email": "string (optional)",
  "phone": "string (optional)",
  "status": "new (default)",
  "priority": "medium (default)",
  "estimatedValue": 50000,
  "source": "quoteforce",
  "notes": "string (optional)",
  "metadata": [
    { "key": "industry", "value": "Technology" }
  ]
}
```

**Status Values:** `new`, `contacted`, `qualified`, `proposal`, `negotiation`, `won`, `lost`

**Priority Values:** `low`, `medium`, `high`, `urgent`

**Source Values:** `website`, `referral`, `cold_call`, `email`, `event`, `social_media`, `other`

**Response (201):**
```json
{
  "id": 2,
  "projectId": 51,
  "name": "Jane Smith",
  "company": "Tech Solutions Inc",
  "email": "jane@techsolutions.com",
  "status": "new",
  "createdAt": "2025-11-18T04:15:00.000Z"
}
```

**Duplicate Response (409):**
```json
{
  "error": {
    "code": "DUPLICATE",
    "details": {
      "existingId": 5
    }
  }
}
```

**Our Function:** `createLeadWithJwt(jwtToken, projectId, leadData)`

**Status:** ✅ Implemented (with duplicate detection)

---

### Get Lead by ID

**Endpoint:** `GET /api/v1/external/leads/:id`

**Description:** Retrieves a specific lead by ID.

**Response (200):**
```json
{
  "id": 1,
  "projectId": 51,
  "name": "John Doe",
  "company": "Acme Corp",
  "email": "john@acme.com",
  "status": "qualified",
  "priority": "high",
  "estimatedValue": "50000.00"
}
```

**Our Function:** Not implemented

**Status:** ❌ Missing

---

### Update Lead

**Endpoint:** `PUT /api/v1/external/leads/:id`

**Description:** Updates an existing lead. Use this to change status when quote is accepted/rejected.

**Request Body (all optional):**
```json
{
  "name": "string",
  "company": "string",
  "email": "string",
  "phone": "string",
  "status": "won",
  "priority": "high",
  "estimatedValue": 55000,
  "notes": "Updated notes"
}
```

**Response (200):**
```json
{
  "id": 1,
  "status": "won",
  "updatedAt": "2025-11-18T05:30:00.000Z"
}
```

**Our Function:** `updateTrafficLeadStatus(leadId, status, notes)` - STUB ONLY

**Status:** ⚠️ Stub (needs implementation)

---

### Delete Lead

**Endpoint:** `DELETE /api/v1/external/leads/:id`

**Description:** Deletes a lead.

**Response (200):**
```json
{
  "message": "Lead deleted successfully"
}
```

**Our Function:** Not implemented

**Status:** ❌ Missing

---

## Task Endpoints

### Create Task

**Endpoint:** `POST /api/v1/external/tasks`

**Description:** Creates a new task linked to a project.

**Request Body:**
```json
{
  "projectId": 51,
  "title": "Task Title (required)",
  "description": "Task description (optional)",
  "dueOn": "2025-01-15",
  "priority": "medium",
  "status": "quote sent",
  "portalAssigneeId": "user-uuid (optional)",
  "cost": "5000.00 (optional)"
}
```

**Response (201):**
```json
{
  "id": 1,
  "projectId": 51,
  "title": "Client Name - Quote Sent",
  "status": "quote sent",
  "createdAt": "2025-01-01T00:00:00.000Z"
}
```

**Our Function:** `createTaskWithJwt(jwtToken, projectId, taskData)`

**Status:** ✅ Implemented

---

### Update Task Status

**Endpoint:** `PUT /api/v1/external/tasks/:id`

**Description:** Updates a task's status or other fields.

**Request Body:**
```json
{
  "status": "completed",
  "notes": "Quote was accepted"
}
```

**Our Function:** `updateTrafficTaskStatus(taskId, status, notes)` - STUB ONLY

**Status:** ⚠️ Stub (needs implementation)

---

### Create Subtask

**Endpoint:** `POST /api/v1/external/tasks/:taskId/subtasks`

**Description:** Creates a subtask under an existing task.

**Request Body:**
```json
{
  "title": "Subtask Title (required)",
  "description": "Subtask description (optional)",
  "dueOn": "2025-01-10",
  "priority": "medium"
}
```

**Our Function:** Not implemented

**Status:** ❌ Missing

---

## Member Endpoints

### Add Project Member

**Endpoint:** `POST /api/v1/external/projects/:projectId/members`

**Description:** Adds a user to a project as a member.

**Request Body:**
```json
{
  "userId": 123,
  "role": "member"
}
```

**Note:** The v1/external API does NOT support `hexagonPosition` parameter. Members won't appear in the hexagon grid until this is added on the Traffic API side.

**Our Function:** Not implemented (removed due to hexagon limitation)

**Status:** ❌ Missing (API limitation)

---

## Implementation Status Summary

| Category | Endpoint | Function | Status |
|----------|----------|----------|--------|
| **Projects** | Create Project | `createProjectWithJwt` | ✅ Working |
| **Projects** | Get Projects | `getProjectsWithJwt` | ✅ Working |
| **Leads** | Get Project Leads | - | ❌ Missing |
| **Leads** | Create Lead | `createLeadWithJwt` | ✅ Working |
| **Leads** | Get Lead by ID | - | ❌ Missing |
| **Leads** | Update Lead | `updateTrafficLeadStatus` | ⚠️ Stub |
| **Leads** | Delete Lead | - | ❌ Missing |
| **Tasks** | Create Task | `createTaskWithJwt` | ✅ Working |
| **Tasks** | Update Task | `updateTrafficTaskStatus` | ⚠️ Stub |
| **Tasks** | Create Subtask | - | ❌ Missing |
| **Members** | Add Member | - | ❌ Missing (API limitation) |

---

## Combined Functions

### createTrafficLeadAndTaskWithJwt

**Description:** High-level function that creates/finds a lead and creates a task in one call. Used when sending quotes/proposals.

**Parameters:**
- `jwtToken` - PanelX JWT token
- `projectId` - Traffic project ID
- `client` - Client information (name, email, phone, company, trafficLeadId)
- `quoteOrProposal` - Quote/proposal details (id, number, title, total)
- `type` - 'quote' or 'proposal'

**Flow:**
1. Check if client already has a `trafficLeadId` → reuse it
2. Otherwise create new lead (handles duplicates via 409)
3. Create task linked to the project
4. Return all IDs for storage

**Status:** ✅ Implemented

---

## Auto-Project Creation Flow

When a user sends their first quote/proposal:

1. System checks if user has `trafficProjectId` in their record
2. If not, creates a new project via `createProjectWithJwt`
3. Stores the project ID on the user record for future use
4. Creates lead and task in that project

This ensures each user has their own dedicated Traffic project.

---

## Known Limitations

1. **Hexagon Position:** v1/external member endpoint doesn't support `hexagonPosition` - project creators won't appear in hexagon grid

2. **Status Updates:** Task and lead status updates are currently stubs - require proper implementation

3. **No Delete/Update Functions:** Lead/task deletion and full updates not implemented yet

---

## Environment Variables

```bash
TRAFFIC_BASE_URL=https://traffic-ai.replit.app  # Traffic CRM base URL
PANELX_BASE_URL=https://incodee-panelx.replit.app  # PanelX for JWT tokens
PANELX_API_KEY=xxx  # System API key for PanelX
```

---

## File Location

All Traffic integration code is in: `server/traffic-integration.ts`
