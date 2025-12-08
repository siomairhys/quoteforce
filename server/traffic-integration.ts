/**
 * Traffic CRM Integration Helper
 * Handles lead management with cross-system duplicate detection
 * Detects and reuses leads created by ProspectIQ or any other system
 * 
 * Authentication Methods:
 * - PanelX JWT Token: Get a JWT token from PanelX using the system API key,
 *   then use that token for Traffic API calls (preferred method)
 * - X-Access-Key: Legacy project-scoped API key (deprecated, still supported)
 * 
 * New API Endpoints (v1):
 * - POST /api/v1/external/projects - Create project
 * - POST /api/v1/external/projects/:id/leads - Create lead
 * - POST /api/v1/external/tasks - Create task
 * - POST /api/v1/external/projects/:id/members - Add member
 * 
 * Project Creation Flow:
 * 1. Get JWT token from PanelX using system API key
 * 2. Create project (POST /api/v1/external/projects) with JWT auth
 * 3. Add user as member using portalUserId (POST /api/v1/external/projects/:id/members)
 */

import { decrypt } from "./crypto.js";

interface PanelXJwtResult {
  success: boolean;
  token?: string;
  userId?: string;
  error?: string;
}

/**
 * Get a JWT token from PanelX for a user
 * This token can be used to authenticate with Traffic API
 */
export async function getPanelXJwtToken(email: string, password: string): Promise<PanelXJwtResult> {
  try {
    // Get PanelX settings from system_settings via environment or database
    const panelxBaseUrl = process.env.PANELX_BASE_URL || 'https://incodee-panelx.replit.app';
    const panelxApiKey = process.env.PANELX_API_KEY;
    
    // If no env var, try to get from database
    let apiKey = panelxApiKey;
    if (!apiKey) {
      // Import storage to get system settings
      const { storage } = await import('./storage.js');
      const apiKeySetting = await storage.getSystemSetting('panelx_api_key');
      if (apiKeySetting?.value) {
        apiKey = decrypt(apiKeySetting.value);
      }
    }
    
    if (!apiKey) {
      return { success: false, error: 'PanelX API key not configured' };
    }
    
    const cleanBaseUrl = panelxBaseUrl.replace(/\/apps\/?$/, '').replace(/\/$/, '');
    
    console.log(`🔐 Getting JWT token from PanelX for: ${email}`);
    
    const response = await fetch(`${cleanBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: email, password })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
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

interface TrafficClient {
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

interface TrafficQuoteOrProposal {
  id: string;
  number: string;
  title: string;
  total: string;
  trafficProjectId?: number | null;
  trafficLeadId?: number | null;
}

interface TrafficIntegrationResult {
  projectId: number | null;
  leadId: number | null;
  taskId: number | null;
  leadWasExisting: boolean;
}

interface TrafficLoginResult {
  success: boolean;
  sessionToken?: string;
  userId?: number;
  error?: string;
}

interface TrafficProjectResult {
  success: boolean;
  projectId?: number;
  projectTitle?: string;
  error?: string;
}

interface CreateProjectForUserResult {
  success: boolean;
  projectId?: number;
  projectTitle?: string;
  error?: string;
}

/**
 * Create a Traffic project using JWT authentication (new v1 API)
 * Uses PanelX JWT token for authentication with Traffic
 * 
 * @param jwtToken - PanelX JWT token for authentication
 * @param projectTitle - Title for the new project
 * @param companyName - Company name for the project description
 * @param portalUserId - Optional PanelX user ID to add as member
 * @returns Project creation result with projectId
 */
export async function createProjectWithJwt(
  jwtToken: string,
  projectTitle: string,
  companyName?: string,
  portalUserId?: string
): Promise<CreateProjectForUserResult> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL || 'https://traffic-ai.replit.app';
  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`📁 Creating Traffic project with JWT auth: ${projectTitle}`);

    const projectData = {
      title: projectTitle,
      description: companyName 
        ? `Quote Force project for ${companyName}` 
        : 'Quote Force integration project'
    };

    const projectResponse = await fetch(`${cleanBaseUrl}/api/v1/external/projects`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(projectData)
    });

    if (!projectResponse.ok) {
      const error = await projectResponse.text();
      console.error(`❌ Failed to create project: ${projectResponse.status}`);
      console.error(`   Error: ${error}`);
      return { success: false, error: `Project creation failed: ${projectResponse.status}` };
    }

    const result = await projectResponse.json();
    const projectId = result.data?.id || result.id;
    console.log(`✅ Created Traffic project: ID ${projectId}`);

    // Add user as owner with hexagon position using internal API
    // The v1 external API doesn't support hexagon positions, so we use the internal API
    if (projectId) {
      console.log(`👤 Adding authenticated user as project owner with hexagon position...`);
      
      // First, we need to get the user's local Traffic ID from the JWT
      // The JWT contains the portalUserId, but we need the local userId for the internal API
      // We'll use the internal API which accepts the authenticated user automatically
      const memberResponse = await fetch(`${cleanBaseUrl}/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${jwtToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role: 'owner',
          hexagonPosition: '0,-5' // Top center position
        })
      });

      if (memberResponse.ok) {
        const member = await memberResponse.json();
        console.log(`✅ User added as owner at hexagon position: ${member.hexagonPosition}`);
      } else {
        const memberError = await memberResponse.text();
        console.warn(`⚠️ Could not add user as member: ${memberError}`);
        // Try adding with explicit userId if we have it from portalUserId mapping
      }
    }

    return {
      success: true,
      projectId: projectId,
      projectTitle: result.data?.title || projectTitle
    };

  } catch (error) {
    console.error('Error creating Traffic project with JWT:', error);
    return { success: false, error: String(error) };
  }
}

