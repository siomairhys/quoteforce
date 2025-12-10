# Traffic CRM Integration

This document describes the Quote Force integration with Traffic CRM for project management, lead tracking, and task automation.

---

## Overview

Quote Force integrates with Traffic CRM to automatically:
- Create projects for each user
- Track leads (clients) across both systems
- Create tasks when quotes/proposals are sent
- Update task/lead status as quotes progress through the lifecycle

All API calls use **JWT tokens from PanelX** for authentication.

---

## Authentication

### JWT Token Flow

```
1. User logs into Quote Force via PanelX
2. PanelX returns a JWT token
3. JWT token stored in session
4. All Traffic API calls use: Authorization: Bearer <jwt-token>
```

### Base URL

```
https://traffic-ai.replit.app
```

All endpoints use the `/api/v1/external/` prefix.

---

## Implemented Endpoints

### Projects

| Endpoint | Function | Description |
|----------|----------|-------------|
| `POST /projects` | `createProjectWithJwt()` | Create a new project |
| `GET /projects` | `getProjectsWithJwt()` | List user's projects |
| `GET /projects/:id` | `getProjectWithJwt()` | Get single project details |

### Tasks

| Endpoint | Function | Description |
|----------|----------|-------------|
| `POST /tasks` | `createTaskWithJwt()` | Create a task |
| `PATCH /tasks/:id/status` | `updateTaskStatusWithJwt()` | Update task status |
| `PUT /tasks/:id` | `updateTaskWithJwt()` | Full task update |
| `PATCH /tasks/:id/assign` | `assignTaskWithJwt()` | Reassign task |
| `POST /tasks/:id/subtasks` | `createSubtaskWithJwt()` | Create subtask |
| `POST /tasks/bulk` | `bulkCreateTasksWithJwt()` | Bulk create with hierarchy |

### Leads

| Endpoint | Function | Description |
|----------|----------|-------------|
| `POST /projects/:id/leads` | `createLeadWithJwt()` | Create lead (handles duplicates) |
| `GET /projects/:id/leads` | (inline in createLeadWithJwt) | Search leads by email |
| `GET /leads/:id` | `getLeadWithJwt()` | Get single lead |
| `PATCH /leads/:id` | `updateLeadWithJwt()` | Update lead |
| `DELETE /leads/:id` | `deleteLeadWithJwt()` | Delete lead |

### Members

| Endpoint | Function | Description |
|----------|----------|-------------|
| `POST /projects/:id/members` | `addMemberWithJwt()` | Add member by user ID |
| `POST /projects/:id/members/invite` | `inviteMemberWithJwt()` | Invite member by email |

---

## Task Statuses

Valid statuses for tasks (matching quote lifecycle):

| Status | Description |
|--------|-------------|
| `pending` | Not started |
| `to_do` | To do |
| `in_progress` | Work in progress |
| `quote_sent` | Quote sent to client |
| `quote_viewed` | Client viewed quote |
| `won` | Quote/proposal won |
| `lost` | Quote/proposal lost |
| `paid` | Payment received |
| `completed` | Task completed |
| `cancelled` | Task cancelled |
| `on_hold` | Task paused |
| `expired` | Quote/proposal expired |

---

## Lead Statuses

Valid statuses for leads:

| Status | Description |
|--------|-------------|
| `new` | New lead |
| `contacted` | Initial contact made |
| `qualified` | Lead qualified |
| `proposal` | Proposal sent |
| `negotiation` | In negotiation |
| `won` | Deal won |
| `lost` | Deal lost |

---

## De-duplication

Traffic API handles duplicates automatically:

### Leads
- Matched by: email (case-insensitive) OR name + company
- 409 Conflict returns `existingId` for reuse
- Quote Force falls back to email search if ID not returned

### Tasks
- Matched by: title + parentId per project
- Use `skipDuplicates: true` in bulk creation

---

## Usage Examples

### Create Project

```typescript
import { createProjectWithJwt } from './traffic-integration';

const result = await createProjectWithJwt(
  jwtToken,
  'Client Projects 2025',
  'Acme Construction'
);

if (result.success) {
  console.log('Project ID:', result.projectId);
}
```

### Create Lead and Task (Quote Sent)

