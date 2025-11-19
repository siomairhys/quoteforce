import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, unique, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  fullName: text("full_name"),
  age: integer("age"),
  role: text("role").notNull().default("user"), // "admin" or "user"
  subscriptionTier: text("subscription_tier").notNull().default("free"), // "free", "premium", "vip"
  subscriptionStartDate: timestamp("subscription_start_date"),
  subscriptionEndDate: timestamp("subscription_end_date"),
  subscriptionAutoRenew: boolean("subscription_auto_renew").default(true), // false = will cancel at end date
  pendingSubscriptionTier: text("pending_subscription_tier"), // Tier to switch to after current subscription ends
  createdAt: timestamp("created_at").defaultNow(),
});

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country").default("Philippines"),
  logo: text("logo"), // URL or base64
  autoPopulateFromSection: boolean("auto_populate_from_section").default(true),
  // Email configuration for sending proposals
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port"),
  smtpSecure: boolean("smtp_secure").default(false),
  smtpUser: text("smtp_user"),
  smtpPassword: text("smtp_password"),
  smtpFromEmail: text("smtp_from_email"),
  // Provider E-Signature Configuration
  providerSignatureName: text("provider_signature_name"), // Name to appear on provider signature
  providerSignatureTitle: text("provider_signature_title"), // Title/Position (e.g., "President", "Project Manager")
  providerSignature: text("provider_signature"), // Base64 encoded signature image
  createdAt: timestamp("created_at").defaultNow(),
});

export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  company: text("company"),
  legalEntity: text("legal_entity"), // e.g., "O'Connor Management, LLC"
  address: text("address"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country").default("Philippines"),
  quickbooksCustomerId: text("quickbooks_customer_id"), // QuickBooks Customer ID for syncing
  createdAt: timestamp("created_at").defaultNow(),
});

// Leads table - Track potential customers before they become clients
export const leads = pgTable("leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  company: text("company"),
  email: text("email"),
  phone: text("phone"),
  status: text("status").notNull().default("new"), // "new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"
  priority: text("priority").notNull().default("medium"), // "low", "medium", "high", "urgent"
  estimatedValue: decimal("estimated_value", { precision: 14, scale: 2 }), // Potential deal value
  source: text("source"), // "website", "referral", "cold_call", "email", "event", "social_media", "other"
  notes: text("notes"),
  createdBy: varchar("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead metadata table - Store custom key-value pairs for leads
export const leadMetadata = pgTable("lead_metadata", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: varchar("lead_id").notNull().references(() => leads.id, { onDelete: "cascade" }),
  metaKey: text("meta_key").notNull(), // e.g., "industry", "website", "linkedin"
  metaValue: text("meta_value").notNull(), // Value for the key
  createdAt: timestamp("created_at").defaultNow(),
});

// Quotes table - Simple pricing documents
export const quotes = pgTable("quotes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  clientId: varchar("client_id").notNull().references(() => clients.id),
  number: text("number").notNull(),
  publicToken: varchar("public_token").unique().default(sql`gen_random_uuid()`),
  signingToken: varchar("signing_token", { length: 64 }).unique(), // Unique token for e-signature links
  paymentToken: varchar("payment_token", { length: 64 }).unique(), // Unique token for payment links
  signedAt: timestamp("signed_at"), // When the quote was signed
  paidAt: timestamp("paid_at"), // When the quote was paid
  paymentProcessor: text("payment_processor"), // Which processor was used: "stripe", "quickbooks", or "paypal"
  stripePaymentIntentId: text("stripe_payment_intent_id"), // Stripe payment intent ID
  quickbooksChargeId: text("quickbooks_charge_id"), // QuickBooks charge/transaction ID
  quickbooksSalesReceiptId: text("quickbooks_sales_receipt_id"), // QuickBooks SalesReceipt ID for accounting ledger
  quickbooksSyncStatus: text("quickbooks_sync_status"), // "pending", "synced", "failed"
  quickbooksSyncError: text("quickbooks_sync_error"), // Error message if sync failed
  paypalOrderId: text("paypal_order_id"), // PayPal order ID for tracking
  proposalId: varchar("proposal_id"), // Links to proposals.id if converted from proposal
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("draft"), // "draft", "pending", "approved", "paid", "rejected"
  
  // Pricing
  subtotal: decimal("subtotal", { precision: 14, scale: 2 }).default("0"),
  taxRate: decimal("tax_rate", { precision: 5, scale: 2 }).default("0"),
  taxAmount: decimal("tax_amount", { precision: 14, scale: 2 }).default("0"),
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }).default("0"),
  discountAmount: decimal("discount_amount", { precision: 14, scale: 2 }).default("0"),
  total: decimal("total", { precision: 14, scale: 2 }).default("0"),
  
  terms: text("terms"),
  notes: text("notes"),
  paymentSchedule: text("payment_schedule"), // Payment schedule details
  validUntil: timestamp("valid_until"),
  trafficTaskId: integer("traffic_task_id"), // ID of the task created in Traffic CRM
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueNumberPerClient: unique().on(table.userId, table.clientId, table.number)
}));

