/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Administration Routes Module
 * 
 * This module handles all administrative endpoints:
 * - Role-Based Access Control (RBAC)
 * - User management
 * - Department management
 * - Region and city management
 * - System settings
 * - Tenant configuration
 * - Approval flow configuration
 * 
 * @module routes/adminRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import bcrypt from "bcrypt";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, verifyRoleOwnership, verifyDepartmentOwnership, verifyRegionOwnership, verifyCityOwnership, verifyUserOwnership, sanitizeUser } from "../middleware/auth";
import { insertRoleSchema, insertDepartmentSchema, insertRegionSchema, insertCitySchema, insertUserSchema, insertFieldPermissionSchema } from "@shared/schema";
import * as auditService from "../services/auditService";
import { getTenantEmailConfig, sendEmail, getUserCreatedEmail, getNewUserNotificationEmail } from "../email";

/**
 * Registers all administration routes
 * 
 * @param app - Express application instance
 */
export function registerAdminRoutes(app: Express): void {
  
  // ============================================================
  // ROLE MANAGEMENT ROUTES
  // ============================================================

  /**
   * GET /api/roles
   * Retrieves all roles for the current tenant
   */
  app.get("/api/roles", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const roles = await storage.getRoles(tenantId);
      res.json(roles);
    } catch (error) {
      console.error("Get roles error:", error);
      res.status(500).json({ error: "Failed to retrieve roles" });
    }
  });

  /**
   * GET /api/roles/:id
   * Retrieves a single role with permissions
   */
  app.get("/api/roles/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyRoleOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const role = await storage.getRole(id);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }

      const permissions = await storage.getRolePermissions(id);
      const fieldPermissions = await storage.getFieldPermissions(id);

      res.json({ ...role, permissions, fieldPermissions });
    } catch (error) {
      console.error("Get role error:", error);
      res.status(500).json({ error: "Failed to retrieve role" });
    }
  });

  /**
   * POST /api/roles
   * Creates a new role
   */
  app.post("/api/roles", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertRoleSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const role = await storage.createRole(validation.data);

      // Log role creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "role_created",
        severity: "info",
        resource: "role",
        resourceId: role.id,
        action: "create",
        description: `Role created: ${role.name}`,
      });

      res.status(201).json(role);
    } catch (error) {
      console.error("Create role error:", error);
      res.status(500).json({ error: "Failed to create role" });
    }
  });

  /**
   * PATCH /api/roles/:id
   * Updates an existing role
   */
  app.patch("/api/roles/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyRoleOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const role = await storage.updateRole(id, req.body);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }

      // Log role update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "role_updated",
        severity: "info",
        resource: "role",
        resourceId: id,
        action: "update",
        description: `Role updated: ${role.name}`,
      });

      res.json(role);
    } catch (error) {
      console.error("Update role error:", error);
      res.status(500).json({ error: "Failed to update role" });
    }
  });

  /**
   * PUT /api/roles/:id/permissions
   * Sets permissions for a role
   */
  app.put("/api/roles/:id/permissions", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { permissions } = req.body;

      if (!await verifyRoleOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.setRolePermissions(id, permissions);

      // Log permission update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "role_permissions_updated",
        severity: "info",
        resource: "role",
        resourceId: id,
        action: "update",
        description: `Role permissions updated`,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Set permissions error:", error);
      res.status(500).json({ error: "Failed to set permissions" });
    }
  });

  /**
   * PUT /api/roles/:id/field-permissions
   * Sets field-level visibility permissions for a role
   */
  app.put("/api/roles/:id/field-permissions", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { fieldPermissions } = req.body;

      if (!await verifyRoleOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Clear existing and set new field permissions
      await storage.clearFieldPermissions(id);
      for (const fp of fieldPermissions) {
        await storage.createFieldPermission({ ...fp, roleId: id });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Set field permissions error:", error);
      res.status(500).json({ error: "Failed to set field permissions" });
    }
  });

  // ============================================================
  // DEPARTMENT MANAGEMENT ROUTES
  // ============================================================

  /**
   * GET /api/departments
   * Retrieves all departments for the current tenant
   */
  app.get("/api/departments", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const departments = await storage.getDepartments(tenantId);
      res.json(departments);
    } catch (error) {
      console.error("Get departments error:", error);
      res.status(500).json({ error: "Failed to retrieve departments" });
    }
  });

  /**
   * POST /api/departments
   * Creates a new department
   */
  app.post("/api/departments", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertDepartmentSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const department = await storage.createDepartment(validation.data);
      res.status(201).json(department);
    } catch (error) {
      console.error("Create department error:", error);
      res.status(500).json({ error: "Failed to create department" });
    }
  });

  /**
   * PATCH /api/departments/:id
   * Updates an existing department
   */
  app.patch("/api/departments/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyDepartmentOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const department = await storage.updateDepartment(id, req.body);
      if (!department) {
        return res.status(404).json({ error: "Department not found" });
      }

      res.json(department);
    } catch (error) {
      console.error("Update department error:", error);
      res.status(500).json({ error: "Failed to update department" });
    }
  });

  // ============================================================
  // REGION MANAGEMENT ROUTES
  // ============================================================

  /**
   * GET /api/regions
   * Retrieves all regions for the current tenant
   */
  app.get("/api/regions", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const regions = await storage.getRegions(tenantId);
      res.json(regions);
    } catch (error) {
      console.error("Get regions error:", error);
      res.status(500).json({ error: "Failed to retrieve regions" });
    }
  });

  /**
   * POST /api/regions
   * Creates a new region
   */
  app.post("/api/regions", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertRegionSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      const region = await storage.createRegion(validation.data);
      res.status(201).json(region);
    } catch (error) {
      console.error("Create region error:", error);
      res.status(500).json({ error: "Failed to create region" });
    }
  });

  /**
   * PATCH /api/regions/:id
   * Updates an existing region
   */
  app.patch("/api/regions/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyRegionOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const region = await storage.updateRegion(id, req.body);
      if (!region) {
        return res.status(404).json({ error: "Region not found" });
      }

      res.json(region);
    } catch (error) {
      console.error("Update region error:", error);
      res.status(500).json({ error: "Failed to update region" });
    }
  });

  // ============================================================
  // CITY MANAGEMENT ROUTES
  // ============================================================

  /**
   * GET /api/cities
   * Retrieves all cities for the current tenant
   */
  app.get("/api/cities", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const cities = await storage.getCities(tenantId);
      res.json(cities);
    } catch (error) {
      console.error("Get cities error:", error);
      res.status(500).json({ error: "Failed to retrieve cities" });
    }
  });

  /**
   * POST /api/cities
   * Creates a new city
   */
  app.post("/api/cities", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const validation = insertCitySchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error.errors[0].message });
      }

      // Verify region belongs to tenant
      if (!await verifyRegionOwnership(validation.data.regionId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const city = await storage.createCity(validation.data);
      res.status(201).json(city);
    } catch (error) {
      console.error("Create city error:", error);
      res.status(500).json({ error: "Failed to create city" });
    }
  });

  /**
   * PATCH /api/cities/:id
   * Updates an existing city
   */
  app.patch("/api/cities/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyCityOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const city = await storage.updateCity(id, req.body);
      if (!city) {
        return res.status(404).json({ error: "City not found" });
      }

      res.json(city);
    } catch (error) {
      console.error("Update city error:", error);
      res.status(500).json({ error: "Failed to update city" });
    }
  });

  // ============================================================
  // USER MANAGEMENT ROUTES
  // ============================================================

  /**
   * GET /api/users
   * Retrieves all users for the current tenant
   */
  app.get("/api/users", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const users = await storage.getUsers(tenantId);
      res.json(users.map(sanitizeUser));
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Failed to retrieve users" });
    }
  });

  /**
   * GET /api/users/:id
   * Retrieves a single user with details
   */
  app.get("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyUserOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const user = await storage.getUserWithDetails(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(sanitizeUser(user));
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Failed to retrieve user" });
    }
  });

  /**
   * POST /api/users
   * Creates a new user (admin function)
   */
  app.post("/api/users", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { username, password, fullName, email, phone, roleId, departmentId, status } = req.body;

      // Check for existing username
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await storage.createUser({
        username,
        password: hashedPassword,
        fullName,
        email: email || null,
        phone: phone || null,
        tenantId,
        roleId: roleId || null,
        departmentId: departmentId || null,
        status: status || "active",
      });

      // Send welcome email
      if (email) {
        try {
          const emailConfig = await getTenantEmailConfig(tenantId);
          if (emailConfig) {
            const { subject, html, text } = getUserCreatedEmail(fullName, username, password);
            await sendEmail(emailConfig, { to: email, subject, html, text });
          }
        } catch (emailError) {
          console.error("Failed to send welcome email:", emailError);
        }
      }

      // Log user creation
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "user_created",
        severity: "info",
        resource: "user",
        resourceId: user.id,
        action: "create",
        description: `User created: ${username}`,
      });

      res.status(201).json(sanitizeUser(user));
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  /**
   * PATCH /api/users/:id
   * Updates an existing user
   */
  app.patch("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;

      if (!await verifyUserOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      const updateData = { ...req.body };

      // Hash password if being updated
      if (updateData.password) {
        updateData.password = await bcrypt.hash(updateData.password, 10);
      }

      // Convert empty strings to null for optional foreign key fields
      if (updateData.departmentId === '') {
        updateData.departmentId = null;
      }
      if (updateData.roleId === '') {
        updateData.roleId = null;
      }

      const user = await storage.updateUser(id, updateData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Log user update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "user_updated",
        severity: "info",
        resource: "user",
        resourceId: id,
        action: "update",
        description: `User updated: ${user.username}`,
      });

      res.json(sanitizeUser(user));
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  /**
   * PUT /api/users/:id/regions
   * Assigns regions to a user
   */
  app.put("/api/users/:id/regions", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { regionIds } = req.body;

      if (!await verifyUserOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.setUserRegions(id, regionIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Set user regions error:", error);
      res.status(500).json({ error: "Failed to set user regions" });
    }
  });

  /**
   * PUT /api/users/:id/cities
   * Assigns cities to a user
   */
  app.put("/api/users/:id/cities", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { cityIds } = req.body;

      if (!await verifyUserOwnership(id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.setUserCities(id, cityIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Set user cities error:", error);
      res.status(500).json({ error: "Failed to set user cities" });
    }
  });

  // ============================================================
  // SYSTEM SETTINGS ROUTES
  // ============================================================

  /**
   * GET /api/system-settings
   * Retrieves system settings for the current tenant
   */
  app.get("/api/system-settings", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const settings = await storage.getSystemSettings(tenantId);
      res.json(settings || {});
    } catch (error) {
      console.error("Get system settings error:", error);
      res.status(500).json({ error: "Failed to retrieve settings" });
    }
  });

  /**
   * POST /api/system-settings
   * Updates system settings
   */
  app.post("/api/system-settings", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const settings = await storage.upsertSystemSettings(tenantId, req.body);
      res.json(settings);
    } catch (error) {
      console.error("Update system settings error:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  /**
   * GET /api/approval-flow-config
   * Retrieves approval flow configuration for lawyer onboarding
   */
  app.get("/api/approval-flow-config", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const config = await storage.getApprovalFlowConfig(tenantId);
      res.json(config || { steps: [] });
    } catch (error) {
      console.error("Get approval config error:", error);
      res.status(500).json({ error: "Failed to retrieve approval configuration" });
    }
  });

  /**
   * POST /api/approval-flow-config
   * Updates approval flow configuration
   */
  app.post("/api/approval-flow-config", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { steps } = req.body;
      const config = await storage.upsertApprovalFlowConfig(tenantId, steps);

      // Log configuration change
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: "approval_config_updated",
        severity: "info",
        resource: "approval_flow_config",
        action: "update",
        description: `Approval flow configuration updated`,
      });

      res.json(config);
    } catch (error) {
      console.error("Update approval config error:", error);
      res.status(500).json({ error: "Failed to update approval configuration" });
    }
  });

  // ============================================================
  // TENANT ROUTES
  // ============================================================

  /**
   * GET /api/tenants
   * Retrieves all tenants (system admin only)
   */
  app.get("/api/tenants", async (req: Request, res: Response) => {
    try {
      const tenants = await storage.getTenants();
      res.json(tenants);
    } catch (error) {
      console.error("Get tenants error:", error);
      res.status(500).json({ error: "Failed to retrieve tenants" });
    }
  });

  /**
   * GET /api/tenants/:id
   * Retrieves a single tenant
   */
  app.get("/api/tenants/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenant = await storage.getTenant(id);
      
      if (!tenant) {
        return res.status(404).json({ error: "Tenant not found" });
      }

      res.json(tenant);
    } catch (error) {
      console.error("Get tenant error:", error);
      res.status(500).json({ error: "Failed to retrieve tenant" });
    }
  });

  /**
   * PATCH /api/tenants/:id
   * Updates a tenant configuration
   */
  app.patch("/api/tenants/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const tenant = await storage.updateTenant(id, req.body);
      
      if (!tenant) {
        return res.status(404).json({ error: "Tenant not found" });
      }

      // Log tenant update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId: id },
        eventType: "tenant_updated",
        severity: "info",
        resource: "tenant",
        resourceId: id,
        action: "update",
        description: `Tenant configuration updated: ${tenant.name}`,
      });

      res.json(tenant);
    } catch (error) {
      console.error("Update tenant error:", error);
      res.status(500).json({ error: "Failed to update tenant" });
    }
  });
}
