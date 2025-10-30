import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import { migrateProposalsToProduction } from './migrations/migrate-proposals';

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });

// Initialize default subscription tiers
async function initializeSubscriptionTiers() {
  try {
    console.log("=== SUBSCRIPTION TIERS INITIALIZATION ===");
    
    // Check if tiers already exist
    const existingTiers = await db.select().from(schema.subscriptionTiers);
    
    if (existingTiers.length > 0) {
      console.log("✓ Subscription tiers already initialized. Skipping.");
      return;
    }
    
    console.log("Initializing default subscription tiers...");
    
    // Create default tiers
    const defaultTiers = [
      {
        tier: "free",
        name: "Free",
        price: "0",
        quotesLimit: 10,
        features: ["10 quotes per month", "Basic quote management", "Client management", "Email support"],
        isEnabled: true,
      },
      {
        tier: "premium",
        name: "Premium",
        price: "29",
        quotesLimit: -1, // -1 means unlimited
        features: ["Unlimited quotes", "API access", "Priority support", "Advanced features"],
        isEnabled: true,
      },
      {
        tier: "vip",
        name: "VIP",
        price: "99",
        quotesLimit: -1, // -1 means unlimited
        features: ["Everything in Premium", "Custom templates", "Dedicated account manager", "White-label options"],
        isEnabled: true,
      },
    ];
    
    for (const tier of defaultTiers) {
      await db.insert(schema.subscriptionTiers).values(tier);
      console.log(`✓ Created ${tier.name} tier: $${tier.price}/month`);
    }
    
    console.log("✓ Subscription tiers initialized successfully!");
  } catch (error) {
    console.error("Error initializing subscription tiers:", error);
  }
}

// Auto-create tables (for development)
export async function initializeDatabase() {
  console.log("Initializing database...");

  // Test database connection first
  try {
    const result = await pool.query('SELECT 1 as test');
    console.log("Database connection successful:", result.rows[0]);
  } catch (error) {
    console.error("Database connection failed:", error);
    console.error("Connection string:", process.env.DATABASE_URL ? "SET" : "NOT SET");
    throw new Error(`Database connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  try {
    // Create tables if they don't exist
    await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS companies (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        postal_code TEXT,
        country TEXT DEFAULT 'Philippines',
        logo TEXT,
        auto_populate_from_section BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Add auto_populate_from_section column if it doesn't exist
    try {
      await db.execute(`
        ALTER TABLE companies 
        ADD COLUMN IF NOT EXISTS auto_populate_from_section BOOLEAN DEFAULT TRUE;
      `);
    } catch (error) {
      console.log("auto_populate_from_section column may already exist");
    }

    await db.execute(`
      CREATE TABLE IF NOT EXISTS clients (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        postal_code TEXT,
        country TEXT DEFAULT 'Philippines',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS quotes (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        client_id VARCHAR NOT NULL REFERENCES clients(id),
        number TEXT NOT NULL UNIQUE,
        public_token VARCHAR UNIQUE DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        subtotal DECIMAL(10,2) DEFAULT 0,
        tax_rate DECIMAL(5,2) DEFAULT 0,
        tax_amount DECIMAL(10,2) DEFAULT 0,
        discount_percent DECIMAL(5,2) DEFAULT 0,
        discount_amount DECIMAL(10,2) DEFAULT 0,
        shipping_cost DECIMAL(10,2) DEFAULT 0,
        total DECIMAL(10,2) DEFAULT 0,
        terms TEXT,
        notes TEXT,
        valid_until TIMESTAMP,
        has_shipping BOOLEAN DEFAULT FALSE,
        shipped_from_name TEXT,
        shipped_from_country TEXT,
        shipped_from_address TEXT,
        shipped_from_city TEXT,
        shipped_from_state TEXT,
        shipped_from_postal_code TEXT,
        shipped_to_name TEXT,
        shipped_to_country TEXT,
        shipped_to_address TEXT,
        shipped_to_city TEXT,
        shipped_to_state TEXT,
        shipped_to_postal_code TEXT,
        shipped_to_same_as_client BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Add missing columns to existing quotes table (one by one to avoid syntax issues)
    try {
      await db.execute(`
        ALTER TABLE quotes 
        ADD COLUMN IF NOT EXISTS discount_percent DECIMAL(5,2) DEFAULT 0;
      `);
    } catch (error) {
      console.log("discount_percent column may already exist");
    }

    try {
      await db.execute(`
        ALTER TABLE quotes 
        ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0;
      `);
    } catch (error) {
      console.log("discount_amount column may already exist");
    }

    try {
      await db.execute(`
        ALTER TABLE quotes 
        ADD COLUMN IF NOT EXISTS shipping_cost DECIMAL(10,2) DEFAULT 0;
      `);
    } catch (error) {
      console.log("shipping_cost column may already exist");
    }

    // Migrate to per-client quote numbering (user_id + client_id + number)
    try {
      // Drop old constraints if they exist
      await db.execute(`
        ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_user_id_number_unique;
      `);

      await db.execute(`
        ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_number_unique;
      `);

      await db.execute(`
        ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_client_id_number_unique;
      `);

      // Add new per-client unique constraint (user_id + client_id + number)
      await db.execute(`
        DO $$ 
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint 
            WHERE conname = 'quotes_user_id_client_id_number_unique'
          ) THEN
            ALTER TABLE quotes ADD CONSTRAINT quotes_user_id_client_id_number_unique UNIQUE (user_id, client_id, number);
          END IF;
        END $$;
      `);
      console.log("Quote numbering constraint migrated to per-client successfully");
    } catch (error) {
      console.log("Quote numbering constraint migration note:", error);
    }

    await db.execute(`
      CREATE TABLE IF NOT EXISTS line_items (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        quote_id VARCHAR NOT NULL REFERENCES quotes(id),
        description TEXT NOT NULL,
        details TEXT,
        quantity DECIMAL(10,2) NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        total DECIMAL(10,2) NOT NULL,
        unit TEXT DEFAULT 'ea',
        sort_order INTEGER DEFAULT 0
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS pricing_rules (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        base_price DECIMAL(10,2) NOT NULL,
        markup DECIMAL(5,2) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        name TEXT NOT NULL,
        key TEXT NOT NULL UNIQUE,
        is_active BOOLEAN DEFAULT TRUE,
        type TEXT DEFAULT 'default',
        created_at TIMESTAMP DEFAULT NOW(),
        last_used_at TIMESTAMP
      );
    `);

    // Add type column if it doesn't exist
    try {
      await db.execute(`
        ALTER TABLE api_keys 
        ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'default';
      `);
    } catch (error) {
      console.log("type column may already exist");
    }

    await db.execute(`
      CREATE TABLE IF NOT EXISTS subscription_tiers (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        tier TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        price DECIMAL(10,2) NOT NULL DEFAULT 0,
        is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
        quotes_limit INTEGER NOT NULL DEFAULT 10,
        features TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("Database tables created successfully");
    
    // Initialize default subscription tiers if they don't exist
    await initializeSubscriptionTiers();
    
    // Run data migration for proposals (automatic on deployment)
    // This is idempotent and safe to run multiple times
    if (process.env.NODE_ENV === 'production' || process.env.DATABASE_URL) {
      await migrateProposalsToProduction(pool);
    }
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}