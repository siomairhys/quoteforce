import { type User, type InsertUser, type Company, type InsertCompany, type Client, type InsertClient, type Lead, type InsertLead, type LeadMetadata, type InsertLeadMetadata, type Quote, type InsertQuote, type Proposal, type InsertProposal, type ProposalWithDetails, type InsertLineItem, type QuoteWithDetails, type LineItem, type ProposalLineItem, type InsertProposalLineItem, type Subscription, type InsertSubscription, type SubscriptionTier, type InsertSubscriptionTier, type Notification, type InsertNotification, type ProposalTemplate, type InsertProposalTemplate, type SystemSettings, type QuoteFormField, type InsertQuoteFormField, type QuoteFormResponse, type InsertQuoteFormResponse, type PaymentSettings, type InsertPaymentSettings, users, companies, clients, leads, leadMetadata, quotes, proposals, proposalLineItems, lineItems, pricingRules, apiKeys, paymentSettings, subscriptions, subscriptionTiers, notifications, proposalTemplates, systemSettings, quoteFormFields, quoteFormResponses } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { db } from "./db";
import { randomUUID } from "crypto";
import { nanoid } from "nanoid";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  deleteUser(id: string): Promise<boolean>;
  promoteToAdmin(userId: string): Promise<any>;
  getAllUsers(): Promise<User[]>;

  // Companies
  getCompanyByUserId(userId: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: Partial<Company>, userId: string): Promise<Company | undefined>;
  uploadCompanyLogo(userId: string, logoData: string): Promise<Company | undefined>;

  // Clients
  getClientsByUserId(userId: string): Promise<Client[]>;
  getClient(id: string, userId: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<Client>, userId: string): Promise<Client | undefined>;
  deleteClient(id: string, userId: string): Promise<boolean>;

  // Leads
  getLeadsByUserId(userId: string): Promise<Lead[]>;
  getLead(id: string, userId: string): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: string, lead: Partial<Lead>, userId: string): Promise<Lead | undefined>;
  deleteLead(id: string, userId: string): Promise<boolean>;
  convertLeadToClient(leadId: string, userId: string): Promise<Client | undefined>;
  getLeadMetadata(leadId: string): Promise<LeadMetadata[]>;
  createLeadMetadata(metadata: InsertLeadMetadata): Promise<LeadMetadata>;
  deleteLeadMetadata(id: string): Promise<boolean>;

  // Quotes
  getQuotesByUserId(userId: string): Promise<QuoteWithDetails[]>;
  getQuote(id: string, userId: string): Promise<QuoteWithDetails | undefined>;
  getQuoteByNumber(number: string): Promise<QuoteWithDetails | undefined>;
  getQuoteByToken(token: string): Promise<QuoteWithDetails | undefined>;
  createQuote(quote: InsertQuote): Promise<Quote>;
  updateQuote(id: string, quote: Partial<Quote>, userId: string): Promise<Quote | undefined>;
  deleteQuote(id: string, userId: string): Promise<boolean>;
  getNextQuoteNumber(userId: string, clientId: string): Promise<string>;
  getAllQuotes(): Promise<QuoteWithDetails[]>;
  updateQuoteStatus(id: string, status: string): Promise<QuoteWithDetails | null>;

  // Proposals
  getProposalsByUserId(userId: string): Promise<ProposalWithDetails[]>;
  getProposal(id: string, userId: string): Promise<ProposalWithDetails | undefined>;
  getProposalByNumber(number: string): Promise<ProposalWithDetails | undefined>;
  getProposalByToken(token: string): Promise<ProposalWithDetails | undefined>;
  createProposal(proposal: InsertProposal): Promise<Proposal>;
  updateProposal(id: string, proposal: Partial<Proposal>, userId: string): Promise<Proposal | undefined>;
  deleteProposal(id: string, userId: string): Promise<boolean>;
  getNextProposalNumber(userId: string, clientId: string): Promise<string>;
  getAllProposals(): Promise<ProposalWithDetails[]>;
  updateProposalStatus(id: string, status: string): Promise<ProposalWithDetails | null>;
  generateQuoteSigningToken(quoteId: string, userId: string): Promise<string>;
  generateQuotePaymentToken(quoteId: string, userId: string): Promise<string>;
  getQuoteBySigningToken(token: string): Promise<QuoteWithDetails | undefined>;
  getQuoteByPaymentToken(token: string): Promise<QuoteWithDetails | undefined>;
  submitQuoteSignature(token: string, signatureData: { clientSignature: string }): Promise<boolean>;
  markQuoteAsPaid(token: string): Promise<boolean>;
  
  generateProposalSigningToken(proposalId: string, userId: string): Promise<string>;
  getProposalBySigningToken(token: string): Promise<ProposalWithDetails | undefined>;
  submitProposalSignature(token: string, signatureData: { clientName: string; clientTitle: string; clientDate: string; clientSignature: string }): Promise<boolean>;

  // Quote/Proposal Conversion
  generateProposalFromQuote(quoteId: string, userId: string): Promise<Proposal>;
  generateQuoteFromProposal(proposalId: string, userId: string): Promise<Quote>;

  // Line Items
  getLineItemsByQuoteId(quoteId: string, userId: string): Promise<LineItem[]>;
  createLineItem(lineItem: InsertLineItem, userId: string): Promise<LineItem>;
  updateLineItem(id: string, lineItem: Partial<LineItem>, userId: string): Promise<LineItem | undefined>;
  deleteLineItem(id: string, userId: string): Promise<boolean>;
  deleteLineItemsByQuoteId(quoteId: string, userId: string): Promise<boolean>;
  
  // Proposal Line Items
  getProposalLineItems(proposalId: string, userId: string): Promise<ProposalLineItem[]>;
  createProposalLineItem(lineItem: InsertProposalLineItem, userId: string): Promise<ProposalLineItem>;
  updateProposalLineItem(id: string, lineItem: Partial<ProposalLineItem>, userId: string): Promise<ProposalLineItem | undefined>;
  deleteProposalLineItem(id: string, userId: string): Promise<boolean>;
  deleteProposalLineItemsByProposalId(proposalId: string, userId: string): Promise<boolean>;

  // Pricing Rules
  getPricingRules(): Promise<any[]>;
  createPricingRule(data: any): Promise<any>;
  updatePricingRule(id: string, data: any): Promise<any>;

  // API Keys
  createApiKey(data: any): Promise<any>;
  getApiKeysByUserId(userId: string): Promise<any[]>;
  getApiKeyByKey(key: string): Promise<any | undefined>;
  updateApiKeyLastUsed(keyId: string): Promise<void>;
  deleteApiKey(id: string, userId: string): Promise<boolean>;

  // Payment Settings
  getPaymentSettings(userId: string): Promise<any | undefined>;
  updatePaymentSettings(userId: string, settings: { 
    stripeEnabled?: boolean; 
    stripeSecretKey?: string | null;
    stripePublishableKey?: string | null;
    quickbooksEnabled?: boolean;
    quickbooksClientId?: string | null;
    quickbooksClientSecret?: string | null;
    quickbooksAccessToken?: string | null;
    quickbooksRefreshToken?: string | null;
    quickbooksRealmId?: string | null;
    quickbooksTokenExpiresAt?: Date | null;
    quickbooksDefaultItemId?: string | null;
    quickbooksIncomeAccountId?: string | null;
    paypalEnabled?: boolean;
    paypalClientId?: string | null;
    paypalClientSecret?: string | null;
  }): Promise<any>;

  // Subscriptions
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  getSubscriptionsByUserId(userId: string): Promise<Subscription[]>;
  getSubscriptionByPaymentIntentId(paymentIntentId: string): Promise<Subscription | undefined>;
  updateUser(userId: string, updates: Partial<User>): Promise<User | undefined>;

  // Notifications
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotificationsByUserId(userId: string): Promise<Notification[]>;
  markNotificationAsRead(id: string, userId: string): Promise<Notification | undefined>;
  toggleNotificationPin(id: string, userId: string): Promise<Notification | undefined>;
  deleteNotification(id: string, userId: string): Promise<boolean>;

  // Proposal Templates
  createProposalTemplate(template: InsertProposalTemplate): Promise<ProposalTemplate>;
  getProposalTemplatesByUserId(userId: string): Promise<ProposalTemplate[]>;
  getProposalTemplate(id: string, userId: string): Promise<ProposalTemplate | undefined>;
  getDefaultProposalTemplate(userId: string): Promise<ProposalTemplate | undefined>;
  updateProposalTemplate(id: string, template: Partial<ProposalTemplate>, userId: string): Promise<ProposalTemplate | undefined>;
  deleteProposalTemplate(id: string, userId: string): Promise<boolean>;
  cloneProposalTemplate(id: string, userId: string): Promise<ProposalTemplate | undefined>;

  // Quote Templates
  createQuoteTemplate(template: any): Promise<any>;
  getQuoteTemplatesByUserId(userId: string): Promise<any[]>;

  // System Settings
  getSystemSetting(key: string): Promise<SystemSettings | undefined>;
  updateSystemSetting(key: string, value: string, updatedBy: string): Promise<SystemSettings | undefined>;

  // Subscription Tiers Pricing Configuration
  getAllSubscriptionTiers(): Promise<SubscriptionTier[]>;
  getSubscriptionTier(tier: string): Promise<SubscriptionTier | undefined>;
  updateSubscriptionTier(tier: string, data: Partial<InsertSubscriptionTier>): Promise<SubscriptionTier | undefined>;
  createSubscriptionTier(data: InsertSubscriptionTier): Promise<SubscriptionTier>;

  // E-Signature Form Fields (for quotes - legacy, proposals use different system)
  getQuoteFormFields(quoteId: string): Promise<QuoteFormField[]>;
  createQuoteFormField(field: InsertQuoteFormField): Promise<QuoteFormField>;
  deleteQuoteFormField(id: string): Promise<boolean>;
  getQuoteFormResponses(quoteId: string): Promise<QuoteFormResponse[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async deleteUser(id: string): Promise<boolean> {
    try {
      await db.delete(users).where(eq(users.id, id));
      return true;
    } catch (error) {
      console.error("Error deleting user:", error);
      return false;
    }
  }

  async promoteToAdmin(userId: string): Promise<any> {
    try {
      await db
        .update(users)
        .set({ role: "admin" })
        .where(eq(users.id, userId));

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      return user;
    } catch (error) {
      console.error("Error promoting user to admin:", error);
      return null;
    }
  }

  async getAllUsers(): Promise<User[]> {
    try {
      const allUsers = await db.select().from(users);
      return allUsers;
    } catch (error) {
      console.error("Error fetching all users:", error);
      return [];
    }
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<User | undefined> {
    try {
      const [updatedUser] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, userId))
        .returning();
      return updatedUser || undefined;
    } catch (error) {
      console.error("Error updating user:", error);
      return undefined;
    }
  }


  // Companies
  async getCompanyByUserId(userId: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.userId, userId));
    return company || undefined;
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const [company] = await db.insert(companies).values(insertCompany).returning();
    return company;
  }

  async updateCompany(id: string, updates: Partial<Company>, userId: string): Promise<Company | undefined> {
    const [updated] = await db.update(companies).set(updates).where(and(eq(companies.id, id), eq(companies.userId, userId))).returning();
    return updated || undefined;
  }

  async uploadCompanyLogo(userId: string, logoData: string): Promise<Company | undefined> {
    const company = await this.getCompanyByUserId(userId);
    if (!company) {
      throw new Error("Company not found");
    }

    const [updated] = await db.update(companies).set({ logo: logoData }).where(and(eq(companies.id, company.id), eq(companies.userId, userId))).returning();
    return updated || undefined;
  }

  // Clients
  async getClientsByUserId(userId: string): Promise<Client[]> {
    return await db.select().from(clients).where(eq(clients.userId, userId));
  }

  async getClient(id: string, userId: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(and(eq(clients.id, id), eq(clients.userId, userId)));
    return client || undefined;
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const [client] = await db.insert(clients).values(insertClient).returning();
    return client;
  }

  async updateClient(id: string, updates: Partial<Client>, userId: string): Promise<Client | undefined> {
    const [updated] = await db.update(clients).set(updates).where(and(eq(clients.id, id), eq(clients.userId, userId))).returning();
    return updated || undefined;
  }

  async deleteClient(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(clients).where(and(eq(clients.id, id), eq(clients.userId, userId)));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Leads
  async getLeadsByUserId(userId: string): Promise<Lead[]> {
    return await db.select().from(leads).where(eq(leads.userId, userId)).orderBy(desc(leads.createdAt));
  }

  async getLead(id: string, userId: string): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(and(eq(leads.id, id), eq(leads.userId, userId)));
    return lead || undefined;
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    const [lead] = await db.insert(leads).values(insertLead).returning();
    return lead;
  }

  async updateLead(id: string, updates: Partial<Lead>, userId: string): Promise<Lead | undefined> {
    const updatedData = { ...updates, updatedAt: new Date() };
    const [updated] = await db.update(leads).set(updatedData).where(and(eq(leads.id, id), eq(leads.userId, userId))).returning();
    return updated || undefined;
  }

  async deleteLead(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(leads).where(and(eq(leads.id, id), eq(leads.userId, userId)));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async convertLeadToClient(leadId: string, userId: string): Promise<Client | undefined> {
    const lead = await this.getLead(leadId, userId);
    if (!lead) {
      return undefined;
    }

    const clientData: InsertClient = {
      userId: lead.userId,
      name: lead.name,
      email: lead.email || '',
      phone: lead.phone || '',
      company: lead.company || '',
      address: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'Philippines',
    };

    const client = await this.createClient(clientData);
    
    if (client) {
      await this.updateLead(leadId, { status: 'won' }, userId);
    }

    return client;
  }

  async getLeadMetadata(leadId: string): Promise<LeadMetadata[]> {
    return await db.select().from(leadMetadata).where(eq(leadMetadata.leadId, leadId));
  }

  async createLeadMetadata(insertMetadata: InsertLeadMetadata): Promise<LeadMetadata> {
    const [metadata] = await db.insert(leadMetadata).values(insertMetadata).returning();
    return metadata;
  }

  async deleteLeadMetadata(id: string): Promise<boolean> {
    const result = await db.delete(leadMetadata).where(eq(leadMetadata.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Quotes
  async getQuotesByUserId(userId: string): Promise<QuoteWithDetails[]> {
    const quotesWithClients = await db
      .select({
        quote: quotes,
        client: clients
      })
      .from(quotes)
      .innerJoin(clients, eq(quotes.clientId, clients.id))
      .where(eq(quotes.userId, userId))
      .orderBy(desc(quotes.createdAt));

    // Fetch company provider signature data once
    const company = await this.getCompanyByUserId(userId);

    const quotesWithDetails: QuoteWithDetails[] = [];
    for (const { quote, client } of quotesWithClients) {
      const quoteLineItems = await db
        .select()
        .from(lineItems)
        .where(eq(lineItems.quoteId, quote.id))
        .orderBy(lineItems.sortOrder);

      quotesWithDetails.push({
        ...quote,
        client,
        lineItems: quoteLineItems,
        providerSignature: company?.providerSignature || null,
        providerSignatureName: company?.providerSignatureName || null,
        providerSignatureTitle: company?.providerSignatureTitle || null,
      });
    }

    return quotesWithDetails;
  }

  async getQuote(id: string, userId: string): Promise<QuoteWithDetails | undefined> {
    const [result] = await db
      .select({
        quote: quotes,
        client: clients
      })
      .from(quotes)
      .innerJoin(clients, eq(quotes.clientId, clients.id))
      .where(and(eq(quotes.id, id), eq(quotes.userId, userId)));

    if (!result) return undefined;

    const quoteLineItems = await db
      .select()
      .from(lineItems)
      .where(eq(lineItems.quoteId, id))
      .orderBy(lineItems.sortOrder);

    // Fetch company provider signature data
    const company = await this.getCompanyByUserId(userId);

    return {
      ...result.quote,
      client: result.client,
      lineItems: quoteLineItems,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async getQuoteByNumber(number: string): Promise<QuoteWithDetails | undefined> {
    const [result] = await db
      .select({
        quote: quotes,
        client: clients
      })
      .from(quotes)
      .innerJoin(clients, eq(quotes.clientId, clients.id))
      .where(eq(quotes.number, number));

    if (!result) return undefined;

    const quoteLineItems = await db
      .select()
      .from(lineItems)
      .where(eq(lineItems.quoteId, result.quote.id))
      .orderBy(lineItems.sortOrder);

    return {
      ...result.quote,
      client: result.client,
      lineItems: quoteLineItems
    };
  }

  async getQuoteByToken(token: string): Promise<QuoteWithDetails | undefined> {
    const [result] = await db
      .select({
        quote: quotes,
        client: clients
      })
      .from(quotes)
      .innerJoin(clients, eq(quotes.clientId, clients.id))
      .where(eq(quotes.publicToken, token));

    if (!result) return undefined;

    const quoteLineItems = await db
      .select()
      .from(lineItems)
      .where(eq(lineItems.quoteId, result.quote.id))
      .orderBy(lineItems.sortOrder);

    // Fetch company provider signature data
    const company = await this.getCompanyByUserId(result.quote.userId);

    return {
      ...result.quote,
      client: result.client,
      lineItems: quoteLineItems,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async createQuote(insertQuote: InsertQuote): Promise<Quote> {
    // Validate clientId belongs to user
    const client = await this.getClient(insertQuote.clientId, insertQuote.userId);
    if (!client) {
      throw new Error("Client not found or does not belong to user");
    }

    const [quote] = await db.insert(quotes).values(insertQuote).returning();
    return quote;
  }

  async updateQuote(id: string, updates: Partial<Quote>, userId: string): Promise<Quote | undefined> {
    // Validate clientId belongs to user if it's being updated
    if (updates.clientId) {
      const client = await this.getClient(updates.clientId, userId);
      if (!client) {
        throw new Error("Client not found or does not belong to user");
      }
    }

    const [updated] = await db.update(quotes).set({
      ...updates,
      updatedAt: new Date()
    }).where(and(eq(quotes.id, id), eq(quotes.userId, userId))).returning();
    return updated || undefined;
  }

  async deleteQuote(id: string, userId: string): Promise<boolean> {
    // First verify quote ownership
    const quote = await this.getQuote(id, userId);
    if (!quote) {
      return false;
    }

    // Delete associated line items first
    await this.deleteLineItemsByQuoteId(id, userId);

    const result = await db.delete(quotes).where(and(eq(quotes.id, id), eq(quotes.userId, userId)));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getNextQuoteNumber(userId: string, clientId: string): Promise<string> {
    const year = new Date().getFullYear();
    // Get all quotes for this specific client
    const clientQuotes = await db
      .select({ number: quotes.number })
      .from(quotes)
      .where(and(eq(quotes.clientId, clientId), eq(quotes.userId, userId)));

    // Filter quotes for current year
    const yearQuotes = clientQuotes.filter(quote => quote.number.includes(`-${year}-`));
    const nextNumber = yearQuotes.length + 1;
    return `Q-${year}-${nextNumber.toString().padStart(3, '0')}`;
  }

  // Admin methods
  async getAllQuotes(): Promise<QuoteWithDetails[]> {
    try {
      const quotesWithClients = await db
        .select({
          quote: quotes,
          client: clients
        })
        .from(quotes)
        .innerJoin(clients, eq(quotes.clientId, clients.id))
        .orderBy(desc(quotes.createdAt));

      const quotesWithDetails: QuoteWithDetails[] = [];
      for (const { quote, client } of quotesWithClients) {
        const quoteLineItems = await db
          .select()
          .from(lineItems)
          .where(eq(lineItems.quoteId, quote.id))
          .orderBy(lineItems.sortOrder);

        quotesWithDetails.push({
          ...quote,
          client,
          lineItems: quoteLineItems
        });
      }

      return quotesWithDetails;
    } catch (error) {
      console.error("Error fetching all quotes:", error);
      return [];
    }
  }

  async updateQuoteStatus(id: string, status: string): Promise<QuoteWithDetails | null> {
    try {
      await db
        .update(quotes)
        .set({ status, updatedAt: new Date() })
        .where(eq(quotes.id, id));

      return this.getQuoteById(id);
    } catch (error) {
      console.error("Error updating quote status:", error);
      return null;
    }
  }

  private async getQuoteById(id: string): Promise<QuoteWithDetails | null> {
    try {
      const [result] = await db
        .select({
          quote: quotes,
          client: clients
        })
        .from(quotes)
        .innerJoin(clients, eq(quotes.clientId, clients.id))
        .where(eq(quotes.id, id));

      if (!result) return null;

      const quoteLineItems = await db
        .select()
        .from(lineItems)
        .where(eq(lineItems.quoteId, id))
        .orderBy(lineItems.sortOrder);

      return {
        ...result.quote,
        client: result.client,
        lineItems: quoteLineItems
      };
    } catch (error) {
      console.error("Error fetching quote by id:", error);
      return null;
    }
  }

  // Proposals - same functionality as quotes but separate table
  async getProposalsByUserId(userId: string): Promise<ProposalWithDetails[]> {
    const proposalsWithClients = await db
      .select({
        proposal: proposals,
        client: clients
      })
      .from(proposals)
      .innerJoin(clients, eq(proposals.clientId, clients.id))
      .where(eq(proposals.userId, userId))
      .orderBy(desc(proposals.createdAt));

    const proposalsWithDetails: ProposalWithDetails[] = [];
    for (const { proposal, client } of proposalsWithClients) {
      const items = await db
        .select()
        .from(proposalLineItems)
        .where(eq(proposalLineItems.proposalId, proposal.id))
        .orderBy(proposalLineItems.sortOrder);

      const company = await this.getCompanyByUserId(userId);

      proposalsWithDetails.push({
        ...proposal,
        client,
        lineItems: items,
        providerSignature: company?.providerSignature || null,
        providerSignatureName: company?.providerSignatureName || null,
        providerSignatureTitle: company?.providerSignatureTitle || null,
      });
    }

    return proposalsWithDetails;
  }

  async getProposal(id: string, userId: string): Promise<ProposalWithDetails | undefined> {
    const [result] = await db
      .select({
        proposal: proposals,
        client: clients
      })
      .from(proposals)
      .innerJoin(clients, eq(proposals.clientId, clients.id))
      .where(and(eq(proposals.id, id), eq(proposals.userId, userId)));

    if (!result) return undefined;

    const items = await db
      .select()
      .from(proposalLineItems)
      .where(eq(proposalLineItems.proposalId, id))
      .orderBy(proposalLineItems.sortOrder);

    const company = await this.getCompanyByUserId(userId);

    return {
      ...result.proposal,
      client: result.client,
      lineItems: items,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async getProposalByNumber(number: string): Promise<ProposalWithDetails | undefined> {
    const [result] = await db
      .select({
        proposal: proposals,
        client: clients
      })
      .from(proposals)
      .innerJoin(clients, eq(proposals.clientId, clients.id))
      .where(eq(proposals.number, number));

    if (!result) return undefined;

    const items = await db
      .select()
      .from(proposalLineItems)
      .where(eq(proposalLineItems.proposalId, result.proposal.id))
      .orderBy(proposalLineItems.sortOrder);

    const company = await this.getCompanyByUserId(result.proposal.userId);

    return {
      ...result.proposal,
      client: result.client,
      lineItems: items,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async getProposalByToken(token: string): Promise<ProposalWithDetails | undefined> {
    const [result] = await db
      .select({
        proposal: proposals,
        client: clients
      })
      .from(proposals)
      .innerJoin(clients, eq(proposals.clientId, clients.id))
      .where(eq(proposals.publicToken, token));

    if (!result) return undefined;

    const items = await db
      .select()
      .from(proposalLineItems)
      .where(eq(proposalLineItems.proposalId, result.proposal.id))
      .orderBy(proposalLineItems.sortOrder);

    const company = await this.getCompanyByUserId(result.proposal.userId);

    return {
      ...result.proposal,
      client: result.client,
      lineItems: items,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async createProposal(insertProposal: InsertProposal): Promise<Proposal> {
    const [proposal] = await db.insert(proposals).values(insertProposal).returning();
    return proposal;
  }

  async updateProposal(id: string, updates: Partial<Proposal>, userId: string): Promise<Proposal | undefined> {
    const [updated] = await db.update(proposals).set({
      ...updates,
      updatedAt: new Date()
    }).where(and(eq(proposals.id, id), eq(proposals.userId, userId))).returning();
    return updated || undefined;
  }

  async deleteProposal(id: string, userId: string): Promise<boolean> {
    const proposal = await this.getProposal(id, userId);
    if (!proposal) {
      return false;
    }

    await this.deleteProposalLineItemsByProposalId(id, userId);

    const result = await db.delete(proposals).where(and(eq(proposals.id, id), eq(proposals.userId, userId)));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getNextProposalNumber(userId: string, clientId: string): Promise<string> {
    const year = new Date().getFullYear();
    const clientProposals = await db
      .select({ number: proposals.number })
      .from(proposals)
      .where(and(eq(proposals.clientId, clientId), eq(proposals.userId, userId)));

    const yearProposals = clientProposals.filter(proposal => proposal.number.includes(`-${year}-`));
    const nextNumber = yearProposals.length + 1;
    return `P-${year}-${nextNumber.toString().padStart(3, '0')}`;
  }

  async getAllProposals(): Promise<ProposalWithDetails[]> {
    try {
      const proposalsWithClients = await db
        .select({
          proposal: proposals,
          client: clients
        })
        .from(proposals)
        .innerJoin(clients, eq(proposals.clientId, clients.id));

      const proposalsWithDetails: ProposalWithDetails[] = [];
      for (const { proposal, client } of proposalsWithClients) {
        const items = await db
          .select()
          .from(proposalLineItems)
          .where(eq(proposalLineItems.proposalId, proposal.id))
          .orderBy(proposalLineItems.sortOrder);

        proposalsWithDetails.push({
          ...proposal,
          client,
          lineItems: items
        });
      }

      return proposalsWithDetails;
    } catch (error) {
      console.error("Error fetching all proposals:", error);
      return [];
    }
  }

  async updateProposalStatus(id: string, status: string): Promise<ProposalWithDetails | null> {
    try {
      await db
        .update(proposals)
        .set({ status, updatedAt: new Date() })
        .where(eq(proposals.id, id));

      return this.getProposalById(id);
    } catch (error) {
      console.error("Error updating proposal status:", error);
      return null;
    }
  }

  async generateProposalSigningToken(proposalId: string, userId: string): Promise<string> {
    const token = nanoid(64);
    await db.update(proposals)
      .set({ signingToken: token })
      .where(and(eq(proposals.id, proposalId), eq(proposals.userId, userId)));
    return token;
  }

  async generateQuoteSigningToken(quoteId: string, userId: string): Promise<string> {
    const token = nanoid(64);
    await db.update(quotes)
      .set({ signingToken: token })
      .where(and(eq(quotes.id, quoteId), eq(quotes.userId, userId)));
    return token;
  }

  async generateQuotePaymentToken(quoteId: string, userId: string): Promise<string> {
    const token = nanoid(64);
    await db.update(quotes)
      .set({ paymentToken: token })
      .where(and(eq(quotes.id, quoteId), eq(quotes.userId, userId)));
    return token;
  }

  async getQuoteBySigningToken(token: string): Promise<QuoteWithDetails | undefined> {
    const [quote] = await db.select()
      .from(quotes)
      .where(eq(quotes.signingToken, token));
    
    if (!quote) return undefined;

    const [client] = await db.select().from(clients).where(eq(clients.id, quote.clientId));
    const items = await db.select().from(lineItems).where(eq(lineItems.quoteId, quote.id));

    return {
      ...quote,
      client,
      lineItems: items,
    };
  }

  async getQuoteByPaymentToken(token: string): Promise<QuoteWithDetails | undefined> {
    const [quote] = await db.select()
      .from(quotes)
      .where(eq(quotes.paymentToken, token));
    
    if (!quote) return undefined;

    const [client] = await db.select().from(clients).where(eq(clients.id, quote.clientId));
    const items = await db.select().from(lineItems).where(eq(lineItems.quoteId, quote.id));

    return {
      ...quote,
      client,
      lineItems: items,
    };
  }

  async submitQuoteSignature(token: string, signatureData: { clientSignature: string }): Promise<boolean> {
    try {
      const quote = await this.getQuoteBySigningToken(token);
      if (!quote || quote.signedAt) {
        return false;
      }

      // Keep status as 'pending' after signing - only becomes 'approved' after payment
      await db.update(quotes)
        .set({ 
          signedAt: new Date(),
        })
        .where(eq(quotes.signingToken, token));

      return true;
    } catch (error) {
      console.error("Error submitting quote signature:", error);
      return false;
    }
  }

  async markQuoteAsPaid(token: string): Promise<boolean> {
    try {
      const quote = await this.getQuoteByPaymentToken(token);
      if (!quote) {
        return false;
      }

      // Mark as paid with 'paid' status
      await db.update(quotes)
        .set({ 
          status: 'paid',
          paidAt: new Date(),
        })
        .where(eq(quotes.paymentToken, token));

      return true;
    } catch (error) {
      console.error("Error marking quote as paid:", error);
      return false;
    }
  }

  async getProposalBySigningToken(token: string): Promise<ProposalWithDetails | undefined> {
    const [proposal] = await db.select()
      .from(proposals)
      .where(eq(proposals.signingToken, token));
    
    if (!proposal) return undefined;

    const [client] = await db.select().from(clients).where(eq(clients.id, proposal.clientId));
    const items = await db.select().from(proposalLineItems).where(eq(proposalLineItems.proposalId, proposal.id));

    const company = await this.getCompanyByUserId(proposal.userId);

    return {
      ...proposal,
      client,
      lineItems: items,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async submitProposalSignature(token: string, signatureData: { clientName: string; clientTitle: string; clientDate: string; clientSignature: string }): Promise<boolean> {
    try {
      const proposal = await this.getProposalBySigningToken(token);
      if (!proposal || proposal.signedAt) {
        return false;
      }

      await db.update(proposals)
        .set({ 
          status: 'approved',
          signedAt: new Date(),
          clientSignatureName: signatureData.clientName,
          clientSignatureTitle: signatureData.clientTitle,
          clientSignatureDate: new Date(signatureData.clientDate),
          clientSignature: signatureData.clientSignature,
        })
        .where(eq(proposals.signingToken, token));

      return true;
    } catch (error) {
      console.error("Error submitting proposal signature:", error);
      return false;
    }
  }

  // Quote/Proposal Conversion Methods
  async generateProposalFromQuote(quoteId: string, userId: string): Promise<Proposal> {
    // Get the source quote with all details
    const sourceQuote = await this.getQuote(quoteId, userId);
    if (!sourceQuote) {
      throw new Error("Quote not found");
    }

    // Generate new proposal number
    const newNumber = await this.getNextProposalNumber(userId, sourceQuote.clientId);
    
    // Generate signing token
    const signingToken = nanoid(64);

    // Create new proposal with copied data
    const newProposalData: InsertProposal = {
      userId,
      clientId: sourceQuote.clientId,
      number: newNumber,
      signingToken,
      quoteId: sourceQuote.id, // Link back to original quote
      title: sourceQuote.title,
      description: sourceQuote.description || '',
      status: 'draft',
      projectTitle: sourceQuote.title,
      proposalTitle: sourceQuote.title,
      executiveSummary: '',
      scopeOverview: '',
      existingConditions: '',
      proposedSolution: '',
      valueProposition: '',
      projectLogistics: '',
      projectTimeline: '',
      warrantyInfo: '',
      paymentSchedule: sourceQuote.paymentSchedule || null,
      terms: sourceQuote.terms || '',
      notes: sourceQuote.notes || '',
      subtotal: sourceQuote.subtotal,
      taxRate: sourceQuote.taxRate,
      taxAmount: sourceQuote.taxAmount,
      discountPercent: sourceQuote.discountPercent,
      discountAmount: sourceQuote.discountAmount,
      total: sourceQuote.total,
    };

    // Create the proposal
    const [newProposal] = await db.insert(proposals).values(newProposalData).returning();

    // Copy line items
    for (const item of sourceQuote.lineItems) {
      await db.insert(proposalLineItems).values({
        proposalId: newProposal.id,
        description: item.description,
        details: item.details || '',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total,
        unit: item.unit || 'ea',
        sortOrder: item.sortOrder || 0,
      });
    }

    // Update the quote to link to this proposal
    await db.update(quotes)
      .set({ proposalId: newProposal.id })
      .where(eq(quotes.id, quoteId));

    return newProposal;
  }

  async generateQuoteFromProposal(proposalId: string, userId: string): Promise<Quote> {
    // Get the source proposal with all details
    const sourceProposal = await this.getProposal(proposalId, userId);
    if (!sourceProposal) {
      throw new Error("Proposal not found");
    }

    // Generate new quote number
    const newNumber = await this.getNextQuoteNumber(userId, sourceProposal.clientId);
    
    // Generate signing and payment tokens
    const signingToken = nanoid(64);
    const paymentToken = nanoid(64);

    // Create new quote with copied data
    const newQuoteData: InsertQuote = {
      userId,
      clientId: sourceProposal.clientId,
      number: newNumber,
      signingToken,
      paymentToken,
      proposalId: sourceProposal.id, // Link back to original proposal
      title: sourceProposal.title,
      description: sourceProposal.description || '',
      status: 'draft',
      subtotal: sourceProposal.subtotal,
      taxRate: sourceProposal.taxRate,
      taxAmount: sourceProposal.taxAmount,
      discountPercent: sourceProposal.discountPercent,
      discountAmount: sourceProposal.discountAmount,
      total: sourceProposal.total,
      terms: sourceProposal.terms || '',
      notes: sourceProposal.notes || '',
      paymentSchedule: sourceProposal.paymentSchedule || null,
    };

    // Create the quote
    const [newQuote] = await db.insert(quotes).values(newQuoteData).returning();

    // Copy line items
    for (const item of sourceProposal.lineItems) {
      await db.insert(lineItems).values({
        quoteId: newQuote.id,
        description: item.description,
        details: item.details || '',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total,
        unit: item.unit || 'ea',
        sortOrder: item.sortOrder || 0,
      });
    }

    // Update the proposal to link to this quote
    await db.update(proposals)
      .set({ quoteId: newQuote.id })
      .where(eq(proposals.id, proposalId));

    return newQuote;
  }

  private async getProposalById(id: string): Promise<ProposalWithDetails | null> {
    try {
      const [result] = await db
        .select({
          proposal: proposals,
          client: clients
        })
        .from(proposals)
        .innerJoin(clients, eq(proposals.clientId, clients.id))
        .where(eq(proposals.id, id));

      if (!result) return null;

      const items = await db
        .select()
        .from(proposalLineItems)
        .where(eq(proposalLineItems.proposalId, id))
        .orderBy(proposalLineItems.sortOrder);

      return {
        ...result.proposal,
        client: result.client,
        lineItems: items
      };
    } catch (error) {
      console.error("Error fetching proposal by id:", error);
      return null;
    }
  }

  // Line Items
  async getLineItemsByQuoteId(quoteId: string, userId: string): Promise<LineItem[]> {
    // Verify quote ownership first
    const quote = await this.getQuote(quoteId, userId);
    if (!quote) {
      throw new Error("Quote not found or does not belong to user");
    }

    return await db
      .select()
      .from(lineItems)
      .where(eq(lineItems.quoteId, quoteId))
      .orderBy(lineItems.sortOrder);
  }

  async createLineItem(insertLineItem: InsertLineItem, userId: string): Promise<LineItem> {
    // Verify quote ownership first
    const quote = await this.getQuote(insertLineItem.quoteId, userId);
    if (!quote) {
      throw new Error("Quote not found or does not belong to user");
    }

    const [lineItem] = await db.insert(lineItems).values(insertLineItem).returning();
    return lineItem;
  }

  async updateLineItem(id: string, updates: Partial<LineItem>, userId: string): Promise<LineItem | undefined> {
    // Get the line item and verify quote ownership
    const [existingLineItem] = await db.select().from(lineItems).where(eq(lineItems.id, id));
    if (!existingLineItem) {
      return undefined;
    }

    const quote = await this.getQuote(existingLineItem.quoteId, userId);
    if (!quote) {
      throw new Error("Line item's quote not found or does not belong to user");
    }

    const [updated] = await db.update(lineItems).set(updates).where(eq(lineItems.id, id)).returning();
    return updated || undefined;
  }

  async deleteLineItem(id: string, userId: string): Promise<boolean> {
    // Get the line item and verify quote ownership
    const [existingLineItem] = await db.select().from(lineItems).where(eq(lineItems.id, id));
    if (!existingLineItem) {
      return false;
    }

    const quote = await this.getQuote(existingLineItem.quoteId, userId);
    if (!quote) {
      throw new Error("Line item's quote not found or does not belong to user");
    }

    const result = await db.delete(lineItems).where(eq(lineItems.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async deleteLineItemsByQuoteId(quoteId: string, userId: string): Promise<boolean> {
    // Verify quote ownership first
    const quote = await this.getQuote(quoteId, userId);
    if (!quote) {
      return false;
    }

    const result = await db.delete(lineItems).where(eq(lineItems.quoteId, quoteId));
    return result.rowCount !== null && result.rowCount >= 0;
  }

  // Proposal Line Items
  async getProposalLineItems(proposalId: string, userId: string): Promise<ProposalLineItem[]> {
    const proposal = await this.getProposal(proposalId, userId);
    if (!proposal) {
      throw new Error("Proposal not found or does not belong to user");
    }

    return await db
      .select()
      .from(proposalLineItems)
      .where(eq(proposalLineItems.proposalId, proposalId))
      .orderBy(proposalLineItems.sortOrder);
  }

  async createProposalLineItem(insertLineItem: InsertProposalLineItem, userId: string): Promise<ProposalLineItem> {
    const proposal = await this.getProposal(insertLineItem.proposalId, userId);
    if (!proposal) {
      throw new Error("Proposal not found or does not belong to user");
    }

    const [lineItem] = await db.insert(proposalLineItems).values(insertLineItem).returning();
    return lineItem;
  }

  async updateProposalLineItem(id: string, updates: Partial<ProposalLineItem>, userId: string): Promise<ProposalLineItem | undefined> {
    const [existingLineItem] = await db.select().from(proposalLineItems).where(eq(proposalLineItems.id, id));
    if (!existingLineItem) {
      return undefined;
    }

    const proposal = await this.getProposal(existingLineItem.proposalId, userId);
    if (!proposal) {
      throw new Error("Line item's proposal not found or does not belong to user");
    }

    const [updated] = await db.update(proposalLineItems).set(updates).where(eq(proposalLineItems.id, id)).returning();
    return updated || undefined;
  }

  async deleteProposalLineItem(id: string, userId: string): Promise<boolean> {
    const [existingLineItem] = await db.select().from(proposalLineItems).where(eq(proposalLineItems.id, id));
    if (!existingLineItem) {
      return false;
    }

    const proposal = await this.getProposal(existingLineItem.proposalId, userId);
    if (!proposal) {
      throw new Error("Line item's proposal not found or does not belong to user");
    }

    const result = await db.delete(proposalLineItems).where(eq(proposalLineItems.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async deleteProposalLineItemsByProposalId(proposalId: string, userId: string): Promise<boolean> {
    const proposal = await this.getProposal(proposalId, userId);
    if (!proposal) {
      return false;
    }

    const result = await db.delete(proposalLineItems).where(eq(proposalLineItems.proposalId, proposalId));
    return result.rowCount !== null && result.rowCount >= 0;
  }

  // Pricing Rules
  async getPricingRules(): Promise<any[]> {
    try {
      const result = await db.select().from(pricingRules).orderBy(pricingRules.createdAt);
      return result;
    } catch (error) {
      console.error("Error fetching pricing rules:", error);
      return [];
    }
  }

  async createPricingRule(data: any): Promise<any> {
    try {
      const [rule] = await db.insert(pricingRules).values(data).returning();
      return rule;
    } catch (error) {
      console.error("Error creating pricing rule:", error);
      throw error;
    }
  }

  async updatePricingRule(id: string, data: any): Promise<any> {
    const [rule] = await db.update(pricingRules)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(pricingRules.id, id))
      .returning();
    return rule;
  }

  // API Key methods
  async createApiKey(data: { userId: string; name: string; key: string; isActive: boolean; type?: string }) {
    const [apiKey] = await db.insert(apiKeys).values(data).returning();
    return apiKey;
  }

  async getApiKeysByUserId(userId: string) {
    return await db.select().from(apiKeys).where(eq(apiKeys.userId, userId));
  }

  async getApiKeyByKey(key: string) {
    const [apiKey] = await db.select().from(apiKeys).where(eq(apiKeys.key, key));
    return apiKey;
  }

  async updateApiKeyLastUsed(keyId: string) {
    await db.update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, keyId));
  }

  async deleteApiKey(id: string, userId: string) {
    await db.delete(apiKeys).where(
      and(eq(apiKeys.id, id), eq(apiKeys.userId, userId))
    );
    return true;
  }

  // Payment Settings
  async getPaymentSettings(userId: string): Promise<PaymentSettings | undefined> {
    const [settings] = await db.select().from(paymentSettings).where(eq(paymentSettings.userId, userId));
    
    // If no settings exist, create default settings
    if (!settings) {
      const [newSettings] = await db.insert(paymentSettings).values({
        userId,
        stripeEnabled: true, // Default to Stripe enabled
        quickbooksEnabled: false, // Default to QuickBooks disabled
        paypalEnabled: false, // Default to PayPal disabled
      }).returning();
      return newSettings;
    }
    
    return settings;
  }

  async updatePaymentSettings(userId: string, settings: { 
    stripeEnabled?: boolean; 
    stripeSecretKey?: string | null;
    stripePublishableKey?: string | null;
    quickbooksEnabled?: boolean;
    quickbooksClientId?: string | null;
    quickbooksClientSecret?: string | null;
    quickbooksAccessToken?: string | null;
    quickbooksRefreshToken?: string | null;
    quickbooksRealmId?: string | null;
    quickbooksTokenExpiresAt?: Date | null;
    quickbooksDefaultItemId?: string | null;
    quickbooksIncomeAccountId?: string | null;
    paypalEnabled?: boolean;
    paypalClientId?: string | null;
    paypalClientSecret?: string | null;
  }): Promise<PaymentSettings> {
    // Import encryption function
    const { encrypt } = await import('./crypto.js');
    
    // First, get or create the settings
    const existing = await this.getPaymentSettings(userId);
    
    // Encrypt sensitive fields before saving
    const settingsToSave = { ...settings };
    
    // Encrypt Stripe credentials if provided
    if (settingsToSave.stripeSecretKey !== undefined && settingsToSave.stripeSecretKey !== null) {
      settingsToSave.stripeSecretKey = encrypt(settingsToSave.stripeSecretKey);
    }
    if (settingsToSave.stripePublishableKey !== undefined && settingsToSave.stripePublishableKey !== null) {
      settingsToSave.stripePublishableKey = encrypt(settingsToSave.stripePublishableKey);
    }
    
    // Encrypt QuickBooks credentials if provided
    if (settingsToSave.quickbooksClientId !== undefined && settingsToSave.quickbooksClientId !== null) {
      settingsToSave.quickbooksClientId = encrypt(settingsToSave.quickbooksClientId);
    }
    if (settingsToSave.quickbooksClientSecret !== undefined && settingsToSave.quickbooksClientSecret !== null) {
      settingsToSave.quickbooksClientSecret = encrypt(settingsToSave.quickbooksClientSecret);
    }
    
    // Encrypt PayPal credentials if provided
    if (settingsToSave.paypalClientId !== undefined && settingsToSave.paypalClientId !== null) {
      settingsToSave.paypalClientId = encrypt(settingsToSave.paypalClientId);
    }
    if (settingsToSave.paypalClientSecret !== undefined && settingsToSave.paypalClientSecret !== null) {
      settingsToSave.paypalClientSecret = encrypt(settingsToSave.paypalClientSecret);
    }
    
    if (!existing) {
      // This shouldn't happen due to getPaymentSettings creating default settings
      const [newSettings] = await db.insert(paymentSettings).values({
        userId,
        ...settingsToSave,
      }).returning();
      return newSettings;
    }
    
    // Update existing settings
    const [updated] = await db.update(paymentSettings)
      .set({
        ...settingsToSave,
        updatedAt: new Date(),
      })
      .where(eq(paymentSettings.userId, userId))
      .returning();
    
    return updated;
  }

  // Subscriptions
  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [newSubscription] = await db.insert(subscriptions).values(subscription).returning();
    return newSubscription;
  }

  async getSubscriptionsByUserId(userId: string): Promise<Subscription[]> {
    return await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).orderBy(desc(subscriptions.createdAt));
  }

  async getSubscriptionByPaymentIntentId(paymentIntentId: string): Promise<Subscription | undefined> {
    const [subscription] = await db.select().from(subscriptions).where(eq(subscriptions.stripePaymentIntentId, paymentIntentId));
    return subscription || undefined;
  }

  async getAllSubscriptions(): Promise<Subscription[]> {
    return await db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt));
  }

  // Notifications
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async getNotificationsByUserId(userId: string): Promise<Notification[]> {
    return await db.select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.pinned), desc(notifications.createdAt));
  }

  async markNotificationAsRead(id: string, userId: string): Promise<Notification | undefined> {
    const [notification] = await db.update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return notification || undefined;
  }

  async toggleNotificationPin(id: string, userId: string): Promise<Notification | undefined> {
    // First get the current pinned status
    const [current] = await db.select().from(notifications)
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
    
    if (!current) return undefined;

    const [notification] = await db.update(notifications)
      .set({ pinned: !current.pinned })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return notification || undefined;
  }

  async deleteNotification(id: string, userId: string): Promise<boolean> {
    try {
      await db.delete(notifications).where(
        and(eq(notifications.id, id), eq(notifications.userId, userId))
      );
      return true;
    } catch (error) {
      console.error("Error deleting notification:", error);
      return false;
    }
  }

  // Proposal Templates
  async createProposalTemplate(template: InsertProposalTemplate): Promise<ProposalTemplate> {
    const [newTemplate] = await db.insert(proposalTemplates).values(template).returning();
    return newTemplate;
  }

  async getProposalTemplatesByUserId(userId: string): Promise<ProposalTemplate[]> {
    // Return user's templates AND system templates (userId is null for system templates)
    const { or, isNull } = await import("drizzle-orm");
    return await db.select()
      .from(proposalTemplates)
      .where(or(eq(proposalTemplates.userId, userId), isNull(proposalTemplates.userId)))
      .orderBy(desc(proposalTemplates.isSystemTemplate), desc(proposalTemplates.isDefault), desc(proposalTemplates.createdAt));
  }

  async getProposalTemplate(id: string, userId: string): Promise<ProposalTemplate | undefined> {
    // Allow access to user's templates OR system templates (userId is null for system templates)
    const { or, isNull } = await import("drizzle-orm");
    const [template] = await db.select()
      .from(proposalTemplates)
      .where(and(eq(proposalTemplates.id, id), or(eq(proposalTemplates.userId, userId), isNull(proposalTemplates.userId))));
    return template || undefined;
  }

  async getDefaultProposalTemplate(userId: string): Promise<ProposalTemplate | undefined> {
    const [template] = await db.select()
      .from(proposalTemplates)
      .where(and(eq(proposalTemplates.userId, userId), eq(proposalTemplates.isDefault, true)));
    return template || undefined;
  }

  async updateProposalTemplate(id: string, template: Partial<ProposalTemplate>, userId: string): Promise<ProposalTemplate | undefined> {
    // Cannot update system templates
    const [updated] = await db.update(proposalTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(and(eq(proposalTemplates.id, id), eq(proposalTemplates.userId, userId), eq(proposalTemplates.isSystemTemplate, false)))
      .returning();
    return updated || undefined;
  }

  async deleteProposalTemplate(id: string, userId: string): Promise<boolean> {
    try {
      // Cannot delete system templates
      const result = await db.delete(proposalTemplates)
        .where(and(eq(proposalTemplates.id, id), eq(proposalTemplates.userId, userId), eq(proposalTemplates.isSystemTemplate, false)))
        .returning();
      return result.length > 0;
    } catch (error) {
      console.error("Error deleting proposal template:", error);
      return false;
    }
  }

  async cloneProposalTemplate(id: string, userId: string): Promise<ProposalTemplate | undefined> {
    try {
      // Get the original template
      const original = await this.getProposalTemplate(id, userId);
      if (!original) return undefined;

      // Create a clone with a new name and ID
      const clone: InsertProposalTemplate = {
        userId: original.userId,
        name: `${original.name} (Copy)`,
        description: original.description,
        isSystemTemplate: false, // Clones are never system templates
        companyTagline: original.companyTagline,
        defaultProposalTitle: original.defaultProposalTitle,
        defaultExecutiveSummary: original.defaultExecutiveSummary,
        defaultScopeTemplate: original.defaultScopeTemplate,
        defaultValueProposition: original.defaultValueProposition,
        defaultLogistics: original.defaultLogistics,
        defaultTimeline: original.defaultTimeline,
        defaultWarranty: original.defaultWarranty,
        defaultTerms: original.defaultTerms,
        isDefault: false, // Clones are never set as default
      };

      return await this.createProposalTemplate(clone);
    } catch (error) {
      console.error("Error cloning proposal template:", error);
      return undefined;
    }
  }

  // Quote Templates
  async createQuoteTemplate(template: any): Promise<any> {
    const { quoteTemplates } = await import("@shared/schema");
    const [newTemplate] = await db.insert(quoteTemplates).values(template).returning();
    return newTemplate;
  }

  async getQuoteTemplatesByUserId(userId: string): Promise<any[]> {
    const { quoteTemplates } = await import("@shared/schema");
    return await db.select().from(quoteTemplates).where(eq(quoteTemplates.userId, userId));
  }

  // System Settings
  async getSystemSetting(key: string): Promise<SystemSettings | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting || undefined;
  }

  async updateSystemSetting(key: string, value: string, updatedBy: string): Promise<SystemSettings | undefined> {
    try {
      const [updated] = await db.update(systemSettings)
        .set({ value, updatedBy, updatedAt: new Date() })
        .where(eq(systemSettings.key, key))
        .returning();
      return updated || undefined;
    } catch (error) {
      console.error("Error updating system setting:", error);
      return undefined;
    }
  }

  // Subscription Tiers Pricing Configuration
  async getAllSubscriptionTiers(): Promise<SubscriptionTier[]> {
    return await db.select().from(subscriptionTiers);
  }

  async getSubscriptionTier(tier: string): Promise<SubscriptionTier | undefined> {
    const [result] = await db.select().from(subscriptionTiers).where(eq(subscriptionTiers.tier, tier));
    return result || undefined;
  }

  async updateSubscriptionTier(tier: string, data: Partial<InsertSubscriptionTier>): Promise<SubscriptionTier | undefined> {
    const [updated] = await db.update(subscriptionTiers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(subscriptionTiers.tier, tier))
      .returning();
    return updated || undefined;
  }

  async createSubscriptionTier(data: InsertSubscriptionTier): Promise<SubscriptionTier> {
    const [created] = await db.insert(subscriptionTiers).values(data).returning();
    return created;
  }

  // E-Signature Form Fields
  async getQuoteFormFields(quoteId: string): Promise<QuoteFormField[]> {
    return await db.select()
      .from(quoteFormFields)
      .where(eq(quoteFormFields.quoteId, quoteId))
      .orderBy(quoteFormFields.sortOrder);
  }

  async createQuoteFormField(field: InsertQuoteFormField): Promise<QuoteFormField> {
    const [newField] = await db.insert(quoteFormFields).values(field).returning();
    return newField;
  }

  async deleteQuoteFormField(id: string): Promise<boolean> {
    try {
      await db.delete(quoteFormFields).where(eq(quoteFormFields.id, id));
      return true;
    } catch (error) {
      console.error("Error deleting quote form field:", error);
      return false;
    }
  }

  // Note: E-signature functionality is now only available for proposals, not quotes
  // Quotes use a simpler approval workflow without token-based e-signatures

  async getQuoteFormResponses(quoteId: string): Promise<QuoteFormResponse[]> {
    return await db.select()
      .from(quoteFormResponses)
      .where(eq(quoteFormResponses.quoteId, quoteId));
  }
}

export const storage = new DatabaseStorage();