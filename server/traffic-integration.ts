/**
 * Traffic CRM Integration Helper
 * Uses PanelX JWT tokens for authentication with Traffic API v1/external endpoints
 * 
 * Authentication:
 * - All API calls use JWT tokens from PanelX (stored in session during login)
 * - JWT tokens are passed via Authorization: Bearer header
 * 
 * API Endpoints (v1/external):
 * - POST /api/v1/external/projects - Create project
 * - POST /api/v1/external/projects/:id/leads - Create lead
 * - POST /api/v1/external/tasks - Create task
 * - POST /api/v1/external/projects/:id/members - Add member
 * - GET /api/v1/external/projects - List projects
 * 
 * Known Limitation:
 * - v1/external member endpoint doesn't support hexagonPosition yet
 * - Project creator is set as owner but may not appear in hexagon grid
 * - This will be fixed on Traffic API side
 */

import { decrypt } from "./crypto.js";

// ============================================================================
// Interfaces
// ============================================================================

interface PanelXJwtResult {
  success: boolean;
  token?: string;
  userId?: string;
  error?: string;
}

interface CreateProjectResult {
  success: boolean;
  projectId?: number;
  projectTitle?: string;
  error?: string;
}

interface CreateLeadResult {
  success: boolean;
  leadId?: number;
  wasExisting?: boolean;
  error?: string;
}

interface CreateTaskResult {
  success: boolean;
  taskId?: number;
  error?: string;
}

interface TrafficIntegrationResult {
  projectId: number | null;
  leadId: number | null;
  taskId: number | null;
  leadWasExisting: boolean;
}

export interface TrafficClient {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  trafficLeadId?: number | null;
}

