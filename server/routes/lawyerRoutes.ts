/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Lawyer Management Routes Module
 * 
 * This module handles all lawyer-related endpoints:
 * - Lawyer CRUD operations
 * - Lawyer onboarding workflow
 * - Document management for lawyers
 * - Approval workflow
 * - Delisting functionality
 * 
 * Features multi-step configurable approval workflow
 * 
 * @module routes/lawyerRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, verifyLawyerOwnership } from "../middleware/auth";
import { insertLawyerSchema } from "@shared/schema";
import * as auditService from "../services/auditService";

/**
 * Registers all lawyer management routes
 * 
 * @param app - Express application instance
 */
export function registerLawyerRoutes(app: Express): void {
  
  /**
   * GET /api/lawyers
   * Retrieves all lawyers for the current tenant
   */
  app.get("/api/lawyers", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const lawyers = await storage.getLawyers(tenantId);
      res.json(lawyers);
    } catch (error) {
      console.error("Get lawyers error:", error);
      res.status(500).json({ error: "Failed to retrieve lawyers" });
    }
  });

  /**
   * GET /api/lawyers/:id
   * Retrieves a single lawyer with full details
   */
  app.get("/api/lawyers/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyLawyerOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const lawyer = await storage.getLawyer(id);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }

      // Get associated data
      const [documents, approvals, cases] = await Promise.all([
        storage.getLawyerDocuments(id),
        storage.getLawyerApprovals(id),
        storage.getCasesByLawyer(tenantId, id),
      ]);

      res.json({ ...lawyer, documents, approvals, cases });
    } catch (error) {
      console.error("Get lawyer error:", error);
      res.status(500).json({ error: "Failed to retrieve lawyer" });
    }
  });

  /**
   * POST /api/lawyers
   * Creates a new lawyer record
   */
  app.post("/api/lawyers", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertLawyerSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const lawyer = await storage.createLawyer(validation.data);

      // Log lawyer creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "lawyer_created",
        severity: "info",
        resource: "lawyer",
        resourceId: lawyer.id,
        action: "create",
        description: `Lawyer created: ${lawyer.name}`,
      });

      res.status(201).json(lawyer);
    } catch (error) {
      console.error("Create lawyer error:", error);
      res.status(500).json({ error: "Failed to create lawyer" });
    }
  });

  /**
   * PATCH /api/lawyers/:id
   * Updates an existing lawyer
   */
  app.patch("/api/lawyers/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyLawyerOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const lawyer = await storage.updateLawyer(id, req.body);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }

      // Log lawyer update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "lawyer_updated",
        severity: "info",
        resource: "lawyer",
        resourceId: id,
        action: "update",
        description: `Lawyer updated: ${lawyer.name}`,
      });

      res.json(lawyer);
    } catch (error) {
      console.error("Update lawyer error:", error);
      res.status(500).json({ error: "Failed to update lawyer" });
    }
  });

  /**
   * POST /api/lawyers/:id/initialize-workflow
   * Initializes the onboarding approval workflow for a lawyer
   * Creates approval steps based on tenant configuration
   */
  app.post("/api/lawyers/:id/initialize-workflow", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyLawyerOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get approval flow configuration
      const config = await storage.getApprovalFlowConfig(tenantId);
      if (!config || !config.steps || config.steps.length === 0) {
        return res.status(400).json({ error: "Approval workflow not configured" });
      }

      // Create approval steps
      const approvals = await storage.initializeLawyerApprovals(id, config.steps);

      // Update lawyer status to pending
      await storage.updateLawyer(id, { status: "pending" });

      res.json({ success: true, approvals });
    } catch (error) {
      console.error("Initialize workflow error:", error);
      res.status(500).json({ error: "Failed to initialize workflow" });
    }
  });

  /**
   * POST /api/lawyers/:id/documents
   * Associates a document with a lawyer
   */
  app.post("/api/lawyers/:id/documents", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyLawyerOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const document = await storage.createLawyerDocument({
        ...req.body,
        lawyerId: id,
      });

      res.status(201).json(document);
    } catch (error) {
      console.error("Add lawyer document error:", error);
      res.status(500).json({ error: "Failed to add document" });
    }
  });

  /**
   * POST /api/lawyers/:id/approvals
   * Creates an approval step for a lawyer
   */
  app.post("/api/lawyers/:id/approvals", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyLawyerOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const approval = await storage.createLawyerApproval({
        ...req.body,
        lawyerId: id,
      });

      res.status(201).json(approval);
    } catch (error) {
      console.error("Create approval error:", error);
      res.status(500).json({ error: "Failed to create approval" });
    }
  });

  /**
   * PATCH /api/lawyer-approvals/:id
   * Updates an approval step (approve/reject)
   */
  app.patch("/api/lawyer-approvals/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { status, comments } = req.body;

      const approval = await storage.getLawyerApproval(id);
      if (!approval) {
        return res.status(404).json({ error: "Approval not found" });
      }

      // Verify lawyer ownership
      if (!await verifyLawyerOwnership(approval.lawyerId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Update approval
      const updatedApproval = await storage.updateLawyerApproval(id, {
        status,
        comments,
        approvedBy: req.session.userId,
        approvedAt: new Date(),
      });

      // Check if all approvals are complete
      const allApprovals = await storage.getLawyerApprovals(approval.lawyerId);
      const allApproved = allApprovals.every(a => a.status === "approved");
      const anyRejected = allApprovals.some(a => a.status === "rejected");

      // Update lawyer status based on approvals
      if (anyRejected) {
        await storage.updateLawyer(approval.lawyerId, { status: "rejected" });
      } else if (allApproved) {
        await storage.updateLawyer(approval.lawyerId, { 
          status: "active",
          approvalDate: new Date(),
        });
      }

      // Log approval action
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "lawyer_approval_updated",
        severity: "info",
        resource: "lawyer_approval",
        resourceId: id,
        action: "update",
        description: `Lawyer approval step ${status}`,
      });

      res.json(updatedApproval);
    } catch (error) {
      console.error("Update approval error:", error);
      res.status(500).json({ error: "Failed to update approval" });
    }
  });

  /**
   * POST /api/lawyers/:id/delist
   * Delists a lawyer from the panel
   */
  app.post("/api/lawyers/:id/delist", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { reason, remarks } = req.body;

      if (!await verifyLawyerOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const lawyer = await storage.updateLawyer(id, {
        status: "delisted",
        delistingReason: reason,
        delistingDate: new Date(),
        delistingRemarks: remarks,
      });

      // Log delisting
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "lawyer_delisted",
        severity: "medium",
        resource: "lawyer",
        resourceId: id,
        action: "update",
        description: `Lawyer ${lawyer?.name} delisted: ${reason}`,
      });

      res.json({ success: true, lawyer });
    } catch (error) {
      console.error("Delist lawyer error:", error);
      res.status(500).json({ error: "Failed to delist lawyer" });
    }
  });

  /**
   * GET /api/pending-approvals
   * Retrieves all pending lawyer approvals for the current user
   */
  app.get("/api/pending-approvals", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const approvals = await storage.getPendingApprovalsForUser(tenantId, userId);
      res.json(approvals);
    } catch (error) {
      console.error("Get pending approvals error:", error);
      res.status(500).json({ error: "Failed to retrieve approvals" });
    }
  });
}
