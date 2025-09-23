import { type User, type InsertUser, type Company, type InsertCompany, type Client, type InsertClient, type Quote, type InsertLineItem, type QuoteWithDetails, users, companies, clients, quotes, lineItems, pricingRules } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { db } from "./db";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  deleteUser(id: string): Promise<boolean>;
  promoteToAdmin(userId: string): Promise<any>;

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
  getNextQuoteNumber(userId: string): Promise<string>;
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
      await this.db.delete(users).where(eq(users.id, id));
      return true;
    } catch (error) {
      console.error("Error deleting user:", error);
      return false;
    }
  }

  async promoteToAdmin(userId: string): Promise<any> {
    try {
      if (!this.db) return null;

      await this.db
        .update(users)
        .set({ role: "admin" })
        .where(eq(users.id, userId));

      const [user] = await this.db.select().from(users).where(eq(users.id, userId));
      return user;
    } catch (error) {
      console.error("Error promoting user to admin:", error);
      return null;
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

    return {
      ...result.quote,
      client: result.client,
      lineItems: quoteLineItems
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

    return {
      ...result.quote,
      client: result.client,
      lineItems: quoteLineItems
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

  async getNextQuoteNumber(userId: string): Promise<string> {
    const year = new Date().getFullYear();
    const userQuotes = await db
      .select({ number: quotes.number })
      .from(quotes)
      .where(eq(quotes.userId, userId));

    const yearQuotes = userQuotes.filter(quote => quote.number.includes(`-${year}-`));
    const nextNumber = yearQuotes.length + 1;
    return `Q-${year}-${nextNumber.toString().padStart(3, '0')}`;
  }

  // Admin methods
  async getAllQuotes(): Promise<QuoteWithDetails[]> {
    try {
      const result = await this.db
        .select()
        .from(quotes)
        .leftJoin(clients, eq(quotes.clientId, clients.id))
        .leftJoin(lineItems, eq(quotes.id, lineItems.quoteId))
        .orderBy(quotes.createdAt);

      const quotesMap = new Map<string, QuoteWithDetails>();

      for (const row of result) {
        const quote = row.quotes;
        if (!quotesMap.has(quote.id)) {
          quotesMap.set(quote.id, {
            ...quote,
            client: row.clients!,
            lineItems: []
          });
        }

        if (row.line_items) {
          quotesMap.get(quote.id)!.lineItems.push(row.line_items);
        }
      }

      return Array.from(quotesMap.values());
    } catch (error) {
      console.error("Error fetching all quotes:", error);
      return [];
    }
  }

  async updateQuoteStatus(id: string, status: string): Promise<QuoteWithDetails | null> {
    try {
      await this.db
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
      const result = await this.db
        .select()
        .from(quotes)
        .leftJoin(clients, eq(quotes.clientId, clients.id))
        .leftJoin(lineItems, eq(quotes.id, lineItems.quoteId))
        .where(eq(quotes.id, id));

      if (result.length === 0) return null;

      const quote = result[0].quotes;
      const client = result[0].clients!;
      const items = result.filter(r => r.line_items).map(r => r.line_items!);

      return {
        ...quote,
        client,
        lineItems: items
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
    try {
      await this.db.delete(lineItems).where(
        and(
          eq(lineItems.id, id),
          eq(quotes.userId, userId)
        )
      );
      return true;
    } catch (error) {
      console.error("Error deleting line item:", error);
      return false;
    }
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
      if (!this.db) return [];
      const result = await this.db.select().from(pricingRules).orderBy(pricingRules.createdAt);
      return result;
    } catch (error) {
      console.error("Error fetching pricing rules:", error);
      return [];
    }
  }

  async createPricingRule(data: any): Promise<any> {
    try {
      if (!this.db) {
        // In-memory fallback
        const rule = {
          id: Math.random().toString(36).substring(2),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        return rule;
      }

      const [rule] = await this.db.insert(pricingRules).values(data).returning();
      return rule;
    } catch (error) {
      console.error("Error creating pricing rule:", error);
      throw error;
    }
  }

  async updatePricingRule(id: string, data: any): Promise<any> {
    try {
      if (!this.db) return null;

      await this.db
        .update(pricingRules)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(pricingRules.id, id));

      const [rule] = await this.db.select().from(pricingRules).where(eq(pricingRules.id, id));
      return rule;
    } catch (error) {
      console.error("Error updating pricing rule:", error);
      return null;
    }
  }
}

export const storage = new DatabaseStorage();