export interface TrafficQuoteOrProposal {
  id: string;
  number: string;
  title: string;
  total: string;
  trafficProjectId?: number | null;
  trafficLeadId?: number | null;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getTrafficBaseUrl(): string {
  return (process.env.TRAFFIC_BASE_URL || 'https://traffic-ai.replit.app').replace(/\/$/, '');
}

/**
 * Get system PanelX configuration (API key and base URL)
 * Returns decrypted API key ready for use
 */
async function getSystemPanelXConfig(): Promise<{ apiKey: string | null; baseUrl: string }> {
  const panelxBaseUrl = process.env.PANELX_BASE_URL || 'https://incodee-panelx.replit.app';
  let apiKey = process.env.PANELX_API_KEY || null;
  
  if (!apiKey) {
    try {
      const { storage } = await import('./storage.js');
      const apiKeySetting = await storage.getSystemSetting('panelx_api_key');
      if (apiKeySetting?.value) {
        apiKey = decrypt(apiKeySetting.value);
      }
    } catch (error) {
      console.error('Error getting PanelX config from database:', error);
    }
  }
  
  const cleanBaseUrl = panelxBaseUrl.replace(/\/apps\/?$/, '').replace(/\/$/, '');
  return { apiKey, baseUrl: cleanBaseUrl };
}

// ============================================================================
// JWT Token Functions
// ============================================================================

/**
 * Get a JWT token from PanelX for a user
 * This token can be used to authenticate with Traffic API
 */
export async function getPanelXJwtToken(email: string, password: string): Promise<PanelXJwtResult> {
  try {
    const { apiKey, baseUrl } = await getSystemPanelXConfig();
    
    if (!apiKey) {
      return { success: false, error: 'PanelX API key not configured' };
    }
    
    console.log(`🔐 Getting JWT token from PanelX for: ${email}`);
    
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: email, password })
    });
    
    if (!response.ok) {
      console.error(`❌ PanelX login failed: ${response.status}`);
      return { success: false, error: `PanelX login failed: ${response.status}` };
    }
    
    const data = await response.json();
    console.log(`✅ Got PanelX JWT token for user: ${data.user?.id}`);
    
    return {
      success: true,
      token: data.token,
      userId: data.user?.id
    };
  } catch (error) {
    console.error('Error getting PanelX JWT token:', error);
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Project Functions
// ============================================================================

/**
 * Create a Traffic project using JWT authentication
 * 
 * @param jwtToken - PanelX JWT token for authentication
 * @param projectTitle - Title for the new project
 * @param companyName - Company name for the project description
 * @returns Project creation result with projectId
 */
export async function createProjectWithJwt(
  jwtToken: string,
  projectTitle: string,
  companyName?: string
): Promise<CreateProjectResult> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📁 Creating Traffic project: ${projectTitle}`);

    const projectData = {
      title: projectTitle,
      description: companyName 
        ? `Quote Force project for ${companyName}` 
        : 'Quote Force integration project'
    };

    const response = await fetch(`${baseUrl}/api/v1/external/projects`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(projectData)
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to create project: ${response.status} - ${error}`);
      return { success: false, error: `Project creation failed: ${response.status}` };
    }

    const result = await response.json();
    const projectId = result.data?.id || result.id;
    console.log(`✅ Created Traffic project: ID ${projectId}`);

    // Note: The v1/external API doesn't support adding creator to hexagon yet
    // This will be addressed on Traffic API side

    return {
      success: true,
      projectId: projectId,
      projectTitle: result.data?.title || projectTitle
    };

  } catch (error) {
    console.error('Error creating Traffic project:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Get projects list using JWT authentication
 */
export async function getProjectsWithJwt(
  jwtToken: string
): Promise<{ success: boolean; projects?: any[]; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    const response = await fetch(`${baseUrl}/api/v1/external/projects`, {
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      return { success: false, error: `Failed to fetch projects: ${response.status}` };
    }

    const result = await response.json();
    return { success: true, projects: result.data || result };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Lead Functions
// ============================================================================

/**
 * Create a lead in Traffic using JWT authentication
 * Handles duplicate detection via 409 Conflict response
 */
export async function createLeadWithJwt(
  jwtToken: string,
  projectId: number,
  leadData: {
    name: string;
    email?: string;
    phone?: string;
    company?: string;
    status?: string;
    priority?: string;
    estimatedValue?: number;
    source?: string;
    notes?: string;
  }
): Promise<CreateLeadResult> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📝 Creating lead in Traffic: ${leadData.name}`);

    const response = await fetch(`${baseUrl}/api/v1/external/projects/${projectId}/leads`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: leadData.name,
        email: leadData.email,
        phone: leadData.phone,
        company: leadData.company,
        status: leadData.status || 'new',
        priority: leadData.priority || 'medium',
        estimatedValue: leadData.estimatedValue,
        source: leadData.source || 'quoteforce',
        notes: leadData.notes
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // Handle duplicate lead (409 Conflict)
      if (response.status === 409 && errorData.error?.code === 'DUPLICATE') {
        const existingId = errorData.error.details?.existingId;
        
        if (existingId) {
          console.log(`✅ Found existing lead: ID ${existingId}`);
          return { success: true, leadId: existingId, wasExisting: true };
        }
        
        // Search by email if no ID returned
        if (leadData.email) {
          console.log(`⚠️ Duplicate detected, searching by email: ${leadData.email}`);
          try {
            const searchResponse = await fetch(
              `${baseUrl}/api/v1/external/projects/${projectId}/leads?email=${encodeURIComponent(leadData.email)}`,
              { headers: { 'Authorization': `Bearer ${jwtToken}` } }
            );
            
            if (searchResponse.ok) {
              const searchResult = await searchResponse.json();
              const leads = searchResult.data || searchResult;
              const matchingLead = Array.isArray(leads) 
                ? leads.find((l: any) => l.email?.toLowerCase() === leadData.email?.toLowerCase())
                : null;
                
              if (matchingLead?.id) {
                console.log(`✅ Found existing lead by email: ID ${matchingLead.id}`);
                return { success: true, leadId: matchingLead.id, wasExisting: true };
              }
            }
          } catch (searchError) {
            console.error('Error searching for duplicate lead:', searchError);
          }
        }
        
        console.error(`❌ Duplicate lead exists but could not retrieve ID`);
        return { success: false, error: 'Duplicate lead exists but ID not retrievable' };
      }
      
      console.error(`❌ Failed to create lead: ${response.status}`);
      return { success: false, error: `Lead creation failed: ${response.status}` };
    }

    const result = await response.json();
    const leadId = result.data?.id || result.id;
    console.log(`✅ Created Traffic lead: ID ${leadId}`);

    return { success: true, leadId: leadId, wasExisting: false };

  } catch (error) {
    console.error('Error creating Traffic lead:', error);
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Task Functions
// ============================================================================

/**
 * Create a task in Traffic using JWT authentication
 */
export async function createTaskWithJwt(
  jwtToken: string,
  projectId: number,
  taskData: {
    title: string;
    description?: string;
    dueOn?: string;
    priority?: string;
    status?: string;
    portalAssigneeId?: string;
    cost?: string;
  }
): Promise<CreateTaskResult> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📋 Creating task in Traffic: ${taskData.title}`);

    const response = await fetch(`${baseUrl}/api/v1/external/tasks`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        projectId: projectId,
        title: taskData.title,
        description: taskData.description,
        dueOn: taskData.dueOn,
        priority: taskData.priority || 'medium',
        status: taskData.status,
        portalAssigneeId: taskData.portalAssigneeId,
        cost: taskData.cost
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to create task: ${response.status} - ${error}`);
      return { success: false, error: `Task creation failed: ${response.status}` };
    }

    const result = await response.json();
    const taskId = result.data?.id || result.id;
    console.log(`✅ Created Traffic task: ID ${taskId}`);

    return { success: true, taskId: taskId };

  } catch (error) {
    console.error('Error creating Traffic task:', error);
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Combined Integration Functions (for quote/proposal sending)
// ============================================================================

/**
 * Creates or finds a lead and creates a task in Traffic CRM
 * Uses JWT authentication for all API calls
 * 
 * @param jwtToken - PanelX JWT token (from session)
 * @param projectId - Traffic project ID
 * @param client - Client information
 * @param quoteOrProposal - Quote or proposal details
 * @param type - 'quote' or 'proposal'
 */
export async function createTrafficLeadAndTaskWithJwt(
  jwtToken: string,
  projectId: number,
  client: TrafficClient,
  quoteOrProposal: TrafficQuoteOrProposal,
  type: 'quote' | 'proposal'
): Promise<TrafficIntegrationResult> {
  let leadId: number | null = null;
  let taskId: number | null = null;
  let leadWasExisting = false;

  try {
    // Step 1: Use existing lead ID if available
    if (client.trafficLeadId) {
      console.log(`✅ Using existing Traffic lead ID: ${client.trafficLeadId}`);
      leadId = client.trafficLeadId;
      leadWasExisting = true;
    } else {
      // Step 2: Create or find lead
      const leadResult = await createLeadWithJwt(jwtToken, projectId, {
        name: client.name,
        email: client.email,
        phone: client.phone,
        company: client.company,
        status: 'contacted',
        priority: 'medium',
        estimatedValue: parseFloat(quoteOrProposal.total) || 0,
        source: 'quoteforce',
        notes: `${type === 'quote' ? 'Quote' : 'Proposal'}: ${quoteOrProposal.title}`
      });

      if (leadResult.success && leadResult.leadId) {
        leadId = leadResult.leadId;
        leadWasExisting = leadResult.wasExisting || false;
      }
    }

    // Step 3: Create task
    if (leadId) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);

      const clientDisplay = client.company || client.name;
      const itemType = type === 'quote' ? 'Quote' : 'Proposal';

      const taskResult = await createTaskWithJwt(jwtToken, projectId, {
        title: `${clientDisplay} - ${itemType} Sent`,
        description: `${quoteOrProposal.title}\nTotal: $${quoteOrProposal.total}\nContact: ${client.email || 'No email'}\n\nLead ID: ${leadId}`,
        priority: 'high',
        status: 'quote sent',
        dueOn: dueDate.toISOString().split('T')[0]
      });

      if (taskResult.success && taskResult.taskId) {
        taskId = taskResult.taskId;
      }
    }

    return {
      projectId: projectId,
      leadId: leadId,
      taskId: taskId,
      leadWasExisting: leadWasExisting
    };

  } catch (error) {
    console.error('Error in Traffic integration:', error);
    return { projectId: null, leadId: null, taskId: null, leadWasExisting: false };
  }
}

// ============================================================================
// Task Update Functions
// ============================================================================

/**
 * Update task status in Traffic using JWT authentication
 * PATCH /api/v1/external/tasks/:taskId/status
 */
export async function updateTaskStatusWithJwt(
  jwtToken: string,
  taskId: number,
  status: string,
  notes?: string,
  completedAt?: string
): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📝 Updating task ${taskId} status to: ${status}`);

    const body: any = { status };
    if (notes) body.notes = notes;
    if (completedAt) body.completedAt = completedAt;

    const response = await fetch(`${baseUrl}/api/v1/external/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to update task status: ${response.status} - ${error}`);
      return { success: false, error: `Task status update failed: ${response.status}` };
    }

    console.log(`✅ Updated task ${taskId} status to: ${status}`);
    return { success: true };

  } catch (error) {
    console.error('Error updating task status:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Full task update in Traffic using JWT authentication
 * PUT /api/v1/external/tasks/:taskId
 */
export async function updateTaskWithJwt(
  jwtToken: string,
  taskId: number,
  updates: {
    title?: string;
    description?: string;
    status?: string;
    priority?: string;
    startOn?: string;
    dueOn?: string;
    cost?: string;
    laborCost?: string;
    materialsCost?: string;
    equipmentCost?: string;
    assignedUserId?: number;
    portalAssigneeId?: string;
    completedAt?: string;
    notes?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📝 Updating task ${taskId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/tasks/${taskId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updates)
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to update task: ${response.status} - ${error}`);
      return { success: false, error: `Task update failed: ${response.status}` };
    }

    console.log(`✅ Updated task ${taskId}`);
    return { success: true };

  } catch (error) {
    console.error('Error updating task:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Assign task to a user using JWT authentication
 * PATCH /api/v1/external/tasks/:taskId/assign
 */
export async function assignTaskWithJwt(
  jwtToken: string,
  taskId: number,
  assignee: { userId?: number; portalUserId?: string }
): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`👤 Assigning task ${taskId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/tasks/${taskId}/assign`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(assignee)
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to assign task: ${response.status} - ${error}`);
      return { success: false, error: `Task assignment failed: ${response.status}` };
    }

    console.log(`✅ Assigned task ${taskId}`);
    return { success: true };

  } catch (error) {
    console.error('Error assigning task:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Create subtask under a parent task using JWT authentication
 * POST /api/v1/external/tasks/:taskId/subtasks
 */
export async function createSubtaskWithJwt(
  jwtToken: string,
  parentTaskId: number,
  subtaskData: {
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    startOn?: string;
    dueOn?: string;
    cost?: string;
    assignedUserId?: number;
    portalAssigneeId?: string;
  }
): Promise<CreateTaskResult> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📋 Creating subtask under task ${parentTaskId}: ${subtaskData.title}`);

    const response = await fetch(`${baseUrl}/api/v1/external/tasks/${parentTaskId}/subtasks`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(subtaskData)
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to create subtask: ${response.status} - ${error}`);
      return { success: false, error: `Subtask creation failed: ${response.status}` };
    }

    const result = await response.json();
    const taskId = result.data?.id || result.id;
    console.log(`✅ Created subtask: ID ${taskId}`);

    return { success: true, taskId };

  } catch (error) {
    console.error('Error creating subtask:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Bulk create tasks using JWT authentication
 * POST /api/v1/external/tasks/bulk
 */
export async function bulkCreateTasksWithJwt(
  jwtToken: string,
  projectId: number,
  tasks: Array<{
    title: string;
    description?: string;
    assignedUserId?: number;
    portalAssigneeId?: string;
    cost?: string;
    dueOn?: string;
    children?: any[];
  }>,
  skipDuplicates: boolean = true
): Promise<{ success: boolean; createdCount?: number; skipped?: string[]; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📋 Bulk creating ${tasks.length} tasks in project ${projectId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/tasks/bulk`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        projectId,
        skipDuplicates,
        tasks
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to bulk create tasks: ${response.status} - ${error}`);
      return { success: false, error: `Bulk task creation failed: ${response.status}` };
    }

    const result = await response.json();
    console.log(`✅ Bulk created tasks: ${result.message}`);

    return { 
      success: true, 
      createdCount: result.data?.length,
      skipped: result.skipped 
    };

  } catch (error) {
    console.error('Error bulk creating tasks:', error);
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Lead Update Functions
// ============================================================================

/**
 * Get a single lead by ID using JWT authentication
 * GET /api/v1/external/leads/:leadId
 */
export async function getLeadWithJwt(
  jwtToken: string,
  leadId: number
): Promise<{ success: boolean; lead?: any; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    const response = await fetch(`${baseUrl}/api/v1/external/leads/${leadId}`, {
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      return { success: false, error: `Failed to get lead: ${response.status}` };
    }

    const result = await response.json();
    return { success: true, lead: result.data || result };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Update a lead using JWT authentication
 * PATCH /api/v1/external/leads/:leadId
 */
export async function updateLeadWithJwt(
  jwtToken: string,
  leadId: number,
  updates: {
    name?: string;
    email?: string;
    phone?: string;
    company?: string;
    status?: string;
    priority?: string;
    source?: string;
    estimatedValue?: string;
    notes?: string;
    metadata?: Array<{ key: string; value: string }>;
  }
): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📝 Updating lead ${leadId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/leads/${leadId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updates)
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to update lead: ${response.status} - ${error}`);
      return { success: false, error: `Lead update failed: ${response.status}` };
    }

    console.log(`✅ Updated lead ${leadId}`);
    return { success: true };

  } catch (error) {
    console.error('Error updating lead:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Delete a lead using JWT authentication
 * DELETE /api/v1/external/leads/:leadId
 */
export async function deleteLeadWithJwt(
  jwtToken: string,
  leadId: number
): Promise<{ success: boolean; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`🗑️ Deleting lead ${leadId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/leads/${leadId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to delete lead: ${response.status} - ${error}`);
      return { success: false, error: `Lead deletion failed: ${response.status}` };
    }

    console.log(`✅ Deleted lead ${leadId}`);
    return { success: true };

  } catch (error) {
    console.error('Error deleting lead:', error);
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Project Functions (Additional)
// ============================================================================

/**
 * Get a single project by ID using JWT authentication
 * GET /api/v1/external/projects/:projectId
 */
export async function getProjectWithJwt(
  jwtToken: string,
  projectId: number
): Promise<{ success: boolean; project?: any; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    const response = await fetch(`${baseUrl}/api/v1/external/projects/${projectId}`, {
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      return { success: false, error: `Failed to get project: ${response.status}` };
    }

    const result = await response.json();
    return { success: true, project: result.data || result };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Member Functions
// ============================================================================

/**
 * Add a member to a project using JWT authentication
 * POST /api/v1/external/projects/:projectId/members
 */
export async function addMemberWithJwt(
  jwtToken: string,
  projectId: number,
  member: { userId?: number; portalUserId?: string; role?: string }
): Promise<{ success: boolean; memberId?: number; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`👤 Adding member to project ${projectId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/projects/${projectId}/members`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...member,
        role: member.role || 'member'
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      if (response.status === 409 && errorData.error?.code === 'DUPLICATE') {
        console.log(`✅ Member already in project`);
        return { success: true, memberId: errorData.error.details?.existingId };
      }
      
      console.error(`❌ Failed to add member: ${response.status}`);
      return { success: false, error: `Add member failed: ${response.status}` };
    }

    const result = await response.json();
    console.log(`✅ Added member to project ${projectId}`);
    return { success: true, memberId: result.data?.id };

  } catch (error) {
    console.error('Error adding member:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Invite a member by email to a project using JWT authentication
 * POST /api/v1/external/projects/:projectId/members/invite
 * Best for PanelX users who haven't logged into Traffic yet
 */
export async function inviteMemberWithJwt(
  jwtToken: string,
  projectId: number,
  email: string,
  role: string = 'member'
): Promise<{ success: boolean; memberId?: number; error?: string }> {
  const baseUrl = getTrafficBaseUrl();

  try {
    console.log(`📧 Inviting ${email} to project ${projectId}`);

    const response = await fetch(`${baseUrl}/api/v1/external/projects/${projectId}/members/invite`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, role })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to invite member: ${response.status} - ${error}`);
      return { success: false, error: `Invite member failed: ${response.status}` };
    }

    const result = await response.json();
    console.log(`✅ Invited ${email} to project ${projectId}`);
    return { success: true, memberId: result.data?.id };

  } catch (error) {
    console.error('Error inviting member:', error);
    return { success: false, error: String(error) };
  }
}

// ============================================================================
// Legacy Wrapper Functions (for backward compatibility)
// ============================================================================

/**
 * Update task status in Traffic (legacy wrapper)
 * Requires JWT token to be passed or will log warning
 */
export async function updateTrafficTaskStatus(
  taskId: number,
  status: string,
  notes?: string,
  jwtToken?: string
): Promise<{ success: boolean; error?: string }> {
  if (!jwtToken) {
    console.log(`⚠️ updateTrafficTaskStatus called without JWT for task ${taskId}`);
    console.log(`   Status: ${status} - JWT token required for API call`);
    return { success: false, error: 'JWT token required' };
  }
  
  return updateTaskStatusWithJwt(jwtToken, taskId, status, notes);
}

/**
 * Update lead status in Traffic (legacy wrapper)
 * Requires JWT token to be passed or will log warning
 */
export async function updateTrafficLeadStatus(
  leadId: number,
  status: string,
  notes?: string,
  jwtToken?: string
): Promise<{ success: boolean; error?: string }> {
  if (!jwtToken) {
    console.log(`⚠️ updateTrafficLeadStatus called without JWT for lead ${leadId}`);
    console.log(`   Status: ${status} - JWT token required for API call`);
    return { success: false, error: 'JWT token required' };
  }
  
  return updateLeadWithJwt(jwtToken, leadId, { status, notes });
}