// Proposals table - separate from quotes
export const proposals = pgTable("proposals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  clientId: varchar("client_id").notNull().references(() => clients.id),
  number: text("number").notNull(),
  publicToken: varchar("public_token").unique().default(sql`gen_random_uuid()`),
  signingToken: varchar("signing_token", { length: 64 }).unique(), // Unique token for e-signature links
  signedAt: timestamp("signed_at"), // When the proposal was signed
  quoteId: varchar("quote_id"), // Links to quotes.id if converted from quote
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("draft"), // "draft", "pending", "approved", "rejected"
  
  // Proposal-specific fields
  projectTitle: text("project_title"), // Full project title for proposal header
  proposalTitle: text("proposal_title"), // Main proposal heading (e.g., "COMMERCIAL ROOFING PARTNERSHIP PROPOSAL")
  executiveSummary: text("executive_summary"), // Executive summary section
  scopeOverview: text("scope_overview"), // I. Project scope and location details
  existingConditions: text("existing_conditions"), // II. Evaluation of existing conditions
  proposedSolution: text("proposed_solution"), // III. Proposed solution approach
  valueProposition: text("value_proposition"), // IV. Partnership and strategic value
  projectLogistics: text("project_logistics"), // V. Logistics and requirements
  projectTimeline: text("project_timeline"), // VI. Timeline and completion details
  serviceAgreementTitle: text("service_agreement_title"), // Custom title for service agreement section
  serviceAgreement: text("service_agreement"), // VIII. Roofing Service Agreement: Terms and Conditions
  systemProcessTitle: text("system_process_title"), // Custom title for system process section
  systemProcess: text("system_process"), // System process stages (e.g., PermaBest System)
  warrantyInfo: text("warranty_info"), // IX. Product and workmanship warranty
  paymentSchedule: text("payment_schedule"), // Dedicated payment structure/schedule
  terms: text("terms"),
  notes: text("notes"),
  
  // Pricing
  subtotal: decimal("subtotal", { precision: 14, scale: 2 }).default("0"),
  taxRate: decimal("tax_rate", { precision: 5, scale: 2 }).default("0"),
  taxAmount: decimal("tax_amount", { precision: 14, scale: 2 }).default("0"),
  discountPercent: decimal("discount_percent", { precision: 5, scale: 2 }).default("0"),
  discountAmount: decimal("discount_amount", { precision: 14, scale: 2 }).default("0"),
  total: decimal("total", { precision: 14, scale: 2 }).default("0"),
  validUntil: timestamp("valid_until"),
  
  // Traffic CRM Integration
  trafficTaskId: integer("traffic_task_id"), // ID of the task created in Traffic CRM
  
  // Client E-Signature Data (4 fields filled by client when signing)
  clientSignatureName: text("client_signature_name"), // Client's full name
  clientSignatureTitle: text("client_signature_title"), // Client's title (e.g., CEO, Manager)
  clientSignatureDate: timestamp("client_signature_date"), // Date client signed
  clientSignature: text("client_signature"), // Base64 encoded signature image
  
  // Company details (FROM section)
  companyName: text("company_name"),
  companyEmail: text("company_email"),
  companyPhone: text("company_phone"),
  companyAddress: text("company_address"),
  companyTagline: text("company_tagline"),
  companyLogo: text("company_logo"),
  
  // Authorized agent details (Provider/Contractor side)
  providerContact: text("provider_contact"),
  providerCellPhone: text("provider_cell_phone"),
  
  // Client authorized agent details (Customer side)
  clientContact: text("client_contact"),
  clientCellPhone: text("client_cell_phone"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueNumberPerClient: unique().on(table.userId, table.clientId, table.number)
}));