```typescript
import { createTrafficLeadAndTaskWithJwt } from './traffic-integration';

const result = await createTrafficLeadAndTaskWithJwt(
  jwtToken,
  projectId,
  {
    name: 'John Smith',
    email: 'john@example.com',
    company: 'Smith Builders'
  },
  {
    id: 'quote-123',
    number: 'Q-001',
    title: 'Kitchen Renovation',
    total: '15000'
  },
  'quote'
);

// Returns: { projectId, leadId, taskId, leadWasExisting }
```

### Update Task Status (Quote Viewed)

```typescript
import { updateTaskStatusWithJwt } from './traffic-integration';

await updateTaskStatusWithJwt(
  jwtToken,
  taskId,
  'quote_viewed',
  'Client opened quote at 2:30 PM'
);
```

### Update Lead Status (Deal Won)

```typescript
import { updateLeadWithJwt } from './traffic-integration';

await updateLeadWithJwt(jwtToken, leadId, {
  status: 'won',
  notes: 'Quote #Q-001 accepted on 2025-01-15',
  estimatedValue: '75000'
});
```

### Create Subtask (Activity Tracking)

```typescript
import { createSubtaskWithJwt } from './traffic-integration';

await createSubtaskWithJwt(jwtToken, parentTaskId, {
  title: 'Client signed e-signature',
  description: 'E-signature completed at 3:45 PM',
  status: 'completed'
});
```

### Bulk Create Tasks (Project Setup)

```typescript
import { bulkCreateTasksWithJwt } from './traffic-integration';

await bulkCreateTasksWithJwt(jwtToken, projectId, [
  {
    title: 'Phase 1: Planning',
    children: [
      { title: 'Site survey' },
      { title: 'Permits application' }
    ]
  },
  {
    title: 'Phase 2: Construction',
    children: [
      { title: 'Foundation' },
      { title: 'Framing' }
    ]
  }
], true); // skipDuplicates = true
```

---

## Quote Lifecycle Integration

When quotes/proposals progress through their lifecycle:

| Event | Traffic Update |
|-------|----------------|
| Quote created | Lead created (if new client) |
| Quote sent | Task created with status `quote_sent` |
| Client views quote | Task status -> `quote_viewed`, subtask created |
| Client signs | Subtask created for signature |
| Payment received | Task status -> `paid`, Lead status -> `won` |
| Quote rejected | Task status -> `lost`, Lead status -> `lost` |
| Quote expired | Task status -> `expired` |

---

## Database Fields

### Users Table
- `trafficUserId` - User's ID in Traffic CRM
- `trafficProjectId` - User's dedicated project in Traffic

### Quotes/Proposals Table
- `trafficProjectId` - Associated project
- `trafficLeadId` - Associated lead
- `trafficTaskId` - Associated task

### Clients Table
- `trafficLeadId` - Corresponding lead in Traffic

---

## Error Handling

All functions return a result object:

```typescript
interface Result {
  success: boolean;
  error?: string;
  // ... additional fields per function
}
```

Common error codes from Traffic API:
- `401` - Invalid/expired JWT token
- `404` - Resource not found
- `409` - Duplicate detected (includes `existingId`)
- `422` - Validation error

---

## File Location

**Implementation**: `server/traffic-integration.ts`

**Exported Functions**:
- `getPanelXJwtToken`
- `createProjectWithJwt`
- `getProjectsWithJwt`
- `getProjectWithJwt`
- `createLeadWithJwt`
- `getLeadWithJwt`
- `updateLeadWithJwt`
- `deleteLeadWithJwt`
- `createTaskWithJwt`
- `updateTaskStatusWithJwt`
- `updateTaskWithJwt`
- `assignTaskWithJwt`
- `createSubtaskWithJwt`
- `bulkCreateTasksWithJwt`
- `addMemberWithJwt`
- `inviteMemberWithJwt`
- `createTrafficLeadAndTaskWithJwt`
- `updateTrafficTaskStatus` (legacy wrapper)
- `updateTrafficLeadStatus` (legacy wrapper)

---

## Related Documentation

- [PanelX Integration](./PANELX_INTEGRATION.md) - JWT authentication
- [SSO Callback Integration](./SSO_CALLBACK_INTEGRATION.md) - Cross-app SSO