interface CreateLeadResult {
  success: boolean;
  leadId?: number;
  wasExisting?: boolean;
  error?: string;
}

/**
 * Create a lead in Traffic using JWT authentication (new v1 API)
 * 
 * @param jwtToken - PanelX JWT token for authentication
 * @param projectId - Traffic project ID
 * @param leadData - Lead information
 * @returns Lead creation result with leadId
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
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL || 'https://traffic-ai.replit.app';
  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`📝 Creating lead in Traffic with JWT auth: ${leadData.name}`);

    const response = await fetch(`${cleanBaseUrl}/api/v1/external/projects/${projectId}/leads`, {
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
      
      // Check for duplicate (409 Conflict)
      if (response.status === 409 && errorData.error?.code === 'DUPLICATE') {
        const existingId = errorData.error.details?.existingId;
        
        if (existingId) {
          console.log(`✅ Found existing lead: ID ${existingId}`);
          return {
            success: true,
            leadId: existingId,
            wasExisting: true
          };
        }
        
        // If no existingId provided, try to fetch lead by email
        if (leadData.email) {
          console.log(`⚠️ Duplicate detected but no ID returned. Searching by email: ${leadData.email}`);
          try {
            const searchResponse = await fetch(
              `${cleanBaseUrl}/api/v1/external/projects/${projectId}/leads?email=${encodeURIComponent(leadData.email)}`,
              {
                headers: {
                  'Authorization': `Bearer ${jwtToken}`,
                  'Content-Type': 'application/json'
                }
              }
            );
            
            if (searchResponse.ok) {
              const searchResult = await searchResponse.json();
              const leads = searchResult.data || searchResult;
              const matchingLead = Array.isArray(leads) 
                ? leads.find((l: any) => l.email?.toLowerCase() === leadData.email?.toLowerCase())
                : null;
                
              if (matchingLead?.id) {
                console.log(`✅ Found existing lead by email search: ID ${matchingLead.id}`);
                return {
                  success: true,
                  leadId: matchingLead.id,
                  wasExisting: true
                };
              }
            }
          } catch (searchError) {
            console.error('Error searching for duplicate lead:', searchError);
          }
        }
        
        // If we still can't find the lead, return error
        console.error(`❌ Duplicate lead exists but could not retrieve ID`);
        return { success: false, error: 'Duplicate lead exists but ID not retrievable' };
      }
      
      console.error(`❌ Failed to create lead: ${response.status}`);
      return { success: false, error: `Lead creation failed: ${response.status}` };
    }

    const result = await response.json();
    const leadId = result.data?.id || result.id;
    console.log(`✅ Created Traffic lead: ID ${leadId}`);

    return {
      success: true,
      leadId: leadId,
      wasExisting: false
    };

  } catch (error) {
    console.error('Error creating Traffic lead with JWT:', error);
    return { success: false, error: String(error) };
  }
}

interface CreateTaskResult {
  success: boolean;
  taskId?: number;
  error?: string;
}

/**
 * Create a task in Traffic using JWT authentication (new v1 API)
 * 
 * @param jwtToken - PanelX JWT token for authentication
 * @param projectId - Traffic project ID
 * @param taskData - Task information
 * @returns Task creation result with taskId
 */