export const lineItems = pgTable("line_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull().references(() => quotes.id),
  description: text("description").notNull(),
  details: text("details"),
  quantity: decimal("quantity", { precision: 14, scale: 2 }).notNull(),
  unitPrice: decimal("unit_price", { precision: 14, scale: 2 }).notNull(),
  total: decimal("total", { precision: 14, scale: 2 }).notNull(),
  unit: text("unit").default("ea"),
  sortOrder: integer("sort_order").default(0),
});

// Proposal line items - separate from quote line items
export const proposalLineItems = pgTable("proposal_line_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  proposalId: varchar("proposal_id").notNull().references(() => proposals.id),
  description: text("description").notNull(),
  details: text("details"),
  quantity: decimal("quantity", { precision: 14, scale: 2 }).notNull(),
  unitPrice: decimal("unit_price", { precision: 14, scale: 2 }).notNull(),
  total: decimal("total", { precision: 14, scale: 2 }).notNull(),
  unit: text("unit").default("ea"),
  sortOrder: integer("sort_order").default(0),
});

export const pricingRules = pgTable("pricing_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  markup: decimal("markup", { precision: 5, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment processor settings - stores API keys, enable/disable flags, and OAuth tokens per user
// All API keys are now stored in database (user-configurable in Settings)
export const paymentSettings = pgTable("payment_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id),
  
  // Stripe settings
  stripeEnabled: boolean("stripe_enabled").default(true), // Enable/disable Stripe for this user
  stripeSecretKey: text("stripe_secret_key"), // Stripe secret key (starts with sk_)
  stripePublishableKey: text("stripe_publishable_key"), // Stripe publishable key (starts with pk_)
  
  // QuickBooks settings
  quickbooksEnabled: boolean("quickbooks_enabled").default(false), // Enable/disable QuickBooks for this user
  quickbooksClientId: text("quickbooks_client_id"), // QuickBooks OAuth app client ID
  quickbooksClientSecret: text("quickbooks_client_secret"), // QuickBooks OAuth app client secret
  quickbooksAccessToken: text("quickbooks_access_token"), // OAuth access token (expires in ~1 hour)
  quickbooksRefreshToken: text("quickbooks_refresh_token"), // OAuth refresh token (expires in 100 days)
  quickbooksRealmId: text("quickbooks_realm_id"), // QuickBooks company ID
  quickbooksTokenExpiresAt: timestamp("quickbooks_token_expires_at"), // When the access token expires
  quickbooksDefaultItemId: text("quickbooks_default_item_id"), // Default QuickBooks Item ID for quote payments
  quickbooksIncomeAccountId: text("quickbooks_income_account_id"), // Default QuickBooks Income Account ID for items
  
  // PayPal settings
  paypalEnabled: boolean("paypal_enabled").default(false), // Enable/disable PayPal for this user
  paypalClientId: text("paypal_client_id"), // Encrypted PayPal REST API client ID
  paypalClientSecret: text("paypal_client_secret"), // Encrypted PayPal REST API client secret
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  key: text("key").notNull().unique(),
  isActive: boolean("is_active").default(true),
  type: text("type").default("default"), // 'default' or 'master'
  createdAt: timestamp("created_at").defaultNow(),
  lastUsedAt: timestamp("last_used_at"),
});

export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(), // Card owner name
  email: text("email").notNull(), // Email for receipt
  stripePaymentIntentId: text("stripe_payment_intent_id").notNull(), // Stripe payment intent ID
  status: text("status").notNull().default("processing"), // "processing", "completed", "failed", "cancelled"
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(), // Payment amount
  tier: text("tier").notNull(), // "premium", "vip", "free"
  isRecurring: boolean("is_recurring").default(false), // Monthly subscription
  cancellationDate: timestamp("cancellation_date"), // When user cancelled
  createdAt: timestamp("created_at").defaultNow(),
});

