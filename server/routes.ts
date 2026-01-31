import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { dbStorage as storage } from "./dbStorage";
import { z } from "zod";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { 
  insertCaseSchema, insertHearingSchema, insertDocumentSchema, insertLawyerSchema, 
  insertCaseNoteSchema, insertAlertSchema, insertCasePartySchema,
  insertCollateralSchema, insertCaseExpenseSchema, insertFeeMilestoneSchema,
  insertRecoverySchema, insertCaseStageHistorySchema, insertCaseReassignmentSchema,
  insertRoleSchema, insertDepartmentSchema, insertRegionSchema, insertCitySchema,
  insertUserSchema, insertFieldPermissionSchema
} from "@shared/schema";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { 
  getTenantEmailConfig, sendEmail, testSmtpConnection,
  getPasswordResetEmail, getRegistrationPendingEmail, getRegistrationApprovedEmail,
  getRegistrationRejectedEmail, getNewUserNotificationEmail, getUserCreatedEmail
} from "./email";
import { registerSecurityRoutes } from "./routes/securityRoutes";
import * as auditService from "./services/auditService";
import * as securityPolicyService from "./services/securityPolicyService";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Register object storage routes for file uploads (pass storage for tenant settings enforcement)
  registerObjectStorageRoutes(app, storage);
  
  // Register security routes for audit logs, MFA, SoD, etc.
  registerSecurityRoutes(app);
  
  // Helper to get tenant ID from session (for multi-tenancy)
  const getSessionTenantId = (req: Request): string | null => {
    return req.session.tenantId || null;
  };

  // Helper to require authenticated tenant
  const requireTenantId = (req: Request, res: Response): string | null => {
    const tenantId = getSessionTenantId(req);
    if (!tenantId) {
      res.status(401).json({ error: "Not authenticated" });
      return null;
    }
    return tenantId;
  };

  // Helper to verify case belongs to user's tenant
  const verifyCaseOwnership = async (caseId: string, tenantId: string): Promise<boolean> => {
    const caseData = await storage.getCase(caseId);
    return caseData?.tenantId === tenantId;
  };

  // Helper to verify lawyer belongs to user's tenant
  const verifyLawyerOwnership = async (lawyerId: string, tenantId: string): Promise<boolean> => {
    const lawyer = await storage.getLawyer(lawyerId);
    return lawyer?.tenantId === tenantId;
  };

  // Helper to verify alert belongs to user's tenant
  const verifyAlertOwnership = async (alertId: string, tenantId: string): Promise<boolean> => {
    const alert = await storage.getAlert(alertId);
    return alert?.tenantId === tenantId;
  };

  // Helper to verify role belongs to user's tenant
  const verifyRoleOwnership = async (roleId: string, tenantId: string): Promise<boolean> => {
    const role = await storage.getRole(roleId);
    return role?.tenantId === tenantId;
  };

  // Helper to verify department belongs to user's tenant
  const verifyDepartmentOwnership = async (deptId: string, tenantId: string): Promise<boolean> => {
    const dept = await storage.getDepartment(deptId);
    return dept?.tenantId === tenantId;
  };

  // Helper to verify region belongs to user's tenant
  const verifyRegionOwnership = async (regionId: string, tenantId: string): Promise<boolean> => {
    const region = await storage.getRegion(regionId);
    return region?.tenantId === tenantId;
  };

  // Helper to sanitize user objects - remove sensitive fields before returning in API responses
  const sanitizeUser = <T extends { password?: string; passwordResetToken?: string | null; passwordResetExpiry?: Date | null }>(user: T | null | undefined): Omit<T, 'password' | 'passwordResetToken' | 'passwordResetExpiry'> | null => {
    if (!user) return null;
    const { password, passwordResetToken, passwordResetExpiry, ...sanitized } = user;
    return sanitized as Omit<T, 'password' | 'passwordResetToken' | 'passwordResetExpiry'>;
  };

  // Helper to verify city belongs to user's tenant (via region)
  const verifyCityOwnership = async (cityId: string, tenantId: string): Promise<boolean> => {
    const city = await storage.getCity(cityId);
    if (!city) return false;
    return verifyRegionOwnership(city.regionId, tenantId);
  };

  // Helper to verify user belongs to user's tenant
  const verifyUserOwnership = async (userId: string, tenantId: string): Promise<boolean> => {
    const user = await storage.getUser(userId);
    return user?.tenantId === tenantId;
  };

  // Helper to verify collateral belongs to user's tenant (via case)
  const verifyCollateralOwnership = async (collateralId: string, tenantId: string): Promise<boolean> => {
    const collateral = await storage.getCollateral(collateralId);
    if (!collateral) return false;
    return verifyCaseOwnership(collateral.caseId, tenantId);
  };

  // Helper to verify expense belongs to user's tenant (via case)
  const verifyExpenseOwnership = async (expenseId: string, tenantId: string): Promise<boolean> => {
    const expense = await storage.getExpense(expenseId);
    if (!expense) return false;
    return verifyCaseOwnership(expense.caseId, tenantId);
  };

  // Helper to verify milestone belongs to user's tenant (via case)
  const verifyMilestoneOwnership = async (milestoneId: string, tenantId: string): Promise<boolean> => {
    const milestone = await storage.getMilestone(milestoneId);
    if (!milestone) return false;
    return verifyCaseOwnership(milestone.caseId, tenantId);
  };

  // Helper to verify recovery belongs to user's tenant (via case)
  const verifyRecoveryOwnership = async (recoveryId: string, tenantId: string): Promise<boolean> => {
    const recovery = await storage.getRecovery(recoveryId);
    if (!recovery) return false;
    return verifyCaseOwnership(recovery.caseId, tenantId);
  };

  // Dashboard metrics
  app.get("/api/dashboard/metrics", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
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
      const userId = req.session.userId;
      const tenantId = req.session.tenantId;
      
      // If user has a session, return only their tenant
      if (tenantId) {
        const tenant = await storage.getTenant(tenantId);
        if (!tenant) {
          res.json([]);
          return;
        }

        // Check if user is admin to include SMTP settings
        let isAdmin = false;
        if (userId) {
          const currentUser = await storage.getUserWithDetails(userId);
          isAdmin = currentUser?.role?.name === "super_admin" || currentUser?.role?.name === "admin";
        }

        // Strip SMTP credentials for non-admin users
        if (!isAdmin) {
          const { smtpHost, smtpPort, smtpUser, smtpPassword, smtpFromEmail, smtpFromName, smtpSecure, ...safeTenant } = tenant;
          res.json([safeTenant]);
        } else {
          res.json([tenant]);
        }
      } else {
        // For unauthenticated requests (like registration), return empty
        res.json([]);
      }
    } catch (error) {
      console.error("Error fetching tenants:", error);
      res.status(500).json({ error: "Failed to fetch tenants" });
    }
  });

  // Update tenant (organization settings)
  const tenantUpdateSchema = z.object({
    name: z.string().min(1).optional(),
    shortName: z.string().min(1).optional(),
    logo: z.string().optional().nullable(),
    accentColor: z.string().optional(),
    smtpHost: z.string().optional().nullable().or(z.literal("")),
    smtpPort: z.number().optional().nullable(),
    smtpUser: z.string().optional().nullable().or(z.literal("")),
    smtpPassword: z.string().optional().nullable().or(z.literal("")),
    smtpFromEmail: z.string().optional().nullable().or(z.literal("")),
    smtpFromName: z.string().optional().nullable().or(z.literal("")),
    smtpSecure: z.boolean().optional(),
  });

  app.patch("/api/tenants/:id", async (req, res) => {
    try {
      const userId = req.session.userId;
      const tenantId = req.session.tenantId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const { id } = req.params;
      
      // Verify user is updating their own tenant
      if (tenantId && id !== tenantId) {
        return res.status(403).json({ error: "Cannot update other organizations" });
      }
      
      // Check if user has admin role
      const currentUser = await storage.getUserWithDetails(userId);
      if (!currentUser?.role || (currentUser.role.name !== "super_admin" && currentUser.role.name !== "admin")) {
        return res.status(403).json({ error: "Admin access required" });
      }
      
      // Validate request body with Zod schema
      const validation = tenantUpdateSchema.safeParse(req.body);
      if (!validation.success) {
        const errors = validation.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ error: errors });
      }
      
      const tenant = await storage.getTenant(id);
      if (!tenant) {
        return res.status(404).json({ error: "Organization not found" });
      }

      const { name, shortName, logo, accentColor, smtpHost, smtpPort, smtpUser, smtpPassword, smtpFromEmail, smtpFromName, smtpSecure } = validation.data;

      const updated = await storage.updateTenant(id, {
        name: name !== undefined ? name : tenant.name,
        shortName: shortName !== undefined ? shortName : tenant.shortName,
        logo: logo !== undefined ? logo : tenant.logo,
        accentColor: accentColor !== undefined ? accentColor : tenant.accentColor,
        smtpHost: smtpHost !== undefined ? (smtpHost || null) : tenant.smtpHost,
        smtpPort: smtpPort !== undefined ? smtpPort : tenant.smtpPort,
        smtpUser: smtpUser !== undefined ? (smtpUser || null) : tenant.smtpUser,
        smtpPassword: smtpPassword !== undefined ? (smtpPassword || null) : tenant.smtpPassword,
        smtpFromEmail: smtpFromEmail !== undefined ? (smtpFromEmail || null) : tenant.smtpFromEmail,
        smtpFromName: smtpFromName !== undefined ? (smtpFromName || null) : tenant.smtpFromName,
        smtpSecure: smtpSecure !== undefined ? smtpSecure : tenant.smtpSecure,
      });

      res.json(updated);
    } catch (error) {
      console.error("Error updating organization:", error);
      res.status(500).json({ error: "Failed to update organization" });
    }
  });

  // Test SMTP connection
  app.post("/api/smtp/test", async (req, res) => {
    try {
      const userId = req.session.userId;
      const tenantId = req.session.tenantId;
      if (!userId || !tenantId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      const currentUser = await storage.getUserWithDetails(userId);
      if (!currentUser?.role || (currentUser.role.name !== "super_admin" && currentUser.role.name !== "admin")) {
        return res.status(403).json({ error: "Admin access required" });
      }

      const { host, port, user, password, fromEmail, fromName, secure } = req.body;
      
      if (!host || !user || !password || !fromEmail) {
        return res.status(400).json({ error: "Missing required SMTP configuration" });
      }

      const result = await testSmtpConnection({
        host,
        port: port || 587,
        secure: secure ?? true,
        user,
        password,
        fromEmail,
        fromName: fromName || "Test",
      });

      res.json(result);
    } catch (error) {
      console.error("Error testing SMTP:", error);
      res.status(500).json({ error: "Failed to test SMTP connection" });
    }
  });

  // Forgot password - request reset
  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.json({ success: true, message: "If an account exists with this email, a reset link will be sent." });
      }

      const token = crypto.randomBytes(32).toString("hex");
      const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await storage.updateUser(user.id, {
        passwordResetToken: token,
        passwordResetExpiry: expiry,
      } as any);

      if (user.tenantId) {
        const tenant = await storage.getTenant(user.tenantId);
        if (tenant) {
          const emailConfig = getTenantEmailConfig(tenant);
          if (emailConfig) {
            const resetLink = `${req.protocol}://${req.get('host')}/reset-password?token=${token}`;
            const emailContent = getPasswordResetEmail(user.fullName, resetLink, tenant.name);
            await sendEmail(emailConfig, email, emailContent.subject, emailContent.html);
          }
        }
      }

      res.json({ success: true, message: "If an account exists with this email, a reset link will be sent." });
    } catch (error) {
      console.error("Error in forgot password:", error);
      res.status(500).json({ error: "Failed to process request" });
    }
  });

  // Reset password with token
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      
      if (!token || !newPassword) {
        return res.status(400).json({ error: "Token and new password are required" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }

      const user = await storage.getUserByResetToken(token);
      if (!user) {
        return res.status(400).json({ error: "Invalid or expired reset token" });
      }

      if (user.passwordResetExpiry && new Date(user.passwordResetExpiry) < new Date()) {
        return res.status(400).json({ error: "Reset token has expired" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUser(user.id, {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpiry: null,
      } as any);

      res.json({ success: true, message: "Password reset successfully" });
    } catch (error) {
      console.error("Error resetting password:", error);
      res.status(500).json({ error: "Failed to reset password" });
    }
  });

  // Update current user profile
  app.patch("/api/auth/profile", async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { fullName, email, phone, currentPassword, newPassword } = req.body;
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // If changing password, verify current password
      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ error: "Current password is required to change password" });
        }
        const bcrypt = await import("bcrypt");
        const passwordMatch = await bcrypt.compare(currentPassword, user.password);
        if (!passwordMatch) {
          return res.status(400).json({ error: "Current password is incorrect" });
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await storage.updateUser(userId, {
          fullName: fullName || user.fullName,
          email: email !== undefined ? email : user.email,
          phone: phone !== undefined ? phone : user.phone,
          password: hashedPassword,
        });
      } else {
        await storage.updateUser(userId, {
          fullName: fullName || user.fullName,
          email: email !== undefined ? email : user.email,
          phone: phone !== undefined ? phone : user.phone,
        });
      }

      const updatedUser = await storage.getUserWithDetails(userId);
      res.json({ success: true, user: sanitizeUser(updatedUser) });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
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

  // Global Search API
  app.get("/api/search", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const query = (req.query.q as string || "").toLowerCase().trim();
      
      if (!query || query.length < 2) {
        return res.json({ cases: [], hearings: [], lawyers: [] });
      }
      
      const allCases = await storage.getCases(tenantId);
      const allLawyers = await storage.getLawyers(tenantId);
      const allHearings = await storage.getHearings(tenantId);
      
      // Search cases
      const matchedCases = allCases.filter(c => 
        c.caseNumber?.toLowerCase().includes(query) ||
        c.title?.toLowerCase().includes(query) ||
        c.defendant?.toLowerCase().includes(query) ||
        c.plaintiff?.toLowerCase().includes(query) ||
        c.judgeName?.toLowerCase().includes(query) ||
        c.accountNumber?.toLowerCase().includes(query)
      ).slice(0, 5).map(c => ({
        id: c.id,
        type: "case" as const,
        title: c.title || `Case #${c.caseNumber}`,
        subtitle: `Case No: ${c.caseNumber}`,
      }));
      
      // Search hearings
      const matchedHearings = allHearings.filter(h => 
        h.purpose?.toLowerCase().includes(query) ||
        h.courtRoom?.toLowerCase().includes(query) ||
        h.judgeName?.toLowerCase().includes(query)
      ).slice(0, 3).map(h => {
        const caseInfo = allCases.find(c => c.id === h.caseId);
        return {
          id: h.id,
          caseId: h.caseId,
          type: "hearing" as const,
          title: `Hearing - ${caseInfo?.title || 'Unknown Case'}`,
          subtitle: `${new Date(h.hearingDate).toLocaleDateString('en-GB')} ${h.courtRoom ? `at ${h.courtRoom}` : ''}`,
        };
      });
      
      // Search lawyers
      const matchedLawyers = allLawyers.filter(l => 
        l.name?.toLowerCase().includes(query) ||
        l.email?.toLowerCase().includes(query) ||
        l.barCouncilId?.toLowerCase().includes(query)
      ).slice(0, 3).map(l => ({
        id: l.id,
        type: "lawyer" as const,
        title: l.name,
        subtitle: l.barCouncilId || l.email || '',
      }));
      
      res.json({
        cases: matchedCases,
        hearings: matchedHearings,
        lawyers: matchedLawyers,
      });
    } catch (error) {
      console.error("Error searching:", error);
      res.status(500).json({ error: "Search failed" });
    }
  });

  // Cases
  app.get("/api/cases", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const cases = await storage.getCases(tenantId);
      res.json(cases);
    } catch (error) {
      console.error("Error fetching cases:", error);
      res.status(500).json({ error: "Failed to fetch cases" });
    }
  });

  app.get("/api/cases/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      const caseData = await storage.getCase(req.params.id);
      if (!caseData) {
        return res.status(404).json({ error: "Case not found" });
      }
      // Verify case belongs to user's tenant
      if (caseData.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }
      res.json(caseData);
    } catch (error) {
      console.error("Error fetching case:", error);
      res.status(500).json({ error: "Failed to fetch case" });
    }
  });

  app.post("/api/cases", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Convert date strings to Date objects before validation
      const body: Record<string, any> = { ...req.body };
      if (body.filingDate) body.filingDate = new Date(body.filingDate);
      if (body.nextHearingDate) body.nextHearingDate = new Date(body.nextHearingDate);
      
      // Handle court creation/lookup from courtTier and courtCity
      let courtId: string | undefined;
      if (body.courtTier && body.courtCity) {
        const court = await storage.findOrCreateCourt(body.courtTier, body.courtCity);
        courtId = court.id;
      }
      delete body.courtTier;
      delete body.courtCity;
      
      // Validate with Zod schema
      const validation = insertCaseSchema.omit({ id: true, tenantId: true, createdAt: true, updatedAt: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }

      const newCase = await storage.createCase({
        ...validation.data,
        tenantId,
        courtId,
      } as any);

      // Auto-create a hearing if nextHearingDate is provided
      if (body.nextHearingDate) {
        await storage.createHearing({
          caseId: newCase.id,
          hearingDate: body.nextHearingDate,
          purpose: "Initial Hearing",
          judgeName: body.judgeName || "",
          isCompleted: false,
        } as any);
      }

      res.status(201).json(newCase);
    } catch (error) {
      console.error("Error creating case:", error);
      res.status(500).json({ error: "Failed to create case" });
    }
  });

  app.patch("/api/cases/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Verify case belongs to user's tenant
      const existingCase = await storage.getCase(req.params.id);
      if (!existingCase) {
        return res.status(404).json({ error: "Case not found" });
      }
      if (existingCase.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Convert date strings to Date objects before validation
      const body: Record<string, any> = { ...req.body };
      if (body.filingDate) body.filingDate = new Date(body.filingDate);
      if (body.nextHearingDate) body.nextHearingDate = new Date(body.nextHearingDate);
      
      // Handle court creation/lookup from courtTier and courtCity
      let courtId: string | undefined;
      if (body.courtTier && body.courtCity) {
        const court = await storage.findOrCreateCourt(body.courtTier, body.courtCity);
        courtId = court.id;
      }
      delete body.courtTier;
      delete body.courtCity;
      
      const validation = insertCaseSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateCase(req.params.id, { 
        ...validation.data, 
        ...(courtId && { courtId }) 
      } as any);
      if (!updated) {
        return res.status(404).json({ error: "Case not found" });
      }

      // Auto-create a hearing if nextHearingDate is provided and no future hearings exist
      if (body.nextHearingDate) {
        const existingHearings = await storage.getHearingsByCase(req.params.id);
        const hasFutureHearing = existingHearings.some(h => 
          !h.isCompleted && new Date(h.hearingDate) >= new Date()
        );
        if (!hasFutureHearing) {
          await storage.createHearing({
            caseId: req.params.id,
            hearingDate: body.nextHearingDate,
            purpose: "Scheduled Hearing",
            judgeName: body.judgeName || updated.judgeName || "",
            isCompleted: false,
          } as any);
        }
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating case:", error);
      res.status(500).json({ error: "Failed to update case" });
    }
  });

  app.delete("/api/cases/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const parties = await storage.getCaseParties(req.params.id);
      res.json(parties);
    } catch (error) {
      console.error("Error fetching case parties:", error);
      res.status(500).json({ error: "Failed to fetch case parties" });
    }
  });

  app.post("/api/cases/:id/parties", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const notes = await storage.getCaseNotes(req.params.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching case notes:", error);
      res.status(500).json({ error: "Failed to fetch case notes" });
    }
  });

  app.post("/api/cases/:id/notes", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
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

  // Case Reassignments
  app.get("/api/cases/:id/reassignments", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const reassignments = await storage.getReassignmentsByCase(req.params.id);
      res.json(reassignments);
    } catch (error) {
      console.error("Error fetching case reassignments:", error);
      res.status(500).json({ error: "Failed to fetch case reassignments" });
    }
  });

  app.post("/api/cases/:id/reassign", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const schema = z.object({
        toLawyerId: z.string().min(1, "New lawyer is required"),
        reason: z.string().min(1, "Reason for reassignment is required"),
        notes: z.string().optional(),
      });
      
      const validation = schema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      
      const { toLawyerId, reason, notes } = validation.data;
      const reassignment = await storage.reassignCase(req.params.id, toLawyerId, reason, notes);
      res.status(201).json(reassignment);
    } catch (error: any) {
      console.error("Error reassigning case:", error);
      if (error.message === "Case not found") {
        return res.status(404).json({ error: "Case not found" });
      }
      res.status(500).json({ error: "Failed to reassign case" });
    }
  });

  // Hearings
  app.get("/api/hearings", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const hearings = await storage.getHearings(tenantId);
      res.json(hearings);
    } catch (error) {
      console.error("Error fetching hearings:", error);
      res.status(500).json({ error: "Failed to fetch hearings" });
    }
  });

  app.get("/api/cases/:id/hearings", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const hearings = await storage.getHearingsByCase(req.params.id);
      res.json(hearings);
    } catch (error) {
      console.error("Error fetching case hearings:", error);
      res.status(500).json({ error: "Failed to fetch case hearings" });
    }
  });

  app.post("/api/hearings", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Verify case belongs to tenant
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Get hearing and verify its case belongs to tenant
      const hearing = await storage.getHearing(req.params.id);
      if (!hearing) {
        return res.status(404).json({ error: "Hearing not found" });
      }
      if (!await verifyCaseOwnership(hearing.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const documents = await storage.getDocuments(tenantId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.get("/api/cases/:id/documents", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const documents = await storage.getDocumentsByCase(req.params.id);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching case documents:", error);
      res.status(500).json({ error: "Failed to fetch case documents" });
    }
  });

  app.post("/api/documents", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Verify case belongs to tenant
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Get document and verify its case belongs to tenant
      const document = await storage.getDocument(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      if (document.caseId && !await verifyCaseOwnership(document.caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const lawyers = await storage.getLawyers(tenantId);
      res.json(lawyers);
    } catch (error) {
      console.error("Error fetching lawyers:", error);
      res.status(500).json({ error: "Failed to fetch lawyers" });
    }
  });

  app.get("/api/lawyers/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      const lawyer = await storage.getLawyer(req.params.id);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      if (lawyer.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }
      res.json(lawyer);
    } catch (error) {
      console.error("Error fetching lawyer:", error);
      res.status(500).json({ error: "Failed to fetch lawyer" });
    }
  });

  app.post("/api/lawyers", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { approvalChain, ...lawyerData } = req.body;
      const body: Record<string, any> = { ...lawyerData };
      const validation = insertLawyerSchema.omit({ id: true, tenantId: true }).safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const lawyer = await storage.createLawyer({
        ...validation.data,
        tenantId,
      } as any);
      
      // Initialize approval workflow with selected users if provided
      if (approvalChain && Array.isArray(approvalChain) && approvalChain.length > 0) {
        await storage.initializeLawyerApprovalWorkflowWithUsers(lawyer.id, approvalChain);
      } else {
        // Fallback to default role-based workflow
        await storage.initializeLawyerApprovalWorkflow(lawyer.id);
      }
      
      res.status(201).json(lawyer);
    } catch (error) {
      console.error("Error creating lawyer:", error);
      res.status(500).json({ error: "Failed to create lawyer" });
    }
  });
  
  // Get pending approvals for a specific user
  app.get("/api/users/:userId/pending-approvals", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Only allow users to fetch their own pending approvals
      const sessionUserId = req.session.userId;
      if (sessionUserId !== req.params.userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const pendingApprovals = await storage.getPendingApprovalsForUser(req.params.userId);
      res.json(pendingApprovals);
    } catch (error) {
      console.error("Error fetching pending approvals:", error);
      res.status(500).json({ error: "Failed to fetch pending approvals" });
    }
  });

  app.patch("/api/lawyers/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyLawyerOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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

  app.delete("/api/lawyers/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyLawyerOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const deleted = await storage.deleteLawyer(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting lawyer:", error);
      res.status(500).json({ error: "Failed to delete lawyer" });
    }
  });

  // Lawyer filtering by status
  app.get("/api/lawyers/status/:status", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const lawyers = await storage.getLawyersByStatus(tenantId, req.params.status);
      res.json(lawyers);
    } catch (error) {
      console.error("Error fetching lawyers by status:", error);
      res.status(500).json({ error: "Failed to fetch lawyers" });
    }
  });

  // Lawyer Onboarding - Initialize approval workflow
  app.post("/api/lawyers/:id/initialize-workflow", async (req, res) => {
    try {
      const lawyer = await storage.getLawyer(req.params.id);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      const approvals = await storage.initializeLawyerApprovalWorkflow(req.params.id);
      res.status(201).json(approvals);
    } catch (error) {
      console.error("Error initializing workflow:", error);
      res.status(500).json({ error: "Failed to initialize approval workflow" });
    }
  });

  // Lawyer Documents
  app.get("/api/lawyers/:id/documents", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyLawyerOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const documents = await storage.getLawyerDocuments(req.params.id);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching lawyer documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.post("/api/lawyers/:id/documents", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const lawyer = await storage.getLawyer(req.params.id);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      if (lawyer.tenantId !== tenantId) {
        return res.status(403).json({ error: "Access denied" });
      }
      const { documentType, fileName, fileUrl, uploadedBy } = req.body;
      if (!documentType || !fileName || !fileUrl) {
        return res.status(400).json({ error: "Missing required fields: documentType, fileName, fileUrl" });
      }
      const doc = await storage.createLawyerDocument({
        lawyerId: req.params.id,
        documentType,
        fileName,
        fileUrl,
        uploadedBy,
      });
      res.status(201).json(doc);
    } catch (error) {
      console.error("Error creating lawyer document:", error);
      res.status(500).json({ error: "Failed to create document" });
    }
  });

  app.delete("/api/lawyer-documents/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Get the document and verify the lawyer belongs to the tenant
      const doc = await storage.getLawyerDocument(req.params.id);
      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }
      if (!await verifyLawyerOwnership(doc.lawyerId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const deleted = await storage.deleteLawyerDocument(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting lawyer document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  // Lawyer Approvals (Multi-Authority Workflow)
  app.get("/api/lawyers/:id/approvals", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyLawyerOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const approvals = await storage.getLawyerApprovals(req.params.id);
      res.json(approvals);
    } catch (error) {
      console.error("Error fetching lawyer approvals:", error);
      res.status(500).json({ error: "Failed to fetch approvals" });
    }
  });

  // Submit approval decision for a lawyer
  app.post("/api/lawyers/:id/approvals", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyLawyerOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const { approvalId, status, remarks, approverName } = req.body;
      if (!approvalId || !status || !['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ error: "approvalId and valid status are required" });
      }
      
      // Verify the approval belongs to the lawyer in the URL (prevent cross-tenant attacks)
      const existingApproval = await storage.getLawyerApproval(approvalId);
      if (!existingApproval) {
        return res.status(404).json({ error: "Approval not found" });
      }
      if (existingApproval.lawyerId !== req.params.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Verify the logged-in user is the assigned approver for this step
      const sessionUserId = (req.session as any)?.userId;
      if (!sessionUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      if (existingApproval.approverUserId !== sessionUserId) {
        return res.status(403).json({ error: "You are not authorized to approve this step" });
      }
      
      // Prevent re-approval of already approved/rejected steps
      if (existingApproval.status !== 'pending') {
        return res.status(400).json({ error: "This approval step has already been processed" });
      }
      
      // Verify all previous approval steps are completed
      const allApprovals = await storage.getLawyerApprovals(req.params.id);
      const previousApprovals = allApprovals.filter(a => a.stepOrder < existingApproval.stepOrder);
      const allPreviousApproved = previousApprovals.every(a => a.status === 'approved');
      
      if (!allPreviousApproved) {
        return res.status(400).json({ error: "Previous approval steps must be completed first" });
      }
      
      // Get current user for approver name
      const currentUser = await storage.getUser(sessionUserId);
      const finalApproverName = approverName || currentUser?.fullName || 'Unknown';
      
      const updated = await storage.updateLawyerApproval(approvalId, {
        status,
        remarks,
        approverName: finalApproverName,
        approverUserId: sessionUserId,
      });
      
      if (!updated) {
        return res.status(404).json({ error: "Approval not found" });
      }
      
      // Check if all approvals are complete to update lawyer status
      const approvals = await storage.getLawyerApprovals(req.params.id);
      const allApproved = approvals.every(a => a.status === 'approved');
      const anyRejected = approvals.some(a => a.status === 'rejected');
      
      if (allApproved) {
        await storage.updateLawyer(req.params.id, { 
          status: 'active',
          approvalDate: new Date(),
        });
      } else if (anyRejected) {
        await storage.updateLawyer(req.params.id, { status: 'inactive' });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error submitting lawyer approval:", error);
      res.status(500).json({ error: "Failed to submit approval" });
    }
  });

  app.patch("/api/lawyer-approvals/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Get the approval first to verify lawyer ownership
      const existingApproval = await storage.getLawyerApproval(req.params.id);
      if (!existingApproval) {
        return res.status(404).json({ error: "Approval not found" });
      }
      if (!await verifyLawyerOwnership(existingApproval.lawyerId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Verify the logged-in user is the assigned approver for this step
      const sessionUserId = (req.session as any)?.userId;
      if (!sessionUserId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      if (existingApproval.approverUserId !== sessionUserId) {
        return res.status(403).json({ error: "You are not authorized to approve this step" });
      }
      
      // Prevent re-approval of already approved/rejected steps
      if (existingApproval.status !== 'pending') {
        return res.status(400).json({ error: "This approval step has already been processed" });
      }
      
      // Verify all previous approval steps are completed
      const allApprovals = await storage.getLawyerApprovals(existingApproval.lawyerId);
      const previousApprovals = allApprovals.filter(a => a.stepOrder < existingApproval.stepOrder);
      const allPreviousApproved = previousApprovals.every(a => a.status === 'approved');
      
      if (!allPreviousApproved) {
        return res.status(400).json({ error: "Previous approval steps must be completed first" });
      }
      
      const { status, remarks, approverName } = req.body;
      if (!status || !['approved', 'rejected'].includes(status)) {
        return res.status(400).json({ error: "Invalid status. Must be 'approved' or 'rejected'" });
      }
      
      // Get current user for approver name
      const currentUser = await storage.getUser(sessionUserId);
      const finalApproverName = approverName || currentUser?.fullName || 'Unknown';
      
      const updated = await storage.updateLawyerApproval(req.params.id, {
        status,
        remarks,
        approverUserId: sessionUserId,
        approverName: finalApproverName,
      });
      if (!updated) {
        return res.status(404).json({ error: "Approval not found" });
      }
      
      // Check if all approvals are complete to update lawyer status
      const approvals = await storage.getLawyerApprovals(updated.lawyerId);
      const allApproved = approvals.every(a => a.status === 'approved');
      const anyRejected = approvals.some(a => a.status === 'rejected');
      
      if (allApproved) {
        await storage.updateLawyer(updated.lawyerId, { 
          status: 'active',
          approvalDate: new Date(),
        });
      } else if (anyRejected) {
        await storage.updateLawyer(updated.lawyerId, { status: 'inactive' });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating lawyer approval:", error);
      res.status(500).json({ error: "Failed to update approval" });
    }
  });

  // Lawyer Delisting
  app.post("/api/lawyers/:id/delist", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyLawyerOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const { delistingReason, delistingRemarks } = req.body;
      if (!delistingReason) {
        return res.status(400).json({ error: "Delisting reason is required" });
      }
      const lawyer = await storage.getLawyer(req.params.id);
      if (!lawyer) {
        return res.status(404).json({ error: "Lawyer not found" });
      }
      const updated = await storage.updateLawyer(req.params.id, {
        status: 'delisted',
        delistingReason,
        delistingRemarks,
        delistingDate: new Date(),
      });
      res.json(updated);
    } catch (error) {
      console.error("Error delisting lawyer:", error);
      res.status(500).json({ error: "Failed to delist lawyer" });
    }
  });

  // Alerts
  app.get("/api/alerts", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const alerts = await storage.getAlerts(tenantId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ error: "Failed to fetch alerts" });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyAlertOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyAlertOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyAlertOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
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

  // Collaterals
  app.get("/api/cases/:id/collaterals", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const collaterals = await storage.getCollateralsByCase(req.params.id);
      res.json(collaterals);
    } catch (error) {
      console.error("Error fetching collaterals:", error);
      res.status(500).json({ error: "Failed to fetch collaterals" });
    }
  });

  app.post("/api/collaterals", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const body: Record<string, any> = { ...req.body };
      if (body.valuationDate) body.valuationDate = new Date(body.valuationDate);
      const validation = insertCollateralSchema.safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const collateral = await storage.createCollateral(validation.data as any);
      res.status(201).json(collateral);
    } catch (error) {
      console.error("Error creating collateral:", error);
      res.status(500).json({ error: "Failed to create collateral" });
    }
  });

  app.patch("/api/collaterals/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCollateralOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const body: Record<string, any> = { ...req.body };
      if (body.valuationDate) body.valuationDate = new Date(body.valuationDate);
      const validation = insertCollateralSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateCollateral(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Collateral not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating collateral:", error);
      res.status(500).json({ error: "Failed to update collateral" });
    }
  });

  app.delete("/api/collaterals/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCollateralOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteCollateral(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Collateral not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting collateral:", error);
      res.status(500).json({ error: "Failed to delete collateral" });
    }
  });

  // Case Expenses
  app.get("/api/cases/:id/expenses", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const expenses = await storage.getExpensesByCase(req.params.id);
      res.json(expenses);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ error: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const body: Record<string, any> = { ...req.body };
      if (body.expenseDate) body.expenseDate = new Date(body.expenseDate);
      const validation = insertCaseExpenseSchema.safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const expense = await storage.createExpense(validation.data as any);
      res.status(201).json(expense);
    } catch (error) {
      console.error("Error creating expense:", error);
      res.status(500).json({ error: "Failed to create expense" });
    }
  });

  app.patch("/api/expenses/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyExpenseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const body: Record<string, any> = { ...req.body };
      if (body.expenseDate) body.expenseDate = new Date(body.expenseDate);
      const validation = insertCaseExpenseSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateExpense(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Expense not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating expense:", error);
      res.status(500).json({ error: "Failed to update expense" });
    }
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyExpenseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteExpense(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Expense not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting expense:", error);
      res.status(500).json({ error: "Failed to delete expense" });
    }
  });

  // Fee Milestones
  app.get("/api/cases/:id/milestones", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const milestones = await storage.getMilestonesByCase(req.params.id);
      res.json(milestones);
    } catch (error) {
      console.error("Error fetching milestones:", error);
      res.status(500).json({ error: "Failed to fetch milestones" });
    }
  });

  app.post("/api/milestones", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const body: Record<string, any> = { ...req.body };
      if (body.dueDate) body.dueDate = new Date(body.dueDate);
      if (body.paidDate) body.paidDate = new Date(body.paidDate);
      const validation = insertFeeMilestoneSchema.safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const milestone = await storage.createMilestone(validation.data as any);
      res.status(201).json(milestone);
    } catch (error) {
      console.error("Error creating milestone:", error);
      res.status(500).json({ error: "Failed to create milestone" });
    }
  });

  app.patch("/api/milestones/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyMilestoneOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const body: Record<string, any> = { ...req.body };
      if (body.dueDate) body.dueDate = new Date(body.dueDate);
      if (body.paidDate) body.paidDate = new Date(body.paidDate);
      const validation = insertFeeMilestoneSchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateMilestone(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Milestone not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating milestone:", error);
      res.status(500).json({ error: "Failed to update milestone" });
    }
  });

  app.delete("/api/milestones/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyMilestoneOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteMilestone(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Milestone not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting milestone:", error);
      res.status(500).json({ error: "Failed to delete milestone" });
    }
  });

  // Recoveries
  app.get("/api/cases/:id/recoveries", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const recoveries = await storage.getRecoveriesByCase(req.params.id);
      res.json(recoveries);
    } catch (error) {
      console.error("Error fetching recoveries:", error);
      res.status(500).json({ error: "Failed to fetch recoveries" });
    }
  });

  app.post("/api/recoveries", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const body: Record<string, any> = { ...req.body };
      if (body.recoveryDate) body.recoveryDate = new Date(body.recoveryDate);
      const validation = insertRecoverySchema.safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const recovery = await storage.createRecovery(validation.data as any);
      res.status(201).json(recovery);
    } catch (error) {
      console.error("Error creating recovery:", error);
      res.status(500).json({ error: "Failed to create recovery" });
    }
  });

  app.patch("/api/recoveries/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRecoveryOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const body: Record<string, any> = { ...req.body };
      if (body.recoveryDate) body.recoveryDate = new Date(body.recoveryDate);
      const validation = insertRecoverySchema.partial().safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const updated = await storage.updateRecovery(req.params.id, validation.data as any);
      if (!updated) {
        return res.status(404).json({ error: "Recovery not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating recovery:", error);
      res.status(500).json({ error: "Failed to update recovery" });
    }
  });

  app.delete("/api/recoveries/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRecoveryOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteRecovery(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Recovery not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting recovery:", error);
      res.status(500).json({ error: "Failed to delete recovery" });
    }
  });

  // Case Stage History
  app.get("/api/cases/:id/stage-history", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const stageHistory = await storage.getStageHistoryByCase(req.params.id);
      res.json(stageHistory);
    } catch (error) {
      console.error("Error fetching stage history:", error);
      res.status(500).json({ error: "Failed to fetch stage history" });
    }
  });

  app.post("/api/stage-history", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const caseId = req.body.caseId;
      if (caseId && !await verifyCaseOwnership(caseId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const body: Record<string, any> = { ...req.body };
      if (body.slaTarget) body.slaTarget = new Date(body.slaTarget);
      const validation = insertCaseStageHistorySchema.safeParse(body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const stageHistory = await storage.createStageHistory(validation.data as any);
      res.status(201).json(stageHistory);
    } catch (error) {
      console.error("Error creating stage history:", error);
      res.status(500).json({ error: "Failed to create stage history" });
    }
  });

  // Update case stage (helper endpoint that updates case and creates history)
  app.patch("/api/cases/:id/stage", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCaseOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const { toStage, notes } = req.body;
      const caseItem = await storage.getCase(req.params.id);
      if (!caseItem) {
        return res.status(404).json({ error: "Case not found" });
      }
      
      // Create stage history entry
      await storage.createStageHistory({
        caseId: req.params.id,
        fromStage: caseItem.currentStage || undefined,
        toStage,
        notes,
      });
      
      // Update case with new stage
      const updated = await storage.updateCase(req.params.id, {
        currentStage: toStage,
        stageUpdatedAt: new Date(),
        stageNotes: notes,
      } as any);
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating case stage:", error);
      res.status(500).json({ error: "Failed to update case stage" });
    }
  });

  // ==================== RBAC ENDPOINTS ====================

  // Roles
  app.get("/api/roles", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const roles = await storage.getRoles(tenantId);
      res.json(roles);
    } catch (error) {
      console.error("Error fetching roles:", error);
      res.status(500).json({ error: "Failed to fetch roles" });
    }
  });

  app.get("/api/roles/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const role = await storage.getRoleWithPermissions(req.params.id);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }
      res.json(role);
    } catch (error) {
      console.error("Error fetching role:", error);
      res.status(500).json({ error: "Failed to fetch role" });
    }
  });

  app.post("/api/roles", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const validation = insertRoleSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const role = await storage.createRole(validation.data);
      res.status(201).json(role);
    } catch (error) {
      console.error("Error creating role:", error);
      res.status(500).json({ error: "Failed to create role" });
    }
  });

  app.patch("/api/roles/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const role = await storage.updateRole(req.params.id, req.body);
      if (!role) {
        return res.status(404).json({ error: "Role not found" });
      }
      res.json(role);
    } catch (error) {
      console.error("Error updating role:", error);
      res.status(500).json({ error: "Failed to update role" });
    }
  });

  app.delete("/api/roles/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteRole(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Role not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting role:", error);
      res.status(500).json({ error: "Failed to delete role" });
    }
  });

  // Role Permissions
  app.get("/api/roles/:id/permissions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const permissions = await storage.getRolePermissions(req.params.id);
      res.json(permissions);
    } catch (error) {
      console.error("Error fetching role permissions:", error);
      res.status(500).json({ error: "Failed to fetch role permissions" });
    }
  });

  app.put("/api/roles/:id/permissions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const { permissionIds } = req.body;
      await storage.setRolePermissions(req.params.id, permissionIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting role permissions:", error);
      res.status(500).json({ error: "Failed to set role permissions" });
    }
  });

  // Field Permissions
  app.get("/api/roles/:id/field-permissions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const permissions = await storage.getFieldPermissions(req.params.id);
      res.json(permissions);
    } catch (error) {
      console.error("Error fetching field permissions:", error);
      res.status(500).json({ error: "Failed to fetch field permissions" });
    }
  });

  app.put("/api/roles/:id/field-permissions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRoleOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const { permissions } = req.body;
      const permsWithTenant = permissions.map((p: any) => ({ ...p, tenantId, roleId: req.params.id }));
      await storage.setFieldPermissions(req.params.id, permsWithTenant);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting field permissions:", error);
      res.status(500).json({ error: "Failed to set field permissions" });
    }
  });

  // Permissions (all available)
  app.get("/api/permissions", async (req, res) => {
    try {
      const permissions = await storage.getPermissions();
      res.json(permissions);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).json({ error: "Failed to fetch permissions" });
    }
  });

  // Departments
  app.get("/api/departments", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const departments = await storage.getDepartments(tenantId);
      res.json(departments);
    } catch (error) {
      console.error("Error fetching departments:", error);
      res.status(500).json({ error: "Failed to fetch departments" });
    }
  });

  app.get("/api/departments/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyDepartmentOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const department = await storage.getDepartment(req.params.id);
      if (!department) {
        return res.status(404).json({ error: "Department not found" });
      }
      res.json(department);
    } catch (error) {
      console.error("Error fetching department:", error);
      res.status(500).json({ error: "Failed to fetch department" });
    }
  });

  app.post("/api/departments", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const validation = insertDepartmentSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const department = await storage.createDepartment(validation.data);
      res.status(201).json(department);
    } catch (error) {
      console.error("Error creating department:", error);
      res.status(500).json({ error: "Failed to create department" });
    }
  });

  app.patch("/api/departments/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyDepartmentOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const department = await storage.updateDepartment(req.params.id, req.body);
      if (!department) {
        return res.status(404).json({ error: "Department not found" });
      }
      res.json(department);
    } catch (error) {
      console.error("Error updating department:", error);
      res.status(500).json({ error: "Failed to update department" });
    }
  });

  app.delete("/api/departments/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyDepartmentOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteDepartment(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Department not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting department:", error);
      res.status(500).json({ error: "Failed to delete department" });
    }
  });

  // Approval Flow Configuration
  app.get("/api/approval-flow-config", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const config = await storage.getApprovalFlowConfig(tenantId);
      res.json(config || { steps: [], isActive: false });
    } catch (error) {
      console.error("Error fetching approval flow config:", error);
      res.status(500).json({ error: "Failed to fetch approval flow configuration" });
    }
  });

  app.post("/api/approval-flow-config", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      const { steps } = req.body;
      if (!steps || !Array.isArray(steps)) {
        return res.status(400).json({ error: "Steps array is required" });
      }
      
      // Validate each step
      for (const step of steps) {
        if (!step.stepOrder || !step.stepLabel || !step.approverUserId) {
          return res.status(400).json({ error: "Each step must have stepOrder, stepLabel, and approverUserId" });
        }
      }
      
      const config = await storage.saveApprovalFlowConfig(tenantId, steps);
      res.json(config);
    } catch (error) {
      console.error("Error saving approval flow config:", error);
      res.status(500).json({ error: "Failed to save approval flow configuration" });
    }
  });

  // System Settings
  app.get("/api/system-settings", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const settings = await storage.getSystemSettings(tenantId);
      // Return defaults if no settings exist
      res.json(settings || { 
        enableDocumentCompression: false, 
        compressionQuality: 80, 
        maxUploadSizeMB: 20,
        enableDocumentEncryption: false
      });
    } catch (error) {
      console.error("Error fetching system settings:", error);
      res.status(500).json({ error: "Failed to fetch system settings" });
    }
  });

  app.post("/api/system-settings", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      const { enableDocumentCompression, compressionQuality, maxUploadSizeMB, enableDocumentEncryption } = req.body;
      
      const settings = await storage.saveSystemSettings(tenantId, {
        enableDocumentCompression,
        compressionQuality,
        maxUploadSizeMB,
        enableDocumentEncryption,
      });
      
      res.json(settings);
    } catch (error) {
      console.error("Error saving system settings:", error);
      res.status(500).json({ error: "Failed to save system settings" });
    }
  });

  // Regions
  app.get("/api/regions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const regions = await storage.getRegions(tenantId);
      res.json(regions);
    } catch (error) {
      console.error("Error fetching regions:", error);
      res.status(500).json({ error: "Failed to fetch regions" });
    }
  });

  app.get("/api/regions/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRegionOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const region = await storage.getRegion(req.params.id);
      if (!region) {
        return res.status(404).json({ error: "Region not found" });
      }
      res.json(region);
    } catch (error) {
      console.error("Error fetching region:", error);
      res.status(500).json({ error: "Failed to fetch region" });
    }
  });

  app.post("/api/regions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const validation = insertRegionSchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const region = await storage.createRegion(validation.data);
      res.status(201).json(region);
    } catch (error) {
      console.error("Error creating region:", error);
      res.status(500).json({ error: "Failed to create region" });
    }
  });

  app.patch("/api/regions/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRegionOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const region = await storage.updateRegion(req.params.id, req.body);
      if (!region) {
        return res.status(404).json({ error: "Region not found" });
      }
      res.json(region);
    } catch (error) {
      console.error("Error updating region:", error);
      res.status(500).json({ error: "Failed to update region" });
    }
  });

  app.delete("/api/regions/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRegionOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteRegion(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Region not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting region:", error);
      res.status(500).json({ error: "Failed to delete region" });
    }
  });

  // Cities
  app.get("/api/cities", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const cities = await storage.getCities(tenantId);
      res.json(cities);
    } catch (error) {
      console.error("Error fetching cities:", error);
      res.status(500).json({ error: "Failed to fetch cities" });
    }
  });

  app.get("/api/regions/:regionId/cities", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyRegionOwnership(req.params.regionId, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const cities = await storage.getCitiesByRegion(req.params.regionId);
      res.json(cities);
    } catch (error) {
      console.error("Error fetching cities by region:", error);
      res.status(500).json({ error: "Failed to fetch cities" });
    }
  });

  app.post("/api/cities", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const validation = insertCitySchema.safeParse({ ...req.body, tenantId });
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      const city = await storage.createCity(validation.data);
      res.status(201).json(city);
    } catch (error) {
      console.error("Error creating city:", error);
      res.status(500).json({ error: "Failed to create city" });
    }
  });

  app.patch("/api/cities/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCityOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const city = await storage.updateCity(req.params.id, req.body);
      if (!city) {
        return res.status(404).json({ error: "City not found" });
      }
      res.json(city);
    } catch (error) {
      console.error("Error updating city:", error);
      res.status(500).json({ error: "Failed to update city" });
    }
  });

  app.delete("/api/cities/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyCityOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteCity(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "City not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting city:", error);
      res.status(500).json({ error: "Failed to delete city" });
    }
  });

  // Users (RBAC)
  app.get("/api/users", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const users = await storage.getUsers(tenantId);
      res.json(users.map(u => sanitizeUser(u)));
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const user = await storage.getUserWithDetails(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(sanitizeUser(user));
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      
      // Validate password is provided and has minimum length
      const plainPassword = req.body.password;
      if (!plainPassword || plainPassword.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }
      
      // Hash the password before storing
      const hashedPassword = await bcrypt.hash(plainPassword, 10);
      
      // Set status to pending for admin approval
      const userData = {
        ...req.body,
        tenantId,
        password: hashedPassword,
        status: 'pending',
      };
      
      const validation = insertUserSchema.safeParse(userData);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error.flatten() });
      }
      
      const user = await storage.createUser(validation.data);
      
      // Send email notifications if SMTP is configured and user has email
      const tenant = await storage.getTenant(tenantId);
      if (tenant) {
        const emailConfig = getTenantEmailConfig(tenant);
        if (emailConfig && user.email) {
          // Send credentials email to the new user
          const credentialsEmail = getUserCreatedEmail(
            user.fullName,
            user.username,
            plainPassword,
            tenant.name
          );
          await sendEmail(emailConfig, user.email, credentialsEmail.subject, credentialsEmail.html);
          
          // Notify admins (both super_admin and admin roles) about new user pending approval
          const superAdmins = await storage.getUsersByRole(tenantId, 'super_admin');
          const admins = await storage.getUsersByRole(tenantId, 'admin');
          const allAdmins = [...superAdmins, ...admins];
          const currentUserId = (req.session as any)?.userId;
          
          for (const admin of allAdmins) {
            if (admin.email && admin.id !== currentUserId) {
              const notifyEmail = getNewUserNotificationEmail(
                admin.fullName,
                user.fullName,
                user.email || '',
                tenant.name
              );
              await sendEmail(emailConfig, admin.email, notifyEmail.subject, notifyEmail.html);
            }
          }
        }
      }
      
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(sanitizeUser(user));
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const deleted = await storage.deleteUser(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // User Region/City assignments
  app.get("/api/users/:id/regions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const regions = await storage.getUserRegions(req.params.id);
      res.json(regions);
    } catch (error) {
      console.error("Error fetching user regions:", error);
      res.status(500).json({ error: "Failed to fetch user regions" });
    }
  });

  app.put("/api/users/:id/regions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const { regionIds } = req.body;
      await storage.setUserRegions(req.params.id, regionIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting user regions:", error);
      res.status(500).json({ error: "Failed to set user regions" });
    }
  });

  app.get("/api/users/:id/cities", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const cities = await storage.getUserCities(req.params.id);
      res.json(cities);
    } catch (error) {
      console.error("Error fetching user cities:", error);
      res.status(500).json({ error: "Failed to fetch user cities" });
    }
  });

  app.put("/api/users/:id/cities", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const { cityIds } = req.body;
      await storage.setUserCities(req.params.id, cityIds);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting user cities:", error);
      res.status(500).json({ error: "Failed to set user cities" });
    }
  });

  // User Effective Permissions (for current session)
  app.get("/api/users/:id/permissions", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!await verifyUserOwnership(req.params.id, tenantId)) {
        return res.status(403).json({ error: "Access denied" });
      }
      const permissions = await storage.getUserEffectivePermissions(req.params.id);
      if (!permissions) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(permissions);
    } catch (error) {
      console.error("Error fetching user permissions:", error);
      res.status(500).json({ error: "Failed to fetch user permissions" });
    }
  });

  // Auth: Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password, mfaToken } = req.body;
      const ctx = auditService.extractAuditContext(req);

      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      // Check for active lockout
      const lockout = await securityPolicyService.getActiveLockout(username);
      if (lockout) {
        await auditService.logSecurityEvent({
          ctx,
          eventType: "login_failure",
          severity: "medium",
          source: "auth",
          message: `Login attempt on locked account: ${username}`,
          details: { lockoutId: lockout.id, lockedUntil: lockout.lockedUntil },
        });
        return res.status(423).json({ 
          error: "Account is locked due to multiple failed login attempts",
          lockedUntil: lockout.lockedUntil,
        });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        await securityPolicyService.recordLoginAttempt({
          username,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
          success: false,
          failureReason: "User not found",
        });
        await auditService.logSecurityEvent({
          ctx,
          eventType: "login_failure",
          severity: "low",
          source: "auth",
          message: `Failed login attempt for unknown user: ${username}`,
        });
        return res.status(401).json({ error: "Invalid username or password" });
      }

      // Verify password using bcrypt
      const bcrypt = await import("bcrypt");
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        await securityPolicyService.recordLoginAttempt({
          username,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
          success: false,
          failureReason: "Invalid password",
        });

        // Check if account should be locked
        if (user.tenantId) {
          const lockCheck = await securityPolicyService.shouldLockAccount(username, user.tenantId);
          if (lockCheck.shouldLock) {
            await securityPolicyService.lockAccount(user.id, username, "Multiple failed login attempts", user.tenantId);
            await auditService.logSecurityEvent({
              ctx: { ...ctx, userId: user.id },
              eventType: "user_locked",
              severity: "high",
              source: "auth",
              message: `Account locked after ${lockCheck.maxAttempts} failed attempts`,
              details: { userId: user.id, attempts: lockCheck.attempts },
            });
          }
        }

        await auditService.logSecurityEvent({
          ctx: { ...ctx, userId: user.id },
          eventType: "login_failure",
          severity: "low",
          source: "auth",
          message: `Failed login attempt: invalid password`,
        });
        return res.status(401).json({ error: "Invalid username or password" });
      }

      // Record successful login attempt
      await securityPolicyService.recordLoginAttempt({
        username,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
        success: true,
      });

      // Set session
      req.session.userId = user.id;
      req.session.tenantId = user.tenantId || undefined;

      const userWithDetails = await storage.getUserWithDetails(user.id);
      const permissions = await storage.getUserEffectivePermissions(user.id);
      
      // Log successful login
      await auditService.logAuditEvent({
        ctx: { 
          ...ctx, 
          userId: user.id, 
          username: user.username,
          tenantId: user.tenantId,
        },
        eventType: "login_success",
        severity: "info",
        resource: "user",
        resourceId: user.id,
        action: "login",
        description: `User ${user.username} logged in successfully`,
        metadata: { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent },
      });

      res.json({ 
        success: true, 
        user: sanitizeUser(userWithDetails), 
        permissions 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  // Auth: Logout
  app.post("/api/auth/logout", async (req, res) => {
    const ctx = auditService.extractAuditContext(req);
    const userId = req.session?.userId;
    const username = req.session?.username;

    if (userId) {
      await auditService.logAuditEvent({
        ctx: { ...ctx, userId },
        eventType: "logout",
        severity: "info",
        resource: "user",
        resourceId: userId,
        action: "logout",
        description: `User logged out`,
      });
    }

    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
      }
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
  });

  // Auth: Register new user (pending admin approval)
  const registrationSchema = z.object({
    username: z.string().min(3, "Username must be at least 3 characters"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    fullName: z.string().min(1, "Full name is required"),
    email: z.string().email().optional().nullable().or(z.literal("")),
    phone: z.string().optional().nullable().or(z.literal("")),
    roleId: z.string().optional().nullable().or(z.literal("")),
    departmentId: z.string().optional().nullable().or(z.literal("")),
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      // Validate request body with Zod schema
      const validation = registrationSchema.safeParse(req.body);
      if (!validation.success) {
        const errors = validation.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ error: errors });
      }
      
      const { username, password, fullName, email, phone, roleId, departmentId } = validation.data;

      // Check if username already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Hash the password
      const bcrypt = await import("bcrypt");
      const hashedPassword = await bcrypt.hash(password, 10);

      // Get default tenant for this system
      const tenants = await storage.getTenants();
      const defaultTenant = tenants[0];
      
      if (!defaultTenant) {
        return res.status(500).json({ error: "System not configured properly" });
      }

      // Create user with pending status
      const newUser = await storage.createUser({
        username,
        password: hashedPassword,
        fullName,
        email: email || null,
        phone: phone || null,
        roleId: roleId || null,
        departmentId: departmentId || null,
        tenantId: defaultTenant.id,
        isActive: false, // Inactive until approved
        status: "pending", // Pending admin approval
      });

      // Send email notifications if SMTP is configured
      const emailConfig = getTenantEmailConfig(defaultTenant);
      if (emailConfig && email) {
        // Send confirmation to user
        const pendingEmail = getRegistrationPendingEmail(fullName, defaultTenant.name);
        await sendEmail(emailConfig, email, pendingEmail.subject, pendingEmail.html);

        // Notify admins about new registration
        const adminUsers = await storage.getUsers(defaultTenant.id);
        const admins = adminUsers.filter(u => u.role?.name === "super_admin" || u.role?.name === "admin");
        for (const admin of admins) {
          if (admin.email) {
            const notifyEmail = getNewUserNotificationEmail(admin.fullName, fullName, email, defaultTenant.name);
            await sendEmail(emailConfig, admin.email, notifyEmail.subject, notifyEmail.html);
          }
        }
      }

      res.status(201).json({ 
        success: true, 
        message: "Registration submitted. Your account is pending admin approval.",
        userId: newUser.id
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Get pending user registrations (for admin)
  app.get("/api/users/pending", async (req, res) => {
    try {
      const userId = req.session.userId;
      const tenantId = req.session.tenantId;
      if (!userId || !tenantId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      // Check if user has admin role
      const currentUser = await storage.getUserWithDetails(userId);
      if (!currentUser?.role || (currentUser.role.name !== "super_admin" && currentUser.role.name !== "admin")) {
        return res.status(403).json({ error: "Admin access required" });
      }
      
      const users = await storage.getUsers(tenantId);
      const pendingUsers = users.filter(u => u.status === "pending");
      res.json(pendingUsers);
    } catch (error) {
      console.error("Error fetching pending users:", error);
      res.status(500).json({ error: "Failed to fetch pending users" });
    }
  });

  // Approve/reject user registration
  // User approval schema
  const userApprovalSchema = z.object({
    approved: z.boolean(),
    reason: z.string().optional(),
  });

  app.post("/api/users/:id/approve", async (req, res) => {
    try {
      const userId = req.session.userId;
      const tenantId = req.session.tenantId;
      if (!userId || !tenantId) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      // Check if user has admin role
      const currentUser = await storage.getUserWithDetails(userId);
      if (!currentUser?.role || (currentUser.role.name !== "super_admin" && currentUser.role.name !== "admin")) {
        return res.status(403).json({ error: "Admin access required" });
      }
      
      // Validate request body with Zod schema
      const validation = userApprovalSchema.safeParse(req.body);
      if (!validation.success) {
        const errors = validation.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ error: errors });
      }
      
      const { id } = req.params;
      const { approved, reason } = validation.data;
      
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      
      // Verify user belongs to same tenant
      if (user.tenantId !== tenantId) {
        return res.status(403).json({ error: "Cannot approve users from other organizations" });
      }

      // Get tenant for email config
      const tenant = await storage.getTenant(tenantId);
      const emailConfig = tenant ? getTenantEmailConfig(tenant) : null;

      if (approved) {
        await storage.updateUser(id, { status: "approved", isActive: true });
        
        // Send approval email
        if (emailConfig && user.email) {
          const approvalEmail = getRegistrationApprovedEmail(user.fullName, user.username, tenant!.name);
          await sendEmail(emailConfig, user.email, approvalEmail.subject, approvalEmail.html);
        }
        
        res.json({ success: true, message: "User approved successfully" });
      } else {
        await storage.updateUser(id, { status: "rejected", isActive: false });
        
        // Send rejection email
        if (emailConfig && user.email) {
          const rejectionEmail = getRegistrationRejectedEmail(user.fullName, reason || "", tenant!.name);
          await sendEmail(emailConfig, user.email, rejectionEmail.subject, rejectionEmail.html);
        }
        
        res.json({ success: true, message: "User registration rejected" });
      }
    } catch (error) {
      console.error("Error approving user:", error);
      res.status(500).json({ error: "Failed to process user approval" });
    }
  });

  // Get available roles for registration
  app.get("/api/public/roles", async (req, res) => {
    try {
      const tenants = await storage.getTenants();
      const defaultTenant = tenants[0];
      if (!defaultTenant) {
        return res.json([]);
      }
      const roles = await storage.getRoles(defaultTenant.id);
      // Return only non-admin roles for public registration
      const publicRoles = roles.filter(r => r.name !== "super_admin" && r.level !== 100);
      res.json(publicRoles.map(r => ({ id: r.id, name: r.name, description: r.description })));
    } catch (error) {
      console.error("Error fetching public roles:", error);
      res.status(500).json({ error: "Failed to fetch roles" });
    }
  });

  // Get available departments for registration
  app.get("/api/public/departments", async (req, res) => {
    try {
      const tenants = await storage.getTenants();
      const defaultTenant = tenants[0];
      if (!defaultTenant) {
        return res.json([]);
      }
      const departments = await storage.getDepartments(defaultTenant.id);
      res.json(departments.map(d => ({ id: d.id, name: d.name })));
    } catch (error) {
      console.error("Error fetching public departments:", error);
      res.status(500).json({ error: "Failed to fetch departments" });
    }
  });

  // Auth: Get current user (requires session)
  app.get("/api/auth/me", async (req, res) => {
    try {
      const userId = req.session.userId;
      
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const user = await storage.getUserWithDetails(userId);
      if (!user) {
        // Session has invalid user, clear it
        req.session.destroy(() => {});
        return res.status(401).json({ error: "User not found" });
      }

      const permissions = await storage.getUserEffectivePermissions(userId);
      res.json({ user: sanitizeUser(user), permissions });
    } catch (error) {
      console.error("Error fetching current user:", error);
      res.status(500).json({ error: "Failed to fetch current user" });
    }
  });

  return httpServer;
}
