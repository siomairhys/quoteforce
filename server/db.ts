import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import * as schema from "@shared/schema";
const { users } = schema;

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });

// Initialize admin account directly in database
async function initializeAdmin() {
  try {
    const [existingAdmin] = await db.select().from(users).where(eq(users.username, "quote-admin"));
    
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash("password123", 12);
      
      await db.insert(users).values({
        username: "quote-admin",
        email: "admin@quotes.com", 
        password: hashedPassword,
        role: "admin"
      });
      
      console.log("Admin account created directly in database: username=quote-admin, password=password123");
    }
  } catch (error) {
    console.error("Failed to initialize admin account in database:", error);
  }
}

// Initialize admin on module load
initializeAdmin();
