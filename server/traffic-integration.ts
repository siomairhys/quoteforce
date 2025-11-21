/**
 * Traffic CRM Integration Helper
 * Handles lead management with cross-system duplicate detection
 * Detects and reuses leads created by ProspectIQ or any other system
 */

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
  leadWasExisting: boolean; // True if lead already existed (created by ProspectIQ or previous quote)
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
 */
export async function updateTrafficTaskStatus(
  taskId: number,
  status: string,
  content?: string
): Promise<boolean> {
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;

  if (!trafficApiKey || !trafficBaseUrl) {
    return false;
  }

  try {
    const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');
    
    // Task status update requires Bearer auth + form-data format
    const formData = new URLSearchParams();
    formData.append('status', status);
    if (content) {
      formData.append('content', content);
    }

    const response = await fetch(
      `${cleanBaseUrl}/api/external/tasks/${taskId}/status`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${trafficApiKey}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData.toString()
      }
    );

    if (response.ok) {
      console.log(`✅ Traffic task ${taskId} status updated to: ${status}`);
      return true;
    } else {
      const errorText = await response.text();
      console.error('Failed to update Traffic task status:', errorText);
      return false;
    }
  } catch (error) {
    console.error('Error updating Traffic task status:', error);
    return false;
  }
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