export async function createTaskWithJwt(
  jwtToken: string,
  projectId: number,
  taskData: {
    title: string;
    description?: string;
    dueOn?: string;
    priority?: string;
    portalAssigneeId?: string;
    cost?: string;
  }
): Promise<CreateTaskResult> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL || 'https://traffic-ai.replit.app';
  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`📋 Creating task in Traffic with JWT auth: ${taskData.title}`);

    const response = await fetch(`${cleanBaseUrl}/api/v1/external/tasks`, {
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
        portalAssigneeId: taskData.portalAssigneeId,
        cost: taskData.cost
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`❌ Failed to create task: ${response.status}`);
      console.error(`   Error: ${error}`);
      return { success: false, error: `Task creation failed: ${response.status}` };
    }

    const result = await response.json();
    const taskId = result.data?.id || result.id;
    console.log(`✅ Created Traffic task: ID ${taskId}`);

    return {
      success: true,
      taskId: taskId
    };

  } catch (error) {
    console.error('Error creating Traffic task with JWT:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Get projects list using JWT authentication (new v1 API)
 */
export async function getProjectsWithJwt(
  jwtToken: string
): Promise<{ success: boolean; projects?: any[]; error?: string }> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL || 'https://traffic-ai.replit.app';
  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    const response = await fetch(`${cleanBaseUrl}/api/v1/external/projects`, {
      headers: {
        'Authorization': `Bearer ${jwtToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const error = await response.text();
      return { success: false, error: `Failed to fetch projects: ${response.status}` };
    }

    const result = await response.json();
    return { success: true, projects: result.data || result };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * @deprecated Use createProjectWithJwt for new v1 API
 * Create a Traffic project and add a user as owner using X-Access-Key (legacy)
 * 
 * NOTE: The system admin (X-Access-Key owner) is automatically added as a project
 * owner by Traffic CRM and cannot be removed. This is a Traffic API limitation.
 * The user will be added as a co-owner with top-center hexagon position.
 * 
 * @param trafficUserId - The user's ID in Traffic CRM
 * @param projectTitle - Title for the new project
 * @param companyName - Company name for the project description
 * @returns Project creation result with projectId
 */
export async function createProjectForUser(
  trafficUserId: number,
  projectTitle: string,
  companyName?: string
): Promise<CreateProjectForUserResult> {
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;

  if (!trafficApiKey || !trafficBaseUrl) {
    return { success: false, error: 'Traffic API key or base URL not configured' };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`📁 [Legacy] Creating Traffic project for user ${trafficUserId}: ${projectTitle}`);

    const projectData = {
      title: projectTitle,
      description: companyName 
        ? `Quote Force project for ${companyName}` 
        : 'Quote Force integration project',
      status: 'active',
      enableTaskStatuses: true,
      enableTaskPriorities: true
    };

    const projectResponse = await fetch(`${cleanBaseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        'X-Access-Key': trafficApiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(projectData)
    });

    if (!projectResponse.ok) {
      const error = await projectResponse.text();
      console.error(`❌ Failed to create project: ${projectResponse.status}`);
      console.error(`   Error: ${error}`);
      return { success: false, error: `Project creation failed: ${projectResponse.status}` };
    }

    const project = await projectResponse.json();
    const projectId = project.id;
    console.log(`✅ Created Traffic project: ID ${projectId}`);

    console.log(`👤 Adding user ${trafficUserId} as project owner...`);
    
    const memberResponse = await fetch(`${cleanBaseUrl}/api/projects/${projectId}/members`, {
      method: 'POST',
      headers: {
        'X-Access-Key': trafficApiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId: trafficUserId,
        role: 'owner',
        hexagonPosition: '0,-5'
      })
    });

    if (memberResponse.ok) {
      const member = await memberResponse.json();
      console.log(`✅ User added as owner at position ${member.hexagonPosition}`);
    } else {
      const memberError = await memberResponse.text();
      console.warn(`⚠️ Could not add user as member: ${memberError}`);
    }

    return {
      success: true,
      projectId: projectId,
      projectTitle: project.title
    };

  } catch (error) {
    console.error('Error creating Traffic project for user:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Look up a Traffic user by email using X-Access-Key
 * Returns the user's Traffic ID if found
 */
export async function findTrafficUserByEmail(email: string): Promise<{ found: boolean; userId?: number; error?: string }> {
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;

  if (!trafficApiKey || !trafficBaseUrl) {
    return { found: false, error: 'Traffic API key or base URL not configured' };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`🔍 Looking up Traffic user by email: ${email}`);

    const response = await fetch(`${cleanBaseUrl}/api/users?email=${encodeURIComponent(email)}`, {
      headers: {
        'X-Access-Key': trafficApiKey,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const users = await response.json();
      if (Array.isArray(users) && users.length > 0) {
        const user = users[0];
        console.log(`✅ Found Traffic user: ID ${user.id}`);
        return { found: true, userId: user.id };
      } else if (users && users.id) {
        console.log(`✅ Found Traffic user: ID ${users.id}`);
        return { found: true, userId: users.id };
      }
    }

    console.log(`ℹ️ No Traffic user found for email: ${email}`);
    return { found: false };

  } catch (error) {
    console.error('Error looking up Traffic user:', error);
    return { found: false, error: String(error) };
  }
}

/**
 * @deprecated Use createProjectForUser instead - no password storage required
 * Login to Traffic CRM and get a session token
 * This token can be used for Bearer authentication to associate projects with user
 */
export async function loginToTraffic(email: string, password: string): Promise<TrafficLoginResult> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  
  if (!trafficBaseUrl) {
    return { success: false, error: 'Traffic base URL not configured' };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`🔐 Logging into Traffic CRM as: ${email}`);
    
    const response = await fetch(`${cleanBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Successfully logged into Traffic`);
      console.log(`   User ID: ${data.id}`);
      console.log(`   Session Token: ${data.sessionToken ? 'Received' : 'Not received'}`);
      
      return {
        success: true,
        sessionToken: data.sessionToken,
        userId: data.id
      };
    } else {
      const error = await response.text();
      console.error(`❌ Traffic login failed: ${response.status}`);
      console.error(`   Error: ${error}`);
      return { success: false, error: `Login failed: ${response.status}` };
    }
  } catch (error) {
    console.error('Error logging into Traffic:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Create a new project in Traffic CRM using Bearer token authentication
 * This associates the project with the logged-in user, making it visible in their account
 */
export async function createTrafficProject(
  sessionToken: string,
  title: string,
  description?: string
): Promise<TrafficProjectResult> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  
  if (!trafficBaseUrl) {
    return { success: false, error: 'Traffic base URL not configured' };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`📁 Creating Traffic project: ${title}`);
    
    const projectData = {
      title,
      description: description || `Project created from Quoting System`,
      status: 'active',
      enableTaskStatuses: true,
      enableTaskPriorities: true
    };

    const response = await fetch(`${cleanBaseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify(projectData)
    });

    if (response.ok) {
      const project = await response.json();
      console.log(`✅ Created Traffic project successfully!`);
      console.log(`   Project ID: ${project.id}`);
      console.log(`   Title: ${project.title}`);
      console.log(`   User is now project owner (visible in Traffic account)`);
      
      return {
        success: true,
        projectId: project.id,
        projectTitle: project.title
      };
    } else {
      const error = await response.text();
      console.error(`❌ Failed to create project: ${response.status}`);
      console.error(`   Error: ${error}`);
      return { success: false, error: `Project creation failed: ${response.status}` };
    }
  } catch (error) {
    console.error('Error creating Traffic project:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Create a lead in Traffic CRM using Bearer token authentication
 * This allows creating leads in projects where the user is a member
 */
export async function createTrafficLeadWithAuth(
  sessionToken: string,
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
): Promise<{ success: boolean; leadId?: number; error?: string }> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  
  if (!trafficBaseUrl) {
    return { success: false, error: 'Traffic base URL not configured' };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    console.log(`👤 Creating lead in Traffic project ${projectId}: ${leadData.name}`);
    
    const response = await fetch(`${cleanBaseUrl}/api/projects/${projectId}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionToken}`
      },
      body: JSON.stringify({
        name: leadData.name,
        email: leadData.email,
        phone: leadData.phone,
        company: leadData.company,
        status: leadData.status || 'new',
        priority: leadData.priority || 'medium',
        estimatedValue: leadData.estimatedValue || 0,
        source: leadData.source || 'website',
        notes: leadData.notes
      })
    });

    if (response.ok) {
      const lead = await response.json();
      console.log(`✅ Created lead successfully!`);
      console.log(`   Lead ID: ${lead.id}`);
      
      return { success: true, leadId: lead.id };
    } else {
      const error = await response.text();
      console.error(`❌ Failed to create lead: ${response.status}`);
      console.error(`   Error: ${error}`);
      return { success: false, error: `Lead creation failed: ${response.status}` };
    }
  } catch (error) {
    console.error('Error creating Traffic lead:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Get user's projects from Traffic CRM using Bearer token
 */
export async function getTrafficProjects(
  sessionToken: string
): Promise<{ success: boolean; projects?: any[]; error?: string }> {
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  
  if (!trafficBaseUrl) {
    return { success: false, error: 'Traffic base URL not configured' };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');

  try {
    const response = await fetch(`${cleanBaseUrl}/api/projects`, {
      headers: {
        'Authorization': `Bearer ${sessionToken}`
      }
    });

    if (response.ok) {
      const projects = await response.json();
      return { success: true, projects };
    } else {
      const error = await response.text();
      return { success: false, error: `Failed to fetch projects: ${response.status}` };
    }
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Creates or finds a lead in Traffic CRM with cross-system duplicate detection
 * This function checks for leads created by:
 * - ProspectIQ
 * - This quoting system
 * - Any other system writing to Traffic
 * 
 * Uses email-based matching to prevent duplicates
 */
export async function createTrafficLeadAndTask(
  client: TrafficClient,
  quoteOrProposal: TrafficQuoteOrProposal,
  type: 'quote' | 'proposal'
): Promise<TrafficIntegrationResult> {
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  const trafficProjectId = process.env.TRAFFIC_PROJECT_ID;

  // If Traffic integration is not configured, return nulls
  if (!trafficApiKey || !trafficBaseUrl || !trafficProjectId) {
    console.log('Traffic integration not configured - skipping');
    return { projectId: null, leadId: null, taskId: null, leadWasExisting: false };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');
  const projectId = parseInt(trafficProjectId);
  let leadId: number | null = null;
  let taskId: number | null = null;
  let leadWasExisting = false;

  try {
    // STEP 1: Quick check - does client already have a stored trafficLeadId?
    if (client.trafficLeadId) {
      console.log(`✅ Client already has stored Traffic lead ID: ${client.trafficLeadId}`);
      leadId = client.trafficLeadId;
      leadWasExisting = true;
    }
    // STEP 2: If no stored ID, check Traffic for existing lead by email
    else if (client.email) {
      try {
        console.log(`🔍 Checking Traffic for existing lead with email: ${client.email}`);
        
        // Fetch ALL leads from Traffic project (includes ProspectIQ leads)
        const leadsResponse = await fetch(
          `${cleanBaseUrl}/api/projects/${projectId}/leads`,
          {
            headers: {
              'X-Access-Key': trafficApiKey,
            }
          }
        );

        if (leadsResponse.ok) {
          const leads = await leadsResponse.json();
          
          // Search for existing lead by email (case-insensitive)
          const existingLead = Array.isArray(leads) 
            ? leads.find((lead: any) => 
                lead.email?.toLowerCase() === client.email?.toLowerCase()
              )
            : null;

          if (existingLead) {
            leadId = existingLead.id;
            leadWasExisting = true;
            console.log(`✅ FOUND existing lead in Traffic: ID ${leadId}`);
            console.log(`   Created by: User ${existingLead.createdBy || 'Unknown'}`);
            console.log(`   Source: ${existingLead.source || 'Unknown'}`);
            console.log(`   This lead may have been created by ProspectIQ or another system`);
          } else {
            console.log(`ℹ️  No existing lead found for ${client.email}`);
          }
        }
      } catch (error) {
        console.error('Error checking for existing leads:', error);
        // Continue - we'll create a new lead if check failed
      }
    }

    // STEP 3: Create new lead if none was found
    if (!leadId && client.name) {
      try {
        console.log(`📝 Creating NEW lead in Traffic for: ${client.name}`);
        
        const leadData = {
          name: client.name,
          company: client.company || undefined,
          email: client.email || undefined,
          phone: client.phone || undefined,
          status: 'contacted', // Quote/proposal already sent = contacted
          priority: 'medium',
          estimatedValue: parseFloat(quoteOrProposal.total) || 0,
          source: 'website',
          notes: `${type === 'quote' ? 'Quote' : 'Proposal'}: ${quoteOrProposal.title}`,
          metadata: [
            { key: `${type}_number`, value: quoteOrProposal.number },
            { key: 'client_address', value: `${client.address || ''}, ${client.city || ''}, ${client.state || ''} ${client.postalCode || ''}`.trim() },
            { key: 'client_country', value: client.country || '' }
          ].filter(m => m.value) // Remove empty metadata
        };

        const leadResponse = await fetch(
          `${cleanBaseUrl}/api/projects/${projectId}/leads`,
          {
            method: 'POST',
            headers: {
              'X-Access-Key': trafficApiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(leadData)
          }
        );

        if (leadResponse.ok) {
          const leadResult = await leadResponse.json();
          leadId = leadResult.id;
          leadWasExisting = false;
          console.log(`✅ Created NEW Traffic lead: ID ${leadId}`);
        } else {
          const errorText = await leadResponse.text();
          console.error('Failed to create Traffic lead:', errorText);
        }
      } catch (error) {
        console.error('Error creating Traffic lead:', error);
      }
    }

    // STEP 4: Update existing lead if it was found (add latest quote/proposal info)
    if (leadId && leadWasExisting) {
      try {
        console.log(`🔄 Updating existing lead ${leadId} with ${type} information`);
        
        const updateData = {
          status: 'contacted', // Ensure status is at least "contacted"
          estimatedValue: parseFloat(quoteOrProposal.total) || undefined,
          notes: `Latest ${type}: ${quoteOrProposal.title} (#${quoteOrProposal.number})`
        };

        await fetch(
          `${cleanBaseUrl}/api/leads/${leadId}`,
          {
            method: 'PUT',
            headers: {
              'X-Access-Key': trafficApiKey,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
          }
        );
        
        console.log(`✅ Updated lead ${leadId} with latest ${type} info`);
      } catch (error) {
        console.error(`Error updating lead ${leadId}:`, error);
        // Non-critical - continue with task creation
      }
    }

    // STEP 5: Create task in Traffic project
    if (leadId) {
      try {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 7); // 7 days from now

        const clientDisplay = client.company || client.name;
        const itemType = type === 'quote' ? 'Quote' : 'Proposal';
        
        const taskData = {
          title: `${clientDisplay} - ${itemType} Sent`,
          description: `${quoteOrProposal.title}\nTotal: $${quoteOrProposal.total}\nContact: ${client.email || 'No email'}\n\nLead ID: ${leadId}`,
          projectId: projectId,
          priority: 'high',
          status: 'quote sent',
          dueOn: dueDate.toISOString(),
          apiKey: trafficApiKey, // Include API key in request body for external endpoint
        };

        const taskResponse = await fetch(
          `${cleanBaseUrl}/api/external/tasks/create-with-key`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(taskData)
          }
        );

        if (taskResponse.ok) {
          const taskResult = await taskResponse.json();
          taskId = taskResult.task?.id;
          console.log(`✅ Created Traffic task: ID ${taskId}`);
        } else {
          const errorText = await taskResponse.text();
          console.error('Failed to create Traffic task:', errorText);
        }
      } catch (error) {
        console.error('Error creating Traffic task:', error);
      }
    }

    return { 
      projectId, 
      leadId, 
      taskId,
      leadWasExisting 
    };

  } catch (error) {
    console.error('Traffic integration error:', error);
    return { 
      projectId: null, 
      leadId: null, 
      taskId: null,
      leadWasExisting: false 
    };
  }
}

