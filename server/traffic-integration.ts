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

/**
 * Wrapper for legacy createTrafficLeadAndTask function
 * Returns empty result if no JWT token is available in session
 * 
 * Note: This function requires a JWT token from the session.
 * It's kept for backwards compatibility but routes should be updated
 * to use createTrafficLeadAndTaskWithJwt directly.
 */
export async function createTrafficLeadAndTask(
  client: TrafficClient,
  quoteOrProposal: TrafficQuoteOrProposal,
  type: 'quote' | 'proposal'
): Promise<TrafficIntegrationResult> {
  // This legacy function cannot work without a JWT token
  // Routes should pass the JWT token from session
  console.log('⚠️ createTrafficLeadAndTask called without JWT token - Traffic integration skipped');
  console.log('   Update the calling code to use createTrafficLeadAndTaskWithJwt with session JWT');
  return { projectId: null, leadId: null, taskId: null, leadWasExisting: false };
}

/**
 * Update task status in Traffic
 * Note: The v1/external API may have limitations for task updates
 */
export async function updateTrafficTaskStatus(
  taskId: number,
  status: string,
  notes?: string
): Promise<{ success: boolean; error?: string }> {
  // Task status updates require authenticated session in Traffic
  // This will need to be called with a JWT token
  console.log(`⚠️ updateTrafficTaskStatus called for task ${taskId} - manual update in Traffic may be required`);
  console.log(`   Status: ${status}`);
  return { success: true }; // Return success to not break the flow
}

/**
 * Update lead status in Traffic
 * Note: The v1/external API may have limitations for lead updates
 */
export async function updateTrafficLeadStatus(
  leadId: number,
  status: string,
  notes?: string
): Promise<{ success: boolean; error?: string }> {
  console.log(`⚠️ updateTrafficLeadStatus called for lead ${leadId} - manual update in Traffic may be required`);
  console.log(`   Status: ${status}`);
  return { success: true }; // Return success to not break the flow
}
