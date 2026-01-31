/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Case Management Routes Module
 * 
 * This module handles all case-related endpoints:
 * - Case CRUD operations
 * - Case parties management
 * - Case notes
 * - Case reassignment
 * - Case stage management
 * - Hearing management
 * 
 * All operations enforce multi-tenant data isolation
 * 
 * @module routes/caseRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, verifyCaseOwnership, sanitizeUser } from "../middleware/auth";
import { 
  insertCaseSchema, insertHearingSchema, insertCaseNoteSchema,
  insertCasePartySchema, insertCaseStageHistorySchema, insertCaseReassignmentSchema
} from "@shared/schema";
import * as auditService from "../services/auditService";

/**
 * Registers all case management routes
 * 
 * @param app - Express application instance
 */
export function registerCaseRoutes(app: Express): void {
  
  /**
   * GET /api/cases
   * Retrieves all cases for the current tenant
   * Includes lawyer information for each case
   */
  app.get("/api/cases", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const cases = await storage.getCases(tenantId);
      
      // Enrich cases with lawyer information
      const casesWithLawyers = await Promise.all(
        cases.map(async (caseData) => {
          if (caseData.lawyerId) {
            const lawyer = await storage.getLawyer(caseData.lawyerId);
            return { ...caseData, lawyer };
          }
          return { ...caseData, lawyer: null };
        })
      );

      res.json(casesWithLawyers);
    } catch (error) {
      console.error("Get cases error:", error);
      res.status(500).json({ error: "Failed to retrieve cases" });
    }
  });

  /**
   * GET /api/cases/:id
   * Retrieves a single case with full details
   * Includes: lawyer, parties, hearings, documents, notes, stage history
   */
  app.get("/api/cases/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      // Verify case ownership
      if (!await verifyCaseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const caseData = await storage.getCase(id);
      if (!caseData) {
        return res.status(404).json({ error: "Case not found" });
      }

      // Get related data
      const [lawyer, parties, hearings, documents, notes, stageHistory, collaterals, expenses, milestones, recoveries] = await Promise.all([
        caseData.lawyerId ? storage.getLawyer(caseData.lawyerId) : null,
        storage.getCaseParties(id),
        storage.getHearings(tenantId, id),
        storage.getDocuments(tenantId, id),
        storage.getCaseNotes(id),
        storage.getCaseStageHistory(id),
        storage.getCollaterals(id),
        storage.getExpenses(id),
        storage.getMilestones(id),
        storage.getRecoveries(id),
      ]);

      res.json({
        ...caseData,
        lawyer,
        parties,
        hearings,
        documents,
        notes,
        stageHistory,
        collaterals,
        expenses,
        milestones,
        recoveries,
      });
    } catch (error) {
      console.error("Get case error:", error);
      res.status(500).json({ error: "Failed to retrieve case" });
    }
  });

  /**
   * POST /api/cases
   * Creates a new court case
   */
  app.post("/api/cases", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      // Validate request body
      const validation = insertCaseSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const newCase = await storage.createCase(validation.data);

      // Log case creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "case_created",
        severity: "info",
        resource: "case",
        resourceId: newCase.id,
        action: "create",
        description: `Case created: ${newCase.caseNumber}`,
        newValue: newCase,
      });

      res.status(201).json(newCase);
    } catch (error) {
      console.error("Create case error:", error);
      res.status(500).json({ error: "Failed to create case" });
    }
  });

  /**
   * PATCH /api/cases/:id
   * Updates an existing case
   */
  app.patch("/api/cases/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      // Verify case ownership
      if (!await verifyCaseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const oldCase = await storage.getCase(id);
      const updatedCase = await storage.updateCase(id, req.body);

      if (!updatedCase) {
        return res.status(404).json({ error: "Case not found" });
      }

      // Log case update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "case_updated",
        severity: "info",
        resource: "case",
        resourceId: id,
        action: "update",
        description: `Case updated: ${updatedCase.caseNumber}`,
        oldValue: oldCase,
        newValue: updatedCase,
      });

      res.json(updatedCase);
    } catch (error) {
      console.error("Update case error:", error);
      res.status(500).json({ error: "Failed to update case" });
    }
  });

  /**
   * POST /api/cases/:id/parties
   * Adds a party to a case (plaintiff, defendant, etc.)
   */
  app.post("/api/cases/:id/parties", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      // Verify case ownership
      if (!await verifyCaseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const validation = insertCasePartySchema.safeParse({ ...req.body, caseId: id });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const party = await storage.createCaseParty(validation.data);
      res.status(201).json(party);
    } catch (error) {
      console.error("Add party error:", error);
      res.status(500).json({ error: "Failed to add party" });
    }
  });

  /**
   * POST /api/cases/:id/notes
   * Adds a note to a case
   */
  app.post("/api/cases/:id/notes", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      // Verify case ownership
      if (!await verifyCaseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const validation = insertCaseNoteSchema.safeParse({ 
        ...req.body, 
        caseId: id,
        createdBy: req.session.userId,
      });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const note = await storage.createCaseNote(validation.data);
      res.status(201).json(note);
    } catch (error) {
      console.error("Add note error:", error);
      res.status(500).json({ error: "Failed to add note" });
    }
  });

  /**
   * POST /api/cases/:id/reassign
   * Reassigns a case to a different lawyer
   * Records the reassignment history
   */
  app.post("/api/cases/:id/reassign", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { newLawyerId, reason } = req.body;

      // Verify case ownership
      if (!await verifyCaseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const caseData = await storage.getCase(id);
      if (!caseData) {
        return res.status(404).json({ error: "Case not found" });
      }

      const previousLawyerId = caseData.lawyerId;

      // Create reassignment record
      await storage.createCaseReassignment({
        caseId: id,
        previousLawyerId: previousLawyerId || null,
        newLawyerId,
        reason,
        reassignedBy: req.session.userId || null,
      });

      // Update case with new lawyer
      await storage.updateCase(id, { lawyerId: newLawyerId });

      // Log reassignment
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "case_reassigned",
        severity: "info",
        resource: "case",
        resourceId: id,
        action: "update",
        description: `Case ${caseData.caseNumber} reassigned`,
        oldValue: { lawyerId: previousLawyerId },
        newValue: { lawyerId: newLawyerId },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Reassign case error:", error);
      res.status(500).json({ error: "Failed to reassign case" });
    }
  });

  /**
   * PATCH /api/cases/:id/stage
   * Updates the case stage and records history
   */
  app.patch("/api/cases/:id/stage", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { stage, notes } = req.body;

      // Verify case ownership
      if (!await verifyCaseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const caseData = await storage.getCase(id);
      if (!caseData) {
        return res.status(404).json({ error: "Case not found" });
      }

      const previousStage = caseData.currentStage;

      // Create stage history record
      await storage.createCaseStageHistory({
        caseId: id,
        previousStage: previousStage || null,
        newStage: stage,
        changedBy: req.session.userId || null,
        notes,
      });

      // Update case stage
      await storage.updateCase(id, { 
        currentStage: stage,
        stageUpdatedAt: new Date(),
        stageNotes: notes,
      });

      // Log stage change
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "case_stage_changed",
        severity: "info",
        resource: "case",
        resourceId: id,
        action: "update",
        description: `Case ${caseData.caseNumber} stage changed from ${previousStage} to ${stage}`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Update stage error:", error);
      res.status(500).json({ error: "Failed to update case stage" });
    }
  });

  /**
   * POST /api/stage-history
   * Creates a case stage history entry
   */
  app.post("/api/stage-history", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertCaseStageHistorySchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      // Verify case ownership
      if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const history = await storage.createCaseStageHistory(validation.data);
      res.status(201).json(history);
    } catch (error) {
      console.error("Create stage history error:", error);
      res.status(500).json({ error: "Failed to create stage history" });
    }
  });

  // ============================================================
  // HEARING ROUTES
  // ============================================================

  /**
   * GET /api/hearings
   * Retrieves all hearings for the current tenant
   */
  app.get("/api/hearings", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const hearings = await storage.getHearings(tenantId);
      res.json(hearings);
    } catch (error) {
      console.error("Get hearings error:", error);
      res.status(500).json({ error: "Failed to retrieve hearings" });
    }
  });

  /**
   * POST /api/hearings
   * Creates a new hearing
   */
  app.post("/api/hearings", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertHearingSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      // Verify case ownership if caseId provided
      if (validation.data.caseId) {
        if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
          return res.status(403).json({ error: "Access denied" });
        }
      }

      const hearing = await storage.createHearing(validation.data);
      res.status(201).json(hearing);
    } catch (error) {
      console.error("Create hearing error:", error);
      res.status(500).json({ error: "Failed to create hearing" });
    }
  });

  /**
   * PATCH /api/hearings/:id
   * Updates an existing hearing
   */
  app.patch("/api/hearings/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      
      // Get hearing to verify access
      const hearing = await storage.getHearing(id);
      if (!hearing) {
        return res.status(404).json({ error: "Hearing not found" });
      }

      if (hearing.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const updatedHearing = await storage.updateHearing(id, req.body);
      res.json(updatedHearing);
    } catch (error) {
      console.error("Update hearing error:", error);
      res.status(500).json({ error: "Failed to update hearing" });
    }
  });
}
