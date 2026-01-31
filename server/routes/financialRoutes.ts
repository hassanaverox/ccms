/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Financial Management Routes Module
 * 
 * This module handles all financial-related endpoints:
 * - Collateral management (property, vehicles, securities)
 * - Case expenses tracking
 * - Fee milestones management
 * - Recovery tracking
 * 
 * All amounts are in PKR (Pakistani Rupees)
 * 
 * @module routes/financialRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, verifyCaseOwnership, verifyCollateralOwnership, verifyExpenseOwnership, verifyMilestoneOwnership, verifyRecoveryOwnership } from "../middleware/auth";
import { insertCollateralSchema, insertCaseExpenseSchema, insertFeeMilestoneSchema, insertRecoverySchema } from "@shared/schema";
import * as auditService from "../services/auditService";

/**
 * Registers all financial management routes
 * 
 * @param app - Express application instance
 */
export function registerFinancialRoutes(app: Express): void {
  
  // ============================================================
  // COLLATERAL ROUTES
  // ============================================================

  /**
   * GET /api/collaterals
   * Retrieves all collaterals for a case
   */
  app.get("/api/collaterals", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { caseId } = req.query;
      if (!caseId || typeof caseId !== "string") {
        return res.status(400).json({ error: "Case ID is required" });
      }

      if (!await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const collaterals = await storage.getCollaterals(caseId);
      res.json(collaterals);
    } catch (error) {
      console.error("Get collaterals error:", error);
      res.status(500).json({ error: "Failed to retrieve collaterals" });
    }
  });

  /**
   * POST /api/collaterals
   * Creates a new collateral record
   */
  app.post("/api/collaterals", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertCollateralSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const collateral = await storage.createCollateral(validation.data);

      // Log collateral creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "collateral_created",
        severity: "info",
        resource: "collateral",
        resourceId: collateral.id,
        action: "create",
        description: `Collateral created: ${collateral.collateralType}`,
      });

      res.status(201).json(collateral);
    } catch (error) {
      console.error("Create collateral error:", error);
      res.status(500).json({ error: "Failed to create collateral" });
    }
  });

  /**
   * PATCH /api/collaterals/:id
   * Updates an existing collateral record
   */
  app.patch("/api/collaterals/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyCollateralOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const collateral = await storage.updateCollateral(id, req.body);
      if (!collateral) {
        return res.status(404).json({ error: "Collateral not found" });
      }

      res.json(collateral);
    } catch (error) {
      console.error("Update collateral error:", error);
      res.status(500).json({ error: "Failed to update collateral" });
    }
  });

  /**
   * DELETE /api/collaterals/:id
   * Deletes a collateral record
   */
  app.delete("/api/collaterals/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyCollateralOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteCollateral(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete collateral error:", error);
      res.status(500).json({ error: "Failed to delete collateral" });
    }
  });

  // ============================================================
  // EXPENSE ROUTES
  // ============================================================

  /**
   * GET /api/expenses
   * Retrieves all expenses for a case
   */
  app.get("/api/expenses", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { caseId } = req.query;
      if (!caseId || typeof caseId !== "string") {
        return res.status(400).json({ error: "Case ID is required" });
      }

      if (!await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const expenses = await storage.getExpenses(caseId);
      res.json(expenses);
    } catch (error) {
      console.error("Get expenses error:", error);
      res.status(500).json({ error: "Failed to retrieve expenses" });
    }
  });

  /**
   * POST /api/expenses
   * Creates a new expense record
   */
  app.post("/api/expenses", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertCaseExpenseSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const expense = await storage.createExpense(validation.data);

      // Log expense creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "expense_created",
        severity: "info",
        resource: "expense",
        resourceId: expense.id,
        action: "create",
        description: `Expense created: ${expense.expenseType} - PKR ${expense.amount}`,
      });

      res.status(201).json(expense);
    } catch (error) {
      console.error("Create expense error:", error);
      res.status(500).json({ error: "Failed to create expense" });
    }
  });

  /**
   * PATCH /api/expenses/:id
   * Updates an existing expense record
   */
  app.patch("/api/expenses/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyExpenseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const expense = await storage.updateExpense(id, req.body);
      if (!expense) {
        return res.status(404).json({ error: "Expense not found" });
      }

      res.json(expense);
    } catch (error) {
      console.error("Update expense error:", error);
      res.status(500).json({ error: "Failed to update expense" });
    }
  });

  /**
   * DELETE /api/expenses/:id
   * Deletes an expense record
   */
  app.delete("/api/expenses/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyExpenseOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteExpense(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete expense error:", error);
      res.status(500).json({ error: "Failed to delete expense" });
    }
  });

  // ============================================================
  // FEE MILESTONE ROUTES
  // ============================================================

  /**
   * GET /api/milestones
   * Retrieves all fee milestones for a case
   */
  app.get("/api/milestones", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { caseId } = req.query;
      if (!caseId || typeof caseId !== "string") {
        return res.status(400).json({ error: "Case ID is required" });
      }

      if (!await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const milestones = await storage.getMilestones(caseId);
      res.json(milestones);
    } catch (error) {
      console.error("Get milestones error:", error);
      res.status(500).json({ error: "Failed to retrieve milestones" });
    }
  });

  /**
   * POST /api/milestones
   * Creates a new fee milestone
   */
  app.post("/api/milestones", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertFeeMilestoneSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const milestone = await storage.createMilestone(validation.data);

      // Log milestone creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "milestone_created",
        severity: "info",
        resource: "milestone",
        resourceId: milestone.id,
        action: "create",
        description: `Fee milestone created: ${milestone.description}`,
      });

      res.status(201).json(milestone);
    } catch (error) {
      console.error("Create milestone error:", error);
      res.status(500).json({ error: "Failed to create milestone" });
    }
  });

  /**
   * PATCH /api/milestones/:id
   * Updates an existing fee milestone
   */
  app.patch("/api/milestones/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyMilestoneOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const milestone = await storage.updateMilestone(id, req.body);
      if (!milestone) {
        return res.status(404).json({ error: "Milestone not found" });
      }

      res.json(milestone);
    } catch (error) {
      console.error("Update milestone error:", error);
      res.status(500).json({ error: "Failed to update milestone" });
    }
  });

  /**
   * DELETE /api/milestones/:id
   * Deletes a fee milestone
   */
  app.delete("/api/milestones/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyMilestoneOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteMilestone(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete milestone error:", error);
      res.status(500).json({ error: "Failed to delete milestone" });
    }
  });

  // ============================================================
  // RECOVERY ROUTES
  // ============================================================

  /**
   * GET /api/recoveries
   * Retrieves all recovery records for a case
   */
  app.get("/api/recoveries", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { caseId } = req.query;
      if (!caseId || typeof caseId !== "string") {
        return res.status(400).json({ error: "Case ID is required" });
      }

      if (!await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const recoveries = await storage.getRecoveries(caseId);
      res.json(recoveries);
    } catch (error) {
      console.error("Get recoveries error:", error);
      res.status(500).json({ error: "Failed to retrieve recoveries" });
    }
  });

  /**
   * POST /api/recoveries
   * Creates a new recovery record
   */
  app.post("/api/recoveries", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertRecoverySchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const recovery = await storage.createRecovery(validation.data);

      // Log recovery creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "recovery_created",
        severity: "info",
        resource: "recovery",
        resourceId: recovery.id,
        action: "create",
        description: `Recovery recorded: PKR ${recovery.amount}`,
      });

      res.status(201).json(recovery);
    } catch (error) {
      console.error("Create recovery error:", error);
      res.status(500).json({ error: "Failed to create recovery" });
    }
  });

  /**
   * PATCH /api/recoveries/:id
   * Updates an existing recovery record
   */
  app.patch("/api/recoveries/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyRecoveryOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const recovery = await storage.updateRecovery(id, req.body);
      if (!recovery) {
        return res.status(404).json({ error: "Recovery not found" });
      }

      res.json(recovery);
    } catch (error) {
      console.error("Update recovery error:", error);
      res.status(500).json({ error: "Failed to update recovery" });
    }
  });

  /**
   * DELETE /api/recoveries/:id
   * Deletes a recovery record
   */
  app.delete("/api/recoveries/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyRecoveryOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteRecovery(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete recovery error:", error);
      res.status(500).json({ error: "Failed to delete recovery" });
    }
  });
}
