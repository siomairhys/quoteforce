/**
 * Traffic CRM Integration Helper
 * Handles project creation, lead management, and task creation in Traffic CRM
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
}

/**
 * Creates or finds a Traffic project for the client's company,
 * creates a lead if it doesn't exist, and creates a task
 */
export async function createTrafficProjectLeadAndTask(
  client: TrafficClient,
  quoteOrProposal: TrafficQuoteOrProposal,
  type: 'quote' | 'proposal'
): Promise<TrafficIntegrationResult> {
  const trafficApiKey = process.env.TRAFFIC_API_KEY;
  const trafficBaseUrl = process.env.TRAFFIC_BASE_URL;
  const trafficProjectId = process.env.TRAFFIC_PROJECT_ID;

  // If Traffic integration is not configured, return nulls
  if (!trafficApiKey || !trafficBaseUrl || !trafficProjectId) {
    console.log('Traffic integration not configured');
    return { projectId: null, leadId: null, taskId: null };
  }

  const cleanBaseUrl = trafficBaseUrl.replace(/\/$/, '');
  let projectId = parseInt(trafficProjectId);
  let leadId: number | null = null;
  let taskId: number | null = null;

  try {
    // STEP 1: Create or find Traffic project for this company
    // Use the TRAFFIC_PROJECT_ID from environment as the main project
    // (This assumes all leads go to one main project; modify if needed)
    
    // STEP 2: Check if lead already exists by email
    if (client.email) {
      try {
        const leadsResponse = await fetch(
          `${cleanBaseUrl}/api/projects/${projectId}/leads`,
          {
            headers: {
              'Authorization': `Bearer ${trafficApiKey}`,
            }
          }
        );

        if (leadsResponse.ok) {
          const leads = await leadsResponse.json();
          const existingLead = Array.isArray(leads) 
            ? leads.find((lead: any) => lead.email === client.email)
            : null;

          if (existingLead) {
            leadId = existingLead.id;
            console.log('Found existing Traffic lead:', leadId);
          }
        }
      } catch (error) {
        console.error('Error checking for existing leads:', error);
      }
    }

    // STEP 3: Create lead if it doesn't exist
    if (!leadId && client.name) {
      try {
        const leadData = {
          name: client.name,
          company: client.company || undefined,
          email: client.email || undefined,
          phone: client.phone || undefined,
          status: 'contacted', // Quote/proposal already sent
          priority: 'medium',
          estimatedValue: parseFloat(quoteOrProposal.total) || 0,
          source: 'website',
          notes: `${type === 'quote' ? 'Quote' : 'Proposal'}: ${quoteOrProposal.title}`,
          metadata: [
            { key: 'quote_number', value: quoteOrProposal.number },
            { key: 'client_address', value: `${client.address || ''}, ${client.city || ''}, ${client.state || ''} ${client.postalCode || ''}`.trim() },
            { key: 'client_country', value: client.country || '' }
          ].filter(m => m.value) // Remove empty metadata
        };

        const leadResponse = await fetch(
          `${cleanBaseUrl}/api/projects/${projectId}/leads`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${trafficApiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(leadData)
          }
        );

        if (leadResponse.ok) {
          const leadResult = await leadResponse.json();
          leadId = leadResult.id;
          console.log('Created Traffic lead:', leadId);
        } else {
          const errorText = await leadResponse.text();
          console.error('Failed to create Traffic lead:', errorText);
        }
      } catch (error) {
        console.error('Error creating Traffic lead:', error);
      }
    }

    // STEP 4: Create task in the project
    try {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7); // 7 days from now

      const clientDisplay = client.company || client.name;
      const itemType = type === 'quote' ? 'Quote' : 'Proposal';
      
      const taskData = {
        title: `${clientDisplay} - ${itemType} Sent`,
        description: `${quoteOrProposal.title}\nTotal: $${quoteOrProposal.total}\nAwaiting client signature`,
        projectId: projectId,
        priority: 'high',
        status: 'quote sent',
        dueOn: dueDate.toISOString(),
      };

      const taskResponse = await fetch(
        `${cleanBaseUrl}/api/external/tasks/create-with-key`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${trafficApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(taskData)
        }
      );

      if (taskResponse.ok) {
        const taskResult = await taskResponse.json();
        taskId = taskResult.task?.id;
        console.log('Created Traffic task:', taskId);
      } else {
        const errorText = await taskResponse.text();
        console.error('Failed to create Traffic task:', errorText);
      }
    } catch (error) {
      console.error('Error creating Traffic task:', error);
    }

    return { projectId, leadId, taskId };

  } catch (error) {
    console.error('Traffic integration error:', error);
    return { projectId: null, leadId: null, taskId: null };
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
      console.log(`Traffic task ${taskId} status updated to ${status}`);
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
          'Authorization': `Bearer ${trafficApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      }
    );

    if (response.ok) {
      console.log(`Traffic lead ${leadId} status updated to ${status}`);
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
