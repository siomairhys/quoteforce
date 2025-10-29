import { type User, type InsertUser, type Company, type InsertCompany, type Client, type InsertClient, type Quote, type InsertQuote, type InsertLineItem, type QuoteWithDetails, type LineItem, type Subscription, type InsertSubscription, type Notification, type InsertNotification, type ProposalTemplate, type InsertProposalTemplate, type SystemSettings, type QuoteFormField, type InsertQuoteFormField, type QuoteFormResponse, type InsertQuoteFormResponse, users, companies, clients, quotes, lineItems, pricingRules, apiKeys, subscriptions, notifications, proposalTemplates, systemSettings, quoteFormFields, quoteFormResponses } from "@shared/schema";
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

  // Line Items
  getLineItemsByQuoteId(quoteId: string, userId: string): Promise<LineItem[]>;
  createLineItem(lineItem: InsertLineItem, userId: string): Promise<LineItem>;
  updateLineItem(id: string, lineItem: Partial<LineItem>, userId: string): Promise<LineItem | undefined>;
  deleteLineItem(id: string, userId: string): Promise<boolean>;
  deleteLineItemsByQuoteId(quoteId: string, userId: string): Promise<boolean>;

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

  // E-Signature Form Fields
  getQuoteFormFields(quoteId: string): Promise<QuoteFormField[]>;
  createQuoteFormField(field: InsertQuoteFormField): Promise<QuoteFormField>;
  deleteQuoteFormField(id: string): Promise<boolean>;
  generateSigningToken(quoteId: string, userId: string): Promise<string>;
  getQuoteBySigningToken(token: string): Promise<QuoteWithDetails | undefined>;
  submitSigningForm(token: string, responses: InsertQuoteFormResponse[]): Promise<boolean>;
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

  async generateSigningToken(quoteId: string, userId: string): Promise<string> {
    const token = nanoid(64); // Generate exactly 64 character token
    await db.update(quotes)
      .set({ signingToken: token })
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

    // Fetch company provider signature data
    const company = await this.getCompanyByUserId(quote.userId);

    return {
      ...quote,
      client,
      lineItems: items,
      providerSignature: company?.providerSignature || null,
      providerSignatureName: company?.providerSignatureName || null,
      providerSignatureTitle: company?.providerSignatureTitle || null,
    };
  }

  async submitSigningForm(token: string, responses: InsertQuoteFormResponse[]): Promise<boolean> {
    try {
      const quote = await this.getQuoteBySigningToken(token);
      if (!quote || quote.signedAt) {
        return false; // Quote not found or already signed
      }

      // Insert all responses
      await db.insert(quoteFormResponses).values(responses);

      // Update quote status to approved and set signed timestamp
      await db.update(quotes)
        .set({ 
          status: 'approved',
          signedAt: new Date()
        })
        .where(eq(quotes.signingToken, token));

      return true;
    } catch (error) {
      console.error("Error submitting signing form:", error);
      return false;
    }
  }

  async getQuoteFormResponses(quoteId: string): Promise<QuoteFormResponse[]> {
    return await db.select()
      .from(quoteFormResponses)
      .where(eq(quoteFormResponses.quoteId, quoteId));
  }
}

export const storage = new DatabaseStorage();