export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(), // Setting key (e.g., "processing_fee_percentage")
  value: text("value").notNull(), // Setting value as text (can be parsed)
  description: text("description"), // Human-readable description
  updatedBy: varchar("updated_by").references(() => users.id), // Admin who last updated
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const subscriptionTiers = pgTable("subscription_tiers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tier: text("tier").notNull().unique(), // "free", "premium", "vip"
  name: text("name").notNull(), // Display name: "Free", "Premium", "VIP"
  price: decimal("price", { precision: 10, scale: 2 }).notNull().default("0"),
  stripeProductId: text("stripe_product_id"), // Stripe Product ID for this tier (e.g., prod_xxxxx)
  isEnabled: boolean("is_enabled").notNull().default(true), // Can disable free tier if needed
  quotesLimit: integer("quotes_limit").notNull().default(10), // -1 for unlimited
  features: text("features").array().notNull().default(sql`ARRAY[]::text[]`), // Array of feature descriptions
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull(), // "quote-accepted", "quote-pending", "traffic-credentials", etc.
  title: text("title").notNull(),
  message: text("message").notNull(),
  metadata: text("metadata"), // JSON string for additional data (quoteId, credentials, etc.)
  read: boolean("read").default(false),
  pinned: boolean("pinned").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const proposalTemplates = pgTable("proposal_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id), // Nullable for system templates
  name: text("name").notNull().default("Default Template"),
  description: text("description"), // Help users understand what this template is for
  isSystemTemplate: boolean("is_system_template").default(false), // System templates cannot be deleted
  // Header section
  companyTagline: text("company_tagline"), // e.g., "Building a Better Way to Build"
  // Default proposal sections (customizable by user)
  defaultProposalTitle: text("default_proposal_title"), // e.g., "COMMERCIAL ROOFING PARTNERSHIP PROPOSAL"
  defaultExecutiveSummary: text("default_executive_summary"),
  defaultScopeTemplate: text("default_scope_template"), // I. Project Scope and Location
  defaultExistingConditions: text("default_existing_conditions"), // II. Evaluation of Existing Conditions
  defaultProposedSolution: text("default_proposed_solution"), // III. Proposed Solution
  defaultValueProposition: text("default_value_proposition"), // IV. Partnership and Strategic Value
  defaultLogistics: text("default_logistics"), // V. Project Logistics
  defaultTimeline: text("default_timeline"), // VI. Project Timeline
  defaultServiceAgreement: text("default_service_agreement"), // VIII. Roofing Service Agreement
  defaultWarranty: text("default_warranty"), // IX. Warranty
  defaultTerms: text("default_terms"),
  isDefault: boolean("is_default").default(false), // Mark as user's default template (only one per user)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const quoteTemplates = pgTable("quote_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  description: text("description"),
  industry: text("industry"), // Optional categorization
  terms: text("terms"), // Payment terms and conditions
  lineItems: text("line_items"), // JSON string of line items
  laborRate: text("labor_rate").default("50"),
  materialMarkup: text("material_markup").default("15"),
  taxRate: text("tax_rate").default("0"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true
}).extend({
  role: z.enum(["user", "admin"]).optional().default("user")
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
});

export const insertLeadSchema = createInsertSchema(leads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  status: z.enum(["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"]).optional().default("new"),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional().default("medium"),
  source: z.enum(["website", "referral", "cold_call", "email", "event", "social_media", "other"]).optional(),
});

export const insertLeadMetadataSchema = createInsertSchema(leadMetadata).omit({
  id: true,
  createdAt: true,
}).extend({
  metaKey: z.string().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/, "Key must be alphanumeric with underscores or dashes"),
  metaValue: z.string().max(512),
});

export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProposalSchema = createInsertSchema(proposals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLineItemSchema = createInsertSchema(lineItems).omit({
  id: true,
});

export const insertProposalLineItemSchema = createInsertSchema(proposalLineItems).omit({
  id: true,
});

export const insertPricingRuleSchema = createInsertSchema(pricingRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApiKeySchema = createInsertSchema(apiKeys).omit({
  id: true,
  createdAt: true,
  lastUsedAt: true,
});

export const insertPaymentSettingsSchema = createInsertSchema(paymentSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
});

export const insertSystemSettingsSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSubscriptionTierSchema = createInsertSchema(subscriptionTiers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertProposalTemplateSchema = createInsertSchema(proposalTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertQuoteTemplateSchema = createInsertSchema(quoteTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Secure update schemas - exclude ownership and system fields
export const updateCompanySchema = createInsertSchema(companies).omit({
  id: true,
  userId: true,
  createdAt: true,
}).partial();

export const updateClientSchema = createInsertSchema(clients).omit({
  id: true,
  userId: true,
  createdAt: true,
}).partial();

export const updateQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
  userId: true,
  number: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const updateLineItemSchema = createInsertSchema(lineItems).omit({
  id: true,
  quoteId: true, // Prevent reassignment
}).partial();

export const updatePricingRuleSchema = createInsertSchema(pricingRules).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const updateProposalTemplateSchema = createInsertSchema(proposalTemplates).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).partial();

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leads.$inferSelect;

export type InsertLeadMetadata = z.infer<typeof insertLeadMetadataSchema>;
export type LeadMetadata = typeof leadMetadata.$inferSelect;

export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type Quote = typeof quotes.$inferSelect;

export type InsertProposal = z.infer<typeof insertProposalSchema>;
export type Proposal = typeof proposals.$inferSelect;

export type InsertLineItem = z.infer<typeof insertLineItemSchema>;
export type LineItem = typeof lineItems.$inferSelect;

export type InsertProposalLineItem = z.infer<typeof insertProposalLineItemSchema>;
export type ProposalLineItem = typeof proposalLineItems.$inferSelect;

export type InsertPricingRule = z.infer<typeof insertPricingRuleSchema>;
export type PricingRule = typeof pricingRules.$inferSelect;

export type InsertApiKey = z.infer<typeof insertApiKeySchema>;
export type ApiKey = typeof apiKeys.$inferSelect;

export type InsertPaymentSettings = z.infer<typeof insertPaymentSettingsSchema>;
export type PaymentSettings = typeof paymentSettings.$inferSelect;

export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptions.$inferSelect;

export type InsertSystemSettings = z.infer<typeof insertSystemSettingsSchema>;
export type SystemSettings = typeof systemSettings.$inferSelect;

export type InsertSubscriptionTier = z.infer<typeof insertSubscriptionTierSchema>;
export type SubscriptionTier = typeof subscriptionTiers.$inferSelect;

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export type InsertProposalTemplate = z.infer<typeof insertProposalTemplateSchema>;
export type ProposalTemplate = typeof proposalTemplates.$inferSelect;

// External API schema for creating quotes from CRM
export const externalQuoteSchema = z.object({
  client: z.object({
    name: z.string().min(1, "Client name is required"),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    company: z.string().optional(),
    address: z.string().optional(),
  }),
  quote: z.object({
    title: z.string().min(1, "Quote title is required"),
    description: z.string().optional(),
    validUntil: z.string().optional(),
    taxRate: z.string().default("0"),
    discountPercent: z.string().default("0"),
    shippingCost: z.string().default("0"),
    terms: z.string().optional(),
    notes: z.string().optional(),
    companyName: z.string().optional(),
    companyEmail: z.string().optional(),
    companyPhone: z.string().optional(),
    companyAddress: z.string().optional(),
  }),
  lineItems: z.array(z.object({
    description: z.string().min(1, "Description is required"),
    details: z.string().optional(),
    quantity: z.string().min(1),
    unitPrice: z.string().min(1),
    unit: z.string().default("ea"),
  })).min(1, "At least one line item is required"),
});

export type ExternalQuoteRequest = z.infer<typeof externalQuoteSchema>;

// Extended types for API responses
export type QuoteWithDetails = Quote & {
  client: Client;
  lineItems: LineItem[];
  // Provider signature fields from company
  providerSignature?: string | null;
  providerSignatureName?: string | null;
  providerSignatureTitle?: string | null;
};

export type ProposalWithDetails = Proposal & {
  client: Client;
  lineItems: ProposalLineItem[];
  // Provider signature fields from company
  providerSignature?: string | null;
  providerSignatureName?: string | null;
  providerSignatureTitle?: string | null;
};

export type UserWithCompany = User & {
  company?: Company;
};

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, {
    fields: [users.id],
    references: [companies.userId],
  }),
  clients: many(clients),
  quotes: many(quotes),
  proposals: many(proposals),
}));

