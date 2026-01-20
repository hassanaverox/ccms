import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertCaseSchema, insertHearingSchema, insertDocumentSchema, insertLawyerSchema, insertCaseNoteSchema, insertAlertSchema, insertCasePartySchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // For demo, we'll use a default tenant ID
  const getDefaultTenantId = async () => {
    const tenants = await storage.getTenants();
    return tenants[0]?.id || "";
  };

  // Dashboard metrics
  app.get("/api/dashboard/metrics", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const metrics = await storage.getDashboardMetrics(tenantId);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching dashboard metrics:", error);
      res.status(500).json({ error: "Failed to fetch dashboard metrics" });
    }
  });

  // Tenants
  app.get("/api/tenants", async (req, res) => {
    try {
      const tenants = await storage.getTenants();
      res.json(tenants);
    } catch (error) {
      console.error("Error fetching tenants:", error);
      res.status(500).json({ error: "Failed to fetch tenants" });
    }
  });

  // Courts
  app.get("/api/courts", async (req, res) => {
    try {
      const courts = await storage.getCourts();
      res.json(courts);
    } catch (error) {
      console.error("Error fetching courts:", error);
      res.status(500).json({ error: "Failed to fetch courts" });
    }
  });

  // Cases
  app.get("/api/cases", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const cases = await storage.getCases(tenantId);
      res.json(cases);
    } catch (error) {
      console.error("Error fetching cases:", error);
      res.status(500).json({ error: "Failed to fetch cases" });
    }
  });

  app.get("/api/cases/:id", async (req, res) => {
    try {
      const caseData = await storage.getCase(req.params.id);
      if (!caseData) {
        return res.status(404).json({ error: "Case not found" });
      }
      res.json(caseData);
    } catch (error) {
      console.error("Error fetching case:", error);
      res.status(500).json({ error: "Failed to fetch case" });
    }
  });

  app.post("/api/cases", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      
      // Convert date strings to Date objects before validation
      const body: Record<string, any> = { ...req.body };
      if (body.filingDate) body.filingDate = new Date(body.filingDate);
      if (body.nextHearingDate) body.nextHearingDate = new Date(body.nextHearingDate);
      
      // Validate with Zod schema
      const validation = insertCaseSchema.omit({ id: true, tenantId: true, createdAt: true, updatedAt: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }

      const newCase = await storage.createCase({
        ...validation.data,
        tenantId,
      } as any);
      res.status(201).json(newCase);
    } catch (error) {
      console.error("Error creating case:", error);
      res.status(500).json({ error: "Failed to create case" });
    }
  });

  app.patch("/api/cases/:id", async (req, res) => {
    try {
      // Convert date strings to Date objects before validation
      const body: Record<string, any> = { ...req.body };
      if (body.filingDate) body.filingDate = new Date(body.filingDate);
      if (body.nextHearingDate) body.nextHearingDate = new Date(body.nextHearingDate);
      const validation = insertCaseSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateCase(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Case not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating case:", error);
      res.status(500).json({ error: "Failed to update case" });
    }
  });

  app.delete("/api/cases/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteCase(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Case not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting case:", error);
      res.status(500).json({ error: "Failed to delete case" });
    }
  });

  // Case Parties
  app.get("/api/cases/:id/parties", async (req, res) => {
    try {
      const parties = await storage.getCaseParties(req.params.id);
      res.json(parties);
    } catch (error) {
      console.error("Error fetching case parties:", error);
      res.status(500).json({ error: "Failed to fetch case parties" });
    }
  });

  app.post("/api/cases/:id/parties", async (req, res) => {
    try {
      const body: Record<string, any> = { ...req.body };
      const validation = insertCasePartySchema.omit({ id: true, caseId: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const party = await storage.createCaseParty({
        ...validation.data,
        caseId: req.params.id,
      } as any);
      res.status(201).json(party);
    } catch (error) {
      console.error("Error creating case party:", error);
      res.status(500).json({ error: "Failed to create case party" });
    }
  });

  // Case Notes
  app.get("/api/cases/:id/notes", async (req, res) => {
    try {
      const notes = await storage.getCaseNotes(req.params.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching case notes:", error);
      res.status(500).json({ error: "Failed to fetch case notes" });
    }
  });

  app.post("/api/cases/:id/notes", async (req, res) => {
    try {
      const body: Record<string, any> = { ...req.body };
      const validation = insertCaseNoteSchema.omit({ id: true, caseId: true, createdAt: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const note = await storage.createCaseNote({
        ...validation.data,
        caseId: req.params.id,
      } as any);
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating case note:", error);
      res.status(500).json({ error: "Failed to create case note" });
    }
  });

  // Hearings
  app.get("/api/hearings", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const hearings = await storage.getHearings(tenantId);
      res.json(hearings);
    } catch (error) {
      console.error("Error fetching hearings:", error);
      res.status(500).json({ error: "Failed to fetch hearings" });
    }
  });

  app.get("/api/cases/:id/hearings", async (req, res) => {
    try {
      const hearings = await storage.getHearingsByCase(req.params.id);
      res.json(hearings);
    } catch (error) {
      console.error("Error fetching case hearings:", error);
      res.status(500).json({ error: "Failed to fetch case hearings" });
    }
  });

  app.post("/api/hearings", async (req, res) => {
    try {
      // Convert hearingDate string to Date object for validation
      const body: Record<string, any> = { ...req.body };
      if (body.hearingDate) body.hearingDate = new Date(body.hearingDate);
      const validation = insertHearingSchema.omit({ id: true, createdAt: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const hearing = await storage.createHearing(validation.data as any);
      res.status(201).json(hearing);
    } catch (error) {
      console.error("Error creating hearing:", error);
      res.status(500).json({ error: "Failed to create hearing" });
    }
  });

  app.patch("/api/hearings/:id", async (req, res) => {
    try {
      // Convert hearingDate string to Date object if provided
      const body: Record<string, any> = { ...req.body };
      if (body.hearingDate) body.hearingDate = new Date(body.hearingDate);
      const validation = insertHearingSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateHearing(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Hearing not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating hearing:", error);
      res.status(500).json({ error: "Failed to update hearing" });
    }
  });

  // Documents
  app.get("/api/documents", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const documents = await storage.getDocuments(tenantId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.get("/api/cases/:id/documents", async (req, res) => {
    try {
      const documents = await storage.getDocumentsByCase(req.params.id);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching case documents:", error);
      res.status(500).json({ error: "Failed to fetch case documents" });
    }
  });

  app.post("/api/documents", async (req, res) => {
    try {
      const body: Record<string, any> = { ...req.body };
      const validation = insertDocumentSchema.omit({ id: true, uploadedAt: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const document = await storage.createDocument(validation.data as any);
      res.status(201).json(document);
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(500).json({ error: "Failed to create document" });
    }
  });

  app.delete("/api/documents/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteDocument(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  // Lawyers
  app.get("/api/lawyers", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const lawyers = await storage.getLawyers(tenantId);
      res.json(lawyers);
    } catch (error) {
      console.error("Error fetching lawyers:", error);
      res.status(500).json({ error: "Failed to fetch lawyers" });
    }
  });

  app.get("/api/lawyers/:id", async (req, res) => {
    try {
      const lawyer = await storage.getLawyer(req.params.id);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      res.json(lawyer);
    } catch (error) {
      console.error("Error fetching lawyer:", error);
      res.status(500).json({ error: "Failed to fetch lawyer" });
    }
  });

  app.post("/api/lawyers", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const body: Record<string, any> = { ...req.body };
      const validation = insertLawyerSchema.omit({ id: true, tenantId: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const lawyer = await storage.createLawyer({
        ...validation.data,
        tenantId,
      } as any);
      res.status(201).json(lawyer);
    } catch (error) {
      console.error("Error creating lawyer:", error);
      res.status(500).json({ error: "Failed to create lawyer" });
    }
  });

  app.patch("/api/lawyers/:id", async (req, res) => {
    try {
      const body: Record<string, any> = { ...req.body };
      const validation = insertLawyerSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateLawyer(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating lawyer:", error);
      res.status(500).json({ error: "Failed to update lawyer" });
    }
  });

  // Alerts
  app.get("/api/alerts", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      const alerts = await storage.getAlerts(tenantId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ error: "Failed to fetch alerts" });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const tenantId = await getDefaultTenantId();
      // Convert alertDate string to Date object before validation
      const body: Record<string, any> = { ...req.body };
      if (body.alertDate) body.alertDate = new Date(body.alertDate);
      const validation = insertAlertSchema.omit({ id: true, tenantId: true, createdAt: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const alert = await storage.createAlert({
        ...validation.data,
        tenantId,
      } as any);
      res.status(201).json(alert);
    } catch (error) {
      console.error("Error creating alert:", error);
      res.status(500).json({ error: "Failed to create alert" });
    }
  });

  app.patch("/api/alerts/:id", async (req, res) => {
    try {
      // Convert alertDate string to Date object if provided
      const body: Record<string, any> = { ...req.body };
      if (body.alertDate) body.alertDate = new Date(body.alertDate);
      const validation = insertAlertSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateAlert(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Alert not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating alert:", error);
      res.status(500).json({ error: "Failed to update alert" });
    }
  });

  app.patch("/api/alerts/:id/read", async (req, res) => {
    try {
      const updated = await storage.updateAlert(req.params.id, { isRead: true });
      if (!updated) {
        return res.status(404).json({ error: "Alert not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error marking alert as read:", error);
      res.status(500).json({ error: "Failed to update alert" });
    }
  });

  app.patch("/api/alerts/:id/dismiss", async (req, res) => {
    try {
      const updated = await storage.updateAlert(req.params.id, { isDismissed: true });
      if (!updated) {
        return res.status(404).json({ error: "Alert not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error dismissing alert:", error);
      res.status(500).json({ error: "Failed to update alert" });
    }
  });

  return httpServer;
}
