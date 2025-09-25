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
    console.log("Checking for existing admin account...");
    const [existingAdmin] = await db.select().from(users).where(eq(users.username, "quote-admin"));
    
    if (!existingAdmin) {
      console.log("No admin found, creating admin account...");
      const hashedPassword = await bcrypt.hash("password123", 12);
      
      const [newAdmin] = await db.insert(users).values({
        username: "quote-admin",
        email: "admin@quotes.com", 
        password: hashedPassword,
        role: "admin"
      }).returning();
      
      console.log("✅ Admin account created successfully!");
      console.log("Username: quote-admin");
      console.log("Password: password123");
      console.log("Admin ID:", newAdmin.id);
    } else {
      console.log("✅ Admin account already exists:", existingAdmin.username);
    }
  } catch (error) {
    console.error("❌ Failed to initialize admin account:", error);
    
    // Retry after a short delay in case of connection issues
    setTimeout(() => {
      console.log("Retrying admin initialization...");
      initializeAdmin();
    }, 5000);
  }
}

// Initialize admin with a small delay to ensure database is ready
setTimeout(() => {
  initializeAdmin();
}, 1000);