export const companiesRelations = relations(companies, ({ one }) => ({
  user: one(users, {
    fields: [companies.userId],
    references: [users.id],
  }),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user: one(users, {
    fields: [clients.userId],
    references: [users.id],
  }),
  quotes: many(quotes),
  proposals: many(proposals),
}));

export const quotesRelations = relations(quotes, ({ one, many }) => ({
  user: one(users, {
    fields: [quotes.userId],
    references: [users.id],
  }),
  client: one(clients, {
    fields: [quotes.clientId],
    references: [clients.id],
  }),
  lineItems: many(lineItems),
}));

export const lineItemsRelations = relations(lineItems, ({ one }) => ({
  quote: one(quotes, {
    fields: [lineItems.quoteId],
    references: [quotes.id],
  }),
}));

export const proposalsRelations = relations(proposals, ({ one, many }) => ({
  user: one(users, {
    fields: [proposals.userId],
    references: [users.id],
  }),
  client: one(clients, {
    fields: [proposals.clientId],
    references: [clients.id],
  }),
  lineItems: many(proposalLineItems),
}));

export const proposalLineItemsRelations = relations(proposalLineItems, ({ one }) => ({
  proposal: one(proposals, {
    fields: [proposalLineItems.proposalId],
    references: [proposals.id],
  }),
}));

// E-Signature Form Fields
export const quoteFormFields = pgTable("quote_form_fields", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull().references(() => quotes.id),
  fieldType: text("field_type").notNull(), // 'text', 'signature', 'date'
  label: text("label").notNull(), // Field label (e.g., "Customer Name", "Customer Signature")
  placeholder: text("placeholder"), // Optional placeholder text
  section: text("section").notNull().default("signature"), // Where field appears: 'signature', 'header', etc.
  required: boolean("required").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// E-Signature Form Responses
export const quoteFormResponses = pgTable("quote_form_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull().references(() => quotes.id),
  fieldId: varchar("field_id").notNull().references(() => quoteFormFields.id),
  value: text("value").notNull(), // Text value or base64 signature image
  submittedAt: timestamp("submitted_at").defaultNow(),
});

// Insert schemas for form fields
export const insertQuoteFormFieldSchema = createInsertSchema(quoteFormFields).omit({
  id: true,
  createdAt: true,
});

export const insertQuoteFormResponseSchema = createInsertSchema(quoteFormResponses).omit({
  id: true,
  submittedAt: true,
});

// Types
export type InsertQuoteFormField = z.infer<typeof insertQuoteFormFieldSchema>;
export type QuoteFormField = typeof quoteFormFields.$inferSelect;

export type InsertQuoteFormResponse = z.infer<typeof insertQuoteFormResponseSchema>;
export type QuoteFormResponse = typeof quoteFormResponses.$inferSelect;

// Relations
export const quoteFormFieldsRelations = relations(quoteFormFields, ({ one, many }) => ({
  quote: one(quotes, {
    fields: [quoteFormFields.quoteId],
    references: [quotes.id],
  }),
  responses: many(quoteFormResponses),
}));

export const quoteFormResponsesRelations = relations(quoteFormResponses, ({ one }) => ({
  quote: one(quotes, {
    fields: [quoteFormResponses.quoteId],
    references: [quotes.id],
  }),
  field: one(quoteFormFields, {
    fields: [quoteFormResponses.fieldId],
    references: [quoteFormFields.id],
  }),
}));

export const quotesFormFieldsRelations = relations(quotes, ({ many }) => ({
  formFields: many(quoteFormFields),
  formResponses: many(quoteFormResponses),
}));