# Traffic CRM v1/external API - Missing Features

This document outlines the features that Quote Force needs from the Traffic CRM v1/external API but are currently missing or incomplete. These need to be implemented on the Traffic side.

---

## Priority: HIGH

### 1. Update Lead Status

**Needed Endpoint:** `PUT /api/v1/external/leads/:id`

**Why Needed:** When a quote is accepted/rejected by a client, we need to update the lead status in Traffic automatically.

**Use Case:**
- Client accepts quote → Update lead status to `won`
- Client rejects quote → Update lead status to `lost`
- Quote expires → Update lead status to `expired` or similar

**Request Body:**
```json
{
  "status": "won",
  "notes": "Quote #Q-001 accepted on 2025-01-15",
  "estimatedValue": 15000.00
}
```

**Expected Response:**
```json
{
  "id": 123,
  "status": "won",
  "updatedAt": "2025-01-15T10:00:00.000Z"
}
```

**Current Workaround:** Stub function that logs a warning. Users must manually update status in Traffic.

---

### 2. Update Task Status

**Needed Endpoint:** `PUT /api/v1/external/tasks/:id`

**Why Needed:** When quote status changes, we need to update the associated task in Traffic.

**Use Case:**
- Quote sent → Task status: `quote sent`
- Quote viewed → Task status: `quote viewed`
- Quote accepted → Task status: `completed` or `won`
- Quote rejected → Task status: `lost`
- Payment received → Task status: `paid`

**Request Body:**
```json
{
  "status": "completed",
  "notes": "Quote accepted and payment received",
  "completedAt": "2025-01-15T10:00:00.000Z"
}
```

**Expected Response:**
```json
{
  "id": 456,
  "status": "completed",
  "updatedAt": "2025-01-15T10:00:00.000Z"
}
```

**Current Workaround:** Stub function that logs a warning. Users must manually update status in Traffic.

---

## Priority: MEDIUM

### 3. Create Subtask

**Needed Endpoint:** `POST /api/v1/external/tasks/:taskId/subtasks`

**Why Needed:** Track detailed steps in the quote lifecycle as subtasks.

**Use Case:**
- Main task: "Acme Corp - Quote Sent"
  - Subtask: "Quote viewed by client"
  - Subtask: "Follow-up call scheduled"
  - Subtask: "Proposal requested"
  - Subtask: "Payment received"

**Request Body:**
```json
{
  "title": "Quote viewed by client",
  "description": "Client opened quote link at 2:30 PM",
  "dueOn": "2025-01-20",
  "priority": "medium"
}
```

**Expected Response:**
```json
{
  "id": 789,
  "taskId": 456,
  "title": "Quote viewed by client",
  "status": "pending",
  "createdAt": "2025-01-15T10:00:00.000Z"
}
```

**Current Workaround:** Not implemented. All tracking is at task level only.

---

### 4. Get Leads for Project (with filtering)

**Needed Endpoint:** `GET /api/v1/external/projects/:projectId/leads`

**Why Needed:** Search for existing leads before creating duplicates, sync lead data.

**Query Parameters:**
- `email` - Filter by email address
- `name` - Filter by name (partial match)
- `status` - Filter by status

**Example:**
```
GET /api/v1/external/projects/51/leads?email=john@example.com
```

**Expected Response:**
```json
{
  "data": [
    {
      "id": 123,
      "name": "John Doe",
      "email": "john@example.com",
      "status": "contacted"
    }
  ]
}
```

**Current Status:** May exist, but not confirmed. Currently using duplicate detection via 409 response.

---

### 5. Get Lead by ID

**Needed Endpoint:** `GET /api/v1/external/leads/:id`

**Why Needed:** Fetch current lead data to sync status, check if updates were applied.

**Expected Response:**
```json
{
  "id": 123,
  "projectId": 51,
  "name": "John Doe",
  "email": "john@example.com",
  "status": "qualified",
  "priority": "high",
  "estimatedValue": "50000.00",
  "notes": "Interested in Q1 project"
}
```

**Current Workaround:** Not implemented.

---

## Priority: LOW

### 6. Delete Lead

**Needed Endpoint:** `DELETE /api/v1/external/leads/:id`

**Why Needed:** Clean up test data, remove duplicate leads created by error.

**Expected Response:**
```json
{
  "message": "Lead deleted successfully"
}
```

**Current Workaround:** Not implemented. Manual deletion in Traffic UI required.

---

### 7. Add Member with Hexagon Position

**Needed Enhancement:** `POST /api/v1/external/projects/:projectId/members`

**Why Needed:** When creating a project, the owner should appear in the hexagon grid (hive view).

**Current Issue:** The v1/external API creates projects and can add members, but:
- `hexagonPosition` parameter is not supported
- Project creator/owner does not appear in hexagon view
- Members added via API are invisible in the hive

**Requested Enhancement:**
```json
{
  "userId": 123,
  "role": "owner",
  "hexagonPosition": { "x": 0, "y": -5 }
}
```

OR

**Alternative:** Auto-create visible membership when project is created, placing the creator at center/top of hexagon.

**Current Workaround:** Project works but creator doesn't appear in hive visualization.

---

## Summary Table

| Feature | Endpoint | Priority | Status |
|---------|----------|----------|--------|
| Update Lead Status | `PUT /leads/:id` | HIGH | Missing |
| Update Task Status | `PUT /tasks/:id` | HIGH | Missing |
| Create Subtask | `POST /tasks/:id/subtasks` | MEDIUM | Missing |
| Get Project Leads | `GET /projects/:id/leads` | MEDIUM | Unconfirmed |
| Get Lead by ID | `GET /leads/:id` | MEDIUM | Missing |
| Delete Lead | `DELETE /leads/:id` | LOW | Missing |
| Hexagon Position | `POST /projects/:id/members` | LOW | API Limitation |

---

## Authentication Note

All v1/external endpoints should accept JWT tokens via:
```
Authorization: Bearer <jwt-token>
```

The JWT tokens are issued by PanelX during login and should be valid for both Quote Force and Traffic CRM (shared authentication).

---

## Quote Lifecycle Events → Traffic Updates

Here's the complete mapping of what Quote Force needs to update in Traffic:

| Quote Event | Lead Update | Task Update | Subtask |
|-------------|-------------|-------------|---------|
| Quote Created | Create lead (if new) | Create task | - |
| Quote Sent | Status: `contacted` | Status: `quote sent` | - |
| Quote Viewed | - | - | "Viewed by client" |
| Quote Accepted | Status: `won` | Status: `completed` | "Quote accepted" |
| Quote Rejected | Status: `lost` | Status: `lost` | "Quote rejected" |
| Payment Received | - | Status: `paid` | "Payment received" |
| Quote Expired | Status: `expired` | Status: `expired` | - |

---

## Contact

For questions about Quote Force integration requirements, please reach out to the Quote Force development team.
