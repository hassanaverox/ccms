/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Dashboard Routes Module
 * 
 * This module handles dashboard and analytics endpoints:
 * - Dashboard metrics and KPIs
 * - Case statistics
 * - Financial summaries
 * - Search functionality
 * 
 * @module routes/dashboardRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId } from "../middleware/auth";

/**
 * Registers all dashboard and analytics routes
 * 
 * @param app - Express application instance
 */
export function registerDashboardRoutes(app: Express): void {
  
  /**
   * GET /api/dashboard/metrics
   * Retrieves comprehensive dashboard metrics
   * Includes case counts, financial data, upcoming hearings
   */
  app.get("/api/dashboard/metrics", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const metrics = await storage.getDashboardMetrics(tenantId);
      res.json(metrics);
    } catch (error) {
      console.error("Get dashboard metrics error:", error);
      res.status(500).json({ error: "Failed to retrieve metrics" });
    }
  });

  /**
   * GET /api/search
   * Global search across cases, lawyers, documents
   */
  app.get("/api/search", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { q } = req.query;
      if (!q || typeof q !== "string") {
        return res.status(400).json({ error: "Search query is required" });
      }

      const results = await storage.search(tenantId, q);
      res.json(results);
    } catch (error) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Search failed" });
    }
  });

  /**
   * GET /api/courts
   * Retrieves all courts for the current tenant
   */
  app.get("/api/courts", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const courts = await storage.getCourts(tenantId);
      res.json(courts);
    } catch (error) {
      console.error("Get courts error:", error);
      res.status(500).json({ error: "Failed to retrieve courts" });
    }
  });
}
