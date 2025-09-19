import { type User, type InsertUser, type Company, type InsertCompany, type Client, type InsertClient, type Quote, type InsertQuote, type LineItem, type InsertLineItem, type QuoteWithDetails } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Companies
  getCompanyByUserId(userId: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, company: Partial<Company>): Promise<Company | undefined>;

  // Clients
  getClientsByUserId(userId: string): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<Client>): Promise<Client | undefined>;
  deleteClient(id: string): Promise<boolean>;

  // Quotes
  getQuotesByUserId(userId: string): Promise<QuoteWithDetails[]>;
  getQuote(id: string): Promise<QuoteWithDetails | undefined>;
  getQuoteByNumber(number: string): Promise<QuoteWithDetails | undefined>;
  createQuote(quote: InsertQuote): Promise<Quote>;
  updateQuote(id: string, quote: Partial<Quote>): Promise<Quote | undefined>;
  deleteQuote(id: string): Promise<boolean>;
  getNextQuoteNumber(userId: string): Promise<string>;

  // Line Items
  getLineItemsByQuoteId(quoteId: string): Promise<LineItem[]>;
  createLineItem(lineItem: InsertLineItem): Promise<LineItem>;
  updateLineItem(id: string, lineItem: Partial<LineItem>): Promise<LineItem | undefined>;
  deleteLineItem(id: string): Promise<boolean>;
  deleteLineItemsByQuoteId(quoteId: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private companies: Map<string, Company> = new Map();
  private clients: Map<string, Client> = new Map();
  private quotes: Map<string, Quote> = new Map();
  private lineItems: Map<string, LineItem> = new Map();

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      role: insertUser.role || 'user',
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  // Companies
  async getCompanyByUserId(userId: string): Promise<Company | undefined> {
    return Array.from(this.companies.values()).find(company => company.userId === userId);
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const id = randomUUID();
    const company: Company = { 
      ...insertCompany, 
      id, 
      email: insertCompany.email || null,
      phone: insertCompany.phone || null,
      address: insertCompany.address || null,
      logo: insertCompany.logo || null,
      createdAt: new Date() 
    };
    this.companies.set(id, company);
    return company;
  }

  async updateCompany(id: string, updates: Partial<Company>): Promise<Company | undefined> {
    const company = this.companies.get(id);
    if (!company) return undefined;
    
    const updated = { ...company, ...updates };
    this.companies.set(id, updated);
    return updated;
  }

  // Clients
  async getClientsByUserId(userId: string): Promise<Client[]> {
    return Array.from(this.clients.values()).filter(client => client.userId === userId);
  }

  async getClient(id: string): Promise<Client | undefined> {
    return this.clients.get(id);
  }

  async createClient(insertClient: InsertClient): Promise<Client> {
    const id = randomUUID();
    const client: Client = { 
      ...insertClient, 
      id, 
      email: insertClient.email || null,
      phone: insertClient.phone || null,
      address: insertClient.address || null,
      createdAt: new Date() 
    };
    this.clients.set(id, client);
    return client;
  }

  async updateClient(id: string, updates: Partial<Client>): Promise<Client | undefined> {
    const client = this.clients.get(id);
    if (!client) return undefined;
    
    const updated = { ...client, ...updates };
    this.clients.set(id, updated);
    return updated;
  }

  async deleteClient(id: string): Promise<boolean> {
    return this.clients.delete(id);
  }

  // Quotes
  async getQuotesByUserId(userId: string): Promise<QuoteWithDetails[]> {
    const userQuotes = Array.from(this.quotes.values()).filter(quote => quote.userId === userId);
    
    const quotesWithDetails: QuoteWithDetails[] = [];
    for (const quote of userQuotes) {
      const client = this.clients.get(quote.clientId);
      const lineItems = Array.from(this.lineItems.values())
        .filter(item => item.quoteId === quote.id)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      
      if (client) {
        quotesWithDetails.push({
          ...quote,
          client,
          lineItems
        });
      }
    }
    
    return quotesWithDetails.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getQuote(id: string): Promise<QuoteWithDetails | undefined> {
    const quote = this.quotes.get(id);
    if (!quote) return undefined;

    const client = this.clients.get(quote.clientId);
    const lineItems = Array.from(this.lineItems.values())
      .filter(item => item.quoteId === quote.id)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    if (!client) return undefined;

    return {
      ...quote,
      client,
      lineItems
    };
  }

  async getQuoteByNumber(number: string): Promise<QuoteWithDetails | undefined> {
    const quote = Array.from(this.quotes.values()).find(q => q.number === number);
    if (!quote) return undefined;

    const client = this.clients.get(quote.clientId);
    const lineItems = Array.from(this.lineItems.values())
      .filter(item => item.quoteId === quote.id)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    if (!client) return undefined;

    return {
      ...quote,
      client,
      lineItems
    };
  }

  async createQuote(insertQuote: InsertQuote): Promise<Quote> {
    const id = randomUUID();
    const now = new Date();
    const quote: Quote = { 
      ...insertQuote, 
      id, 
      description: insertQuote.description || null,
      status: insertQuote.status || "draft",
      subtotal: insertQuote.subtotal || "0",
      taxRate: insertQuote.taxRate || "0",
      taxAmount: insertQuote.taxAmount || "0",
      total: insertQuote.total || "0",
      terms: insertQuote.terms || null,
      notes: insertQuote.notes || null,
      validUntil: insertQuote.validUntil || null,
      createdAt: now,
      updatedAt: now
    };
    this.quotes.set(id, quote);
    return quote;
  }

  async updateQuote(id: string, updates: Partial<Quote>): Promise<Quote | undefined> {
    const quote = this.quotes.get(id);
    if (!quote) return undefined;
    
    const updated = { ...quote, ...updates, updatedAt: new Date() };
    this.quotes.set(id, updated);
    return updated;
  }

  async deleteQuote(id: string): Promise<boolean> {
    // Also delete associated line items
    await this.deleteLineItemsByQuoteId(id);
    return this.quotes.delete(id);
  }

  async getNextQuoteNumber(userId: string): Promise<string> {
    const userQuotes = Array.from(this.quotes.values()).filter(quote => quote.userId === userId);
    const year = new Date().getFullYear();
    const yearQuotes = userQuotes.filter(quote => quote.number.includes(`-${year}-`));
    const nextNumber = yearQuotes.length + 1;
    return `Q-${year}-${nextNumber.toString().padStart(3, '0')}`;
  }

  // Line Items
  async getLineItemsByQuoteId(quoteId: string): Promise<LineItem[]> {
    return Array.from(this.lineItems.values())
      .filter(item => item.quoteId === quoteId)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }

  async createLineItem(insertLineItem: InsertLineItem): Promise<LineItem> {
    const id = randomUUID();
    const lineItem: LineItem = { 
      ...insertLineItem, 
      id,
      details: insertLineItem.details || null,
      unit: insertLineItem.unit || "ea",
      sortOrder: insertLineItem.sortOrder || 0
    };
    this.lineItems.set(id, lineItem);
    return lineItem;
  }

  async updateLineItem(id: string, updates: Partial<LineItem>): Promise<LineItem | undefined> {
    const lineItem = this.lineItems.get(id);
    if (!lineItem) return undefined;
    
    const updated = { ...lineItem, ...updates };
    this.lineItems.set(id, updated);
    return updated;
  }

  async deleteLineItem(id: string): Promise<boolean> {
    return this.lineItems.delete(id);
  }

  async deleteLineItemsByQuoteId(quoteId: string): Promise<boolean> {
    const lineItems = Array.from(this.lineItems.values()).filter(item => item.quoteId === quoteId);
    lineItems.forEach(item => this.lineItems.delete(item.id));
    return true;
  }
}

export const storage = new MemStorage();
