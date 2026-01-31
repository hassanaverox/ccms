/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Email Routes Module
 * 
 * This module handles email-related endpoints:
 * - SMTP configuration testing
 * - Email template management
 * 
 * @module routes/emailRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { requireTenantId } from "../middleware/auth";
import { testSmtpConnection } from "../email";

/**
 * Registers all email management routes
 * 
 * @param app - Express application instance
 */
export function registerEmailRoutes(app: Express): void {
  
  /**
   * POST /api/smtp/test
   * Tests SMTP connection with provided configuration
   * Used in admin settings to verify email setup
   */
  app.post("/api/smtp/test", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { host, port, secure, user, pass, from } = req.body;

      if (!host || !port || !user || !pass || !from) {
        return res.status(400).json({ error: "All SMTP fields are required" });
      }

      const result = await testSmtpConnection({
        host,
        port: parseInt(port, 10),
        secure: secure === true || secure === "true",
        auth: { user, pass },
        from,
      });

      if (result.success) {
        res.json({ success: true, message: "SMTP connection successful" });
      } else {
        res.status(400).json({ success: false, error: result.error });
      }
    } catch (error) {
      console.error("SMTP test error:", error);
      res.status(500).json({ error: "Failed to test SMTP connection" });
    }
  });
}