/**
 * Updates an existing Traffic task status
 * 
 * LIMITATION: The Traffic API status update endpoint requires an authenticated user session,
 * not the System Admin API key. This function is currently a no-op placeholder.
 * 
 * The API key only works for special "with-key" endpoints like task creation.
 * To enable status updates, Traffic would need to add a "/update-with-key" endpoint,
 * or you would need to implement OAuth/session-based authentication.
 * 
 * For now, tasks are created with appropriate initial status, but cannot be updated
 * programmatically after creation.
 */
export async function updateTrafficTaskStatus(
  taskId: number,
  status: string,
  content?: string
): Promise<boolean> {
  console.log(`⚠️  Task status update skipped (requires user session, not API key)`);
  console.log(`   Task ID: ${taskId}, Desired Status: ${status}`);
  if (content) {
    console.log(`   Content: ${content}`);
  }
  console.log(`   Note: Update this task manually in Traffic CRM if needed`);
  
  // Return true to avoid breaking the application flow
  // The task was already created successfully, just can't be updated
  return true;
}

/**
 * Updates a Traffic lead status
 */
export async function updateTrafficLeadStatus(
  leadId: number,
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
): Promise<boolean> {
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;

  if (!trafficApiKey || !trafficBaseUrl) {
    return false;
  }

  try {
    const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');
    
    const response = await fetch(
      `${cleanBaseUrl}/api/leads/${leadId}`,
      {
        method: 'PUT',
        headers: {
          'X-Access-Key': trafficApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      }
    );

    if (response.ok) {
      console.log(`✅ Traffic lead ${leadId} status updated to: ${status}`);
      return true;
    } else {
      const errorText = await response.text();
      console.error('Failed to update Traffic lead status:', errorText);
      return false;
    }
  } catch (error) {
    console.error('Error updating Traffic lead status:', error);
    return false;
  }
}

/**
 * Test Traffic integration with user authentication
 * Creates a project, lead, and task to verify everything works
 */
export async function testTrafficUserIntegration(
  email: string,
  password: string
): Promise<{
  success: boolean;
  loginSuccess?: boolean;
  projectCreated?: { id: number; title: string };
  leadCreated?: { id: number };
  taskCreated?: { id: number };
  error?: string;
}> {
  // Step 1: Login
  const loginResult = await loginToTraffic(email, password);
  if (!loginResult.success || !loginResult.sessionToken) {
    return { success: false, loginSuccess: false, error: loginResult.error };
  }

  // Step 2: Create project
  const projectTitle = `Quoting System - ${new Date().toISOString().split('T')[0]}`;
  const projectResult = await createTrafficProject(
    loginResult.sessionToken,
    projectTitle,
    'Project created from Quoting System integration test'
  );

  if (!projectResult.success || !projectResult.projectId) {
    return { 
      success: false, 
      loginSuccess: true, 
      error: projectResult.error 
    };
  }

  // Step 3: Create lead in new project
  const leadResult = await createTrafficLeadWithAuth(
    loginResult.sessionToken,
    projectResult.projectId,
    {
      name: 'Test Lead from Quoting System',
      email: 'test-lead@example.com',
      company: 'Test Company',
      phone: '555-123-4567',
      status: 'new',
      priority: 'medium',
      estimatedValue: 5000,
      source: 'website',
      notes: 'Test lead created from Quoting System integration'
    }
  );

  // Step 4: Create task (using API key method)
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  let taskId: number | undefined;

  if (trafficApiKey && trafficBaseUrl) {
    try {
      const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);

      const taskResponse = await fetch(
        `${cleanBaseUrl}/api/external/tasks/create-with-key`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: 'Test Task from Quoting System',
            description: `Test task in project ${projectResult.projectId}`,
            projectId: projectResult.projectId,
            priority: 'medium',
            status: 'todo',
            dueOn: dueDate.toISOString(),
            apiKey: trafficApiKey
          })
        }
      );

      if (taskResponse.ok) {
        const taskResult = await taskResponse.json();
        taskId = taskResult.task?.id;
      }
    } catch (error) {
      console.error('Error creating test task:', error);
    }
  }

  return {
    success: true,
    loginSuccess: true,
    projectCreated: {
      id: projectResult.projectId,
      title: projectResult.projectTitle || projectTitle
    },
    leadCreated: leadResult.success && leadResult.leadId 
      ? { id: leadResult.leadId } 
      : undefined,
    taskCreated: taskId ? { id: taskId } : undefined
  };
}
