/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Routes Index Module
 * 
 * This module serves as the central entry point for all API routes.
 * It imports and registers all route modules in a structured manner.
 * 
 * Route Organization:
 * - authRoutes: Authentication and authorization
 * - caseRoutes: Case and hearing management
 * - lawyerRoutes: Lawyer onboarding and management
 * - documentRoutes: Document upload and management
 * - alertRoutes: Alerts and notifications
 * - financialRoutes: Collaterals, expenses, milestones, recoveries
 * - adminRoutes: RBAC, users, departments, regions, cities
 * - dashboardRoutes: Metrics and search
 * - emailRoutes: SMTP testing
 * - securityRoutes: Audit logs, MFA, SoD, sessions
 * 
 * @module routes/index
 * @author Averox Ltd Development Team
 */

import type { Express } from "express";
import type { Server } from "http";

// Import route modules
import { registerAuthRoutes } from "./authRoutes";
import { registerCaseRoutes } from "./caseRoutes";
import { registerLawyerRoutes } from "./lawyerRoutes";
import { registerDocumentRoutes } from "./documentRoutes";
import { registerAlertRoutes } from "./alertRoutes";
import { registerFinancialRoutes } from "./financialRoutes";
import { registerAdminRoutes } from "./adminRoutes";
import { registerDashboardRoutes } from "./dashboardRoutes";
import { registerEmailRoutes } from "./emailRoutes";
import { registerSecurityRoutes } from "./securityRoutes";
import { registerDraftRoutes } from "./draftRoutes";
import { registerCertificateRoutes } from "./certificateRoutes";
import { registerObjectStorageRoutes } from "../object_storage";
import { dbStorage as storage } from "../dbStorage";

/**
 * Registers all API routes with the Express application
 * 
 * This function is called during server startup to set up
 * all endpoint handlers in an organized, modular fashion.
 * 
 * @param httpServer - HTTP server instance
 * @param app - Express application instance
 * @returns The HTTP server instance
 */
export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Register object storage routes for file uploads
  // Passes storage reference for tenant settings enforcement
  registerObjectStorageRoutes(app, storage);
  
  // Register all route modules
  // Order matters: auth routes should be registered early
  registerAuthRoutes(app);
  registerCaseRoutes(app);
  registerLawyerRoutes(app);
  registerDocumentRoutes(app);
  registerAlertRoutes(app);
  registerFinancialRoutes(app);
  registerAdminRoutes(app);
  registerDashboardRoutes(app);
  registerEmailRoutes(app);
  registerSecurityRoutes(app);
  registerDraftRoutes(app);
  registerCertificateRoutes(app);

  return httpServer;
}
