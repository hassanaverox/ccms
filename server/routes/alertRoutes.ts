/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Alert Management Routes Module
 * 
 * This module handles all alert-related endpoints:
 * - Alert CRUD operations
 * - Hearing reminders
 * - Deadline notifications
 * - Custom alerts
 * 
 * @module routes/alertRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, verifyAlertOwnership, verifyCaseOwnership } from "../middleware/auth";
import { insertAlertSchema } from "@shared/schema";

/**
 * Registers all alert management routes
 * 
 * @param app - Express application instance
 */
export function registerAlertRoutes(app: Express): void {
  
  /**
   * GET /api/alerts
   * Retrieves all alerts for the current tenant, filtered by the current user
   * Returns alerts that are either:
   * - Targeted to the current user (userId matches)
   * - General tenant alerts (no userId specified)
   */
  app.get("/api/alerts", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      const userId = req.session?.userId;
      
      // Get alerts filtered by current user (user-targeted or general alerts)
      const alerts = await storage.getAlerts(tenantId, userId);
      res.json(alerts);
    } catch (error) {
      console.error("Get alerts error:", error);
      res.status(500).json({ error: "Failed to retrieve alerts" });
    }
  });

  /**
   * GET /api/alerts/:id
   * Retrieves a single alert by ID
   */
  app.get("/api/alerts/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const userId = req.session?.userId;

      if (!await verifyAlertOwnership(id, tenantId, userId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const alert = await storage.getAlert(id);
      if (!alert) {
        return res.status(404).json({ error: "Alert not found" });
      }

      res.json(alert);
    } catch (error) {
      console.error("Get alert error:", error);
      res.status(500).json({ error: "Failed to retrieve alert" });
    }
  });

  /**
   * POST /api/alerts
   * Creates a new alert
   */
  app.post("/api/alerts", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertAlertSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      // Verify case ownership if caseId provided
      if (validation.data.caseId) {
        if (!await verifyCaseOwnership(validation.data.caseId, tenantId)) {
          return res.status(403).json({ error: "Access denied" });
        }
      }

      const alert = await storage.createAlert(validation.data);
      res.status(201).json(alert);
    } catch (error) {
      console.error("Create alert error:", error);
      res.status(500).json({ error: "Failed to create alert" });
    }
  });

  /**
   * PATCH /api/alerts/:id
   * Updates an existing alert
   */
  app.patch("/api/alerts/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const userId = req.session?.userId;

      if (!await verifyAlertOwnership(id, tenantId, userId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const alert = await storage.updateAlert(id, req.body);
      if (!alert) {
        return res.status(404).json({ error: "Alert not found" });
      }

      res.json(alert);
    } catch (error) {
      console.error("Update alert error:", error);
      res.status(500).json({ error: "Failed to update alert" });
    }
  });

  /**
   * PATCH /api/alerts/:id/read
   * Marks an alert as read
   */
  app.patch("/api/alerts/:id/read", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const userId = req.session?.userId;

      if (!await verifyAlertOwnership(id, tenantId, userId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const alert = await storage.updateAlert(id, { isRead: true });
      res.json(alert);
    } catch (error) {
      console.error("Mark alert read error:", error);
      res.status(500).json({ error: "Failed to mark alert as read" });
    }
  });

  /**
   * PATCH /api/alerts/:id/dismiss
   * Dismisses an alert
   */
  app.patch("/api/alerts/:id/dismiss", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const userId = req.session?.userId;

      if (!await verifyAlertOwnership(id, tenantId, userId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const alert = await storage.updateAlert(id, { isDismissed: true });
      res.json(alert);
    } catch (error) {
      console.error("Dismiss alert error:", error);
      res.status(500).json({ error: "Failed to dismiss alert" });
    }
  });

  /**
   * DELETE /api/alerts/:id
   * Deletes an alert
   */
  app.delete("/api/alerts/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const userId = req.session?.userId;

      if (!await verifyAlertOwnership(id, tenantId, userId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteAlert(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete alert error:", error);
      res.status(500).json({ error: "Failed to delete alert" });
    }
  });
}
