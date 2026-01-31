/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Document Management Routes Module
 * 
 * This module handles all document-related endpoints:
 * - Document CRUD operations
 * - Document upload with processing
 * - Document categorization
 * - Version management
 * 
 * Supports encryption and compression based on tenant settings
 * 
 * @module routes/documentRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, verifyCaseOwnership } from "../middleware/auth";
import { insertDocumentSchema } from "@shared/schema";
import * as auditService from "../services/auditService";

/**
 * Registers all document management routes
 * 
 * @param app - Express application instance
 */
export function registerDocumentRoutes(app: Express): void {
  
  /**
   * GET /api/documents
   * Retrieves all documents for the current tenant
   * Optionally filtered by case ID
   */
  app.get("/api/documents", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { caseId } = req.query;
      
      // If filtering by case, verify ownership
      if (caseId && typeof caseId === "string") {
        if (!await verifyCaseOwnership(caseId, tenantId)) {
          return res.status(403).json({ error: "Access denied" });
        }
      }

      const documents = await storage.getDocuments(tenantId, caseId as string | undefined);
      res.json(documents);
    } catch (error) {
      console.error("Get documents error:", error);
      res.status(500).json({ error: "Failed to retrieve documents" });
    }
  });

  /**
   * GET /api/documents/:id
   * Retrieves a single document by ID
   */
  app.get("/api/documents/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const document = await storage.getDocument(id);

      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (document.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(document);
    } catch (error) {
      console.error("Get document error:", error);
      res.status(500).json({ error: "Failed to retrieve document" });
    }
  });

  /**
   * POST /api/documents
   * Creates a new document record
   * Note: Actual file upload is handled by object storage routes
   */
  app.post("/api/documents", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertDocumentSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      // Verify case ownership if caseId provided
      if (validation.data.caseId) {
        if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
          return res.status(403).json({ error: "Access denied" });
        }
      }

      const document = await storage.createDocument(validation.data);

      // Log document creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "document_created",
        severity: "info",
        resource: "document",
        resourceId: document.id,
        action: "create",
        description: `Document uploaded: ${document.title}`,
      });

      res.status(201).json(document);
    } catch (error) {
      console.error("Create document error:", error);
      res.status(500).json({ error: "Failed to create document" });
    }
  });

  /**
   * PATCH /api/documents/:id
   * Updates an existing document
   */
  app.patch("/api/documents/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const document = await storage.getDocument(id);

      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (document.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const updatedDocument = await storage.updateDocument(id, req.body);
      res.json(updatedDocument);
    } catch (error) {
      console.error("Update document error:", error);
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  /**
   * DELETE /api/documents/:id
   * Deletes a document
   */
  app.delete("/api/documents/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const document = await storage.getDocument(id);

      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (document.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteDocument(id);

      // Log document deletion
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "document_deleted",
        severity: "info",
        resource: "document",
        resourceId: id,
        action: "delete",
        description: `Document deleted: ${document.title}`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Delete document error:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });
}
