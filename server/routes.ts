import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCompanySchema, insertClientSchema, insertQuoteSchema, insertLineItemSchema, updateCompanySchema, updateClientSchema, updateQuoteSchema, updateLineItemSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import session from "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(session({
    secret: process.env.SESSION_SECRET || "your-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: false, // Set to true in production with HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Auth middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByUsername(userData.username) || 
                          await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword
      });

      req.session.userId = user.id;
      res.json({ user: { ...user, password: undefined } });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      req.session.userId = user.id;
      res.json({ user: { ...user, password: undefined } });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ user: { ...user, password: undefined } });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Company routes
  app.get("/api/company", requireAuth, async (req, res) => {
    try {
      const company = await storage.getCompanyByUserId(req.session.userId!);
      res.json({ company });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/company", requireAuth, async (req, res) => {
    try {
      const companyData = insertCompanySchema.parse({
        ...req.body,
        userId: req.session.userId!
      });
      
      const company = await storage.createCompany(companyData);
      res.json({ company });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/company/:id", requireAuth, async (req, res) => {
    try {
      const updateData = updateCompanySchema.parse(req.body);
      const company = await storage.updateCompany(req.params.id, updateData, req.session.userId!);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json({ company });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Client routes
  app.get("/api/clients", requireAuth, async (req, res) => {
    try {
      const clients = await storage.getClientsByUserId(req.session.userId!);
      res.json({ clients });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/clients", requireAuth, async (req, res) => {
    try {
      const clientData = insertClientSchema.parse({
        ...req.body,
        userId: req.session.userId!
      });
      
      const client = await storage.createClient(clientData);
      res.json({ client });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/clients/:id", requireAuth, async (req, res) => {
    try {
      const updateData = updateClientSchema.parse(req.body);
      const client = await storage.updateClient(req.params.id, updateData, req.session.userId!);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json({ client });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/clients/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteClient(req.params.id, req.session.userId!);
      if (!success) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json({ success });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Quote routes
  app.get("/api/quotes", requireAuth, async (req, res) => {
    try {
      const quotes = await storage.getQuotesByUserId(req.session.userId!);
      res.json({ quotes });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/quotes/:id", requireAuth, async (req, res) => {
    try {
      const quote = await storage.getQuote(req.params.id, req.session.userId!);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ quote });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/quotes/public/:token", async (req, res) => {
    try {
      const quote = await storage.getQuoteByToken(req.params.token);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ quote });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/quotes", requireAuth, async (req, res) => {
    try {
      const number = await storage.getNextQuoteNumber(req.session.userId!);
      
      // Handle date conversion for validUntil
      const requestData = { ...req.body };
      if (requestData.validUntil && typeof requestData.validUntil === 'string') {
        requestData.validUntil = new Date(requestData.validUntil);
      }
      
      const quoteData = insertQuoteSchema.parse({
        ...requestData,
        userId: req.session.userId!,
        number
      });
      
      const quote = await storage.createQuote(quoteData);
      res.json({ quote });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/quotes/:id", requireAuth, async (req, res) => {
    try {
      // Handle date conversion for validUntil
      const requestData = { ...req.body };
      if (requestData.validUntil && typeof requestData.validUntil === 'string') {
        requestData.validUntil = new Date(requestData.validUntil);
      }
      
      const updateData = updateQuoteSchema.parse(requestData);
      const quote = await storage.updateQuote(req.params.id, updateData, req.session.userId!);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ quote });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/quotes/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteQuote(req.params.id, req.session.userId!);
      if (!success) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ success });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Line item routes
  app.post("/api/quotes/:quoteId/line-items", requireAuth, async (req, res) => {
    try {
      const lineItemData = insertLineItemSchema.parse({
        ...req.body,
        quoteId: req.params.quoteId
      });
      
      const lineItem = await storage.createLineItem(lineItemData, req.session.userId!);
      res.json({ lineItem });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/line-items/:id", requireAuth, async (req, res) => {
    try {
      const updateData = updateLineItemSchema.parse(req.body);
      const lineItem = await storage.updateLineItem(req.params.id, updateData, req.session.userId!);
      if (!lineItem) {
        return res.status(404).json({ message: "Line item not found" });
      }
      res.json({ lineItem });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/line-items/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteLineItem(req.params.id, req.session.userId!);
      if (!success) {
        return res.status(404).json({ message: "Line item not found" });
      }
      res.json({ success });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
