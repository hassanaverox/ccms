import type { Express, Request, Response } from "express";
import { z } from "zod";
import * as auditService from "../services/auditService";
import * as mfaService from "../services/mfaService";
import * as securityPolicyService from "../services/securityPolicyService";
import * as sessionService from "../services/sessionService";
import { dbStorage as storage } from "../dbStorage";

export function registerSecurityRoutes(app: Express) {
  const requireTenantId = (req: Request, res: Response): string | null => {
    const tenantId = req.session?.tenantId;
    if (!tenantId) {
      res.status(401).json({ error: "Not authenticated" });
      return null;
    }
    return tenantId;
  };

  const requireUserId = (req: Request, res: Response): string | null => {
    const userId = req.session?.userId;
    if (!userId) {
      res.status(401).json({ error: "Not authenticated" });
      return null;
    }
    return userId;
  };

  const requireSuperAdmin = async (req: Request, res: Response): Promise<boolean> => {
    const userId = req.session?.userId;
    if (!userId) {
      res.status(401).json({ error: "Not authenticated" });
      return false;
    }
    const user = await storage.getUserWithDetails(userId);
    if (!user || user.role?.name !== "super_admin") {
      res.status(403).json({ error: "Super admin access required" });
      return false;
    }
    return true;
  };

  // ============================================================================
  // AUDIT LOGS
  // ============================================================================

  app.get("/api/security/audit-logs", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const {
        userId,
        eventType,
        resource,
        resourceId,
        severity,
        startDate,
        endDate,
        limit = "100",
        offset = "0",
      } = req.query;

      const result = await auditService.getAuditLogs({
        tenantId,
        userId: userId as string,
        eventType: eventType as string,
        resource: resource as string,
        resourceId: resourceId as string,
        severity: severity as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ error: "Failed to fetch audit logs" });
    }
  });

  app.get("/api/security/audit-logs/export", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { startDate, endDate, format = "json" } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({ error: "Start date and end date are required" });
      }

      const logs = await auditService.exportAuditLogsForSIEM({
        tenantId,
        startDate: new Date(startDate as string),
        endDate: new Date(endDate as string),
      });

      if (format === "csv") {
        const headers = Object.keys(logs[0] || {});
        const csv = [
          headers.join(","),
          ...logs.map(log => headers.map(h => JSON.stringify((log as any)[h] || "")).join(",")),
        ].join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename=audit-logs-${Date.now()}.csv`);
        res.send(csv);
      } else {
        res.json(logs);
      }
    } catch (error) {
      console.error("Error exporting audit logs:", error);
      res.status(500).json({ error: "Failed to export audit logs" });
    }
  });

  app.delete("/api/security/audit-logs", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { olderThanDays = "90" } = req.query;
      const days = parseInt(olderThanDays as string);

      if (isNaN(days) || days < 30) {
        return res.status(400).json({ error: "olderThanDays must be at least 30" });
      }

      const count = await auditService.clearAuditLogs(tenantId, days);

      res.json({ success: true, count });
    } catch (error) {
      console.error("Error clearing audit logs:", error);
      res.status(500).json({ error: "Failed to clear audit logs" });
    }
  });

  // ============================================================================
  // SECURITY EVENTS
  // ============================================================================

  app.get("/api/security/events", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const {
        eventType,
        severity,
        acknowledged,
        startDate,
        endDate,
        limit = "100",
        offset = "0",
      } = req.query;

      const result = await auditService.getSecurityEvents({
        tenantId,
        eventType: eventType as string,
        severity: severity as string,
        acknowledged: acknowledged === "true" ? true : acknowledged === "false" ? false : undefined,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching security events:", error);
      res.status(500).json({ error: "Failed to fetch security events" });
    }
  });

  app.post("/api/security/events/:id/acknowledge", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const event = await auditService.acknowledgeSecurityEvent(req.params.id, userId);
      if (!event) {
        return res.status(404).json({ error: "Security event not found" });
      }

      res.json(event);
    } catch (error) {
      console.error("Error acknowledging security event:", error);
      res.status(500).json({ error: "Failed to acknowledge security event" });
    }
  });

  app.delete("/api/security/events/:id", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const deleted = await auditService.deleteSecurityEvent(req.params.id, tenantId);
      if (!deleted) {
        return res.status(404).json({ error: "Security event not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting security event:", error);
      res.status(500).json({ error: "Failed to delete security event" });
    }
  });

  app.delete("/api/security/events", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { acknowledged } = req.query;
      const count = await auditService.clearSecurityEvents(tenantId, acknowledged === "true");

      res.json({ success: true, count });
    } catch (error) {
      console.error("Error clearing security events:", error);
      res.status(500).json({ error: "Failed to clear security events" });
    }
  });

  app.post("/api/security/events/acknowledge-all", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const userId = requireUserId(req, res);
      if (!userId) return;

      const count = await auditService.acknowledgeAllSecurityEvents(tenantId, userId);

      res.json({ success: true, count });
    } catch (error) {
      console.error("Error acknowledging all security events:", error);
      res.status(500).json({ error: "Failed to acknowledge all security events" });
    }
  });

  // ============================================================================
  // DATA ACCESS LOGS
  // ============================================================================

  app.get("/api/security/data-access-logs", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const {
        userId,
        entityType,
        entityId,
        accessType,
        startDate,
        endDate,
        limit = "100",
        offset = "0",
      } = req.query;

      const result = await auditService.getDataAccessLogs({
        tenantId,
        userId: userId as string,
        entityType: entityType as string,
        entityId: entityId as string,
        accessType: accessType as string,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching data access logs:", error);
      res.status(500).json({ error: "Failed to fetch data access logs" });
    }
  });

  // ============================================================================
  // MFA MANAGEMENT
  // ============================================================================

  app.get("/api/security/mfa/status", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const settings = await mfaService.getMfaSettings(userId);
      res.json({
        enabled: settings?.isEnabled || false,
        type: settings?.mfaType || null,
        backupCodesRemaining: settings?.backupCodes ? 10 - (settings.backupCodesUsed || 0) : 0,
        lastUsedAt: settings?.lastUsedAt,
      });
    } catch (error) {
      console.error("Error fetching MFA status:", error);
      res.status(500).json({ error: "Failed to fetch MFA status" });
    }
  });

  app.post("/api/security/mfa/setup", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const result = await mfaService.setupMfa(userId);
      res.json({
        secret: result.secret,
        qrCodeUrl: result.qrCodeUrl,
        backupCodes: result.backupCodes,
      });
    } catch (error) {
      console.error("Error setting up MFA:", error);
      res.status(500).json({ error: "Failed to setup MFA" });
    }
  });

  app.post("/api/security/mfa/verify", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const { token } = req.body;
      if (!token) {
        return res.status(400).json({ error: "Token is required" });
      }

      const verified = await mfaService.verifyAndEnableMfa(userId, token);
      if (!verified) {
        return res.status(400).json({ error: "Invalid token" });
      }

      const ctx = auditService.extractAuditContext(req);
      await auditService.logSecurityEvent({
        ctx: { ...ctx, userId },
        eventType: "mfa_enabled",
        severity: "info",
        source: "mfa_service",
        message: "MFA enabled for user",
      });

      res.json({ success: true, message: "MFA enabled successfully" });
    } catch (error) {
      console.error("Error verifying MFA:", error);
      res.status(500).json({ error: "Failed to verify MFA" });
    }
  });

  app.post("/api/security/mfa/disable", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const { token } = req.body;
      if (!token) {
        return res.status(400).json({ error: "Token is required for verification" });
      }

      const verified = await mfaService.verifyMfaToken(userId, token);
      if (!verified) {
        return res.status(400).json({ error: "Invalid token" });
      }

      await mfaService.disableMfa(userId);

      const ctx = auditService.extractAuditContext(req);
      await auditService.logSecurityEvent({
        ctx: { ...ctx, userId },
        eventType: "mfa_disabled",
        severity: "medium",
        source: "mfa_service",
        message: "MFA disabled for user",
      });

      res.json({ success: true, message: "MFA disabled successfully" });
    } catch (error) {
      console.error("Error disabling MFA:", error);
      res.status(500).json({ error: "Failed to disable MFA" });
    }
  });

  app.post("/api/security/mfa/regenerate-backup-codes", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const { token } = req.body;
      if (!token) {
        return res.status(400).json({ error: "Token is required for verification" });
      }

      const verified = await mfaService.verifyMfaToken(userId, token);
      if (!verified) {
        return res.status(400).json({ error: "Invalid token" });
      }

      const codes = await mfaService.regenerateBackupCodes(userId);
      if (!codes) {
        return res.status(400).json({ error: "MFA is not enabled" });
      }

      res.json({ backupCodes: codes });
    } catch (error) {
      console.error("Error regenerating backup codes:", error);
      res.status(500).json({ error: "Failed to regenerate backup codes" });
    }
  });

  // ============================================================================
  // SECURITY POLICIES
  // ============================================================================

  app.get("/api/security/policy", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      let policy = await securityPolicyService.getSecurityPolicy(tenantId);
      if (!policy) {
        policy = await securityPolicyService.initializeDefaultSecurityPolicy(tenantId);
      }

      res.json(policy);
    } catch (error) {
      console.error("Error fetching security policy:", error);
      res.status(500).json({ error: "Failed to fetch security policy" });
    }
  });

  const securityPolicyUpdateSchema = z.object({
    passwordMinLength: z.number().min(8).max(32).optional(),
    passwordRequireUppercase: z.boolean().optional(),
    passwordRequireLowercase: z.boolean().optional(),
    passwordRequireNumbers: z.boolean().optional(),
    passwordRequireSpecial: z.boolean().optional(),
    passwordHistoryCount: z.number().min(0).max(24).optional(),
    passwordExpiryDays: z.number().min(0).max(365).optional(),
    maxFailedLoginAttempts: z.number().min(3).max(10).optional(),
    lockoutDurationMinutes: z.number().min(5).max(60).optional(),
    sessionTimeoutMinutes: z.number().min(5).max(480).optional(),
    maxConcurrentSessions: z.number().min(1).max(10).optional(),
    requireReauthForSensitive: z.boolean().optional(),
    mfaRequiredForHierarchy: z.number().min(20).max(100).optional(),
  });

  app.put("/api/security/policy", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const parseResult = securityPolicyUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid policy data", 
          details: parseResult.error.errors 
        });
      }

      const policy = await securityPolicyService.createOrUpdateSecurityPolicy(tenantId, parseResult.data);

      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx,
        eventType: "data_modification",
        severity: "high",
        resource: "security_policy",
        resourceId: policy.id,
        action: "update",
        description: "Security policy updated",
        newValue: parseResult.data,
      });

      res.json(policy);
    } catch (error) {
      console.error("Error updating security policy:", error);
      res.status(500).json({ error: "Failed to update security policy" });
    }
  });

  // ============================================================================
  // SEGREGATION OF DUTIES
  // ============================================================================

  app.get("/api/security/sod/rules", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const rules = await securityPolicyService.getSodRules(tenantId);
      res.json(rules);
    } catch (error) {
      console.error("Error fetching SoD rules:", error);
      res.status(500).json({ error: "Failed to fetch SoD rules" });
    }
  });

  const validResources = ["cases", "hearings", "documents", "lawyers", "users", "roles", "departments", "regions", "cities", "alerts", "collaterals", "expenses", "recoveries"];
  const validActions = ["create", "read", "update", "delete", "approve", "export"];

  const sodRuleCreateSchema = z.object({
    name: z.string().min(3).max(100),
    description: z.string().max(500).optional(),
    permission1Resource: z.enum(validResources as [string, ...string[]]),
    permission1Action: z.enum(validActions as [string, ...string[]]),
    permission2Resource: z.enum(validResources as [string, ...string[]]),
    permission2Action: z.enum(validActions as [string, ...string[]]),
    severity: z.enum(["low", "medium", "high", "critical"]).optional(),
  });

  app.post("/api/security/sod/rules", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const parseResult = sodRuleCreateSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid SoD rule data", 
          details: parseResult.error.errors 
        });
      }

      const rule = await securityPolicyService.createSodRule({
        tenantId,
        ...parseResult.data,
      });

      res.status(201).json(rule);
    } catch (error) {
      console.error("Error creating SoD rule:", error);
      res.status(500).json({ error: "Failed to create SoD rule" });
    }
  });

  app.put("/api/security/sod/rules/:id", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const parseResult = sodRuleCreateSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid SoD rule data", 
          details: parseResult.error.errors 
        });
      }

      const rule = await securityPolicyService.updateSodRule(
        req.params.id,
        tenantId,
        parseResult.data
      );

      if (!rule) {
        return res.status(404).json({ error: "SoD rule not found" });
      }

      res.json(rule);
    } catch (error) {
      console.error("Error updating SoD rule:", error);
      res.status(500).json({ error: "Failed to update SoD rule" });
    }
  });

  app.delete("/api/security/sod/rules/:id", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const deleted = await securityPolicyService.deleteSodRule(req.params.id, tenantId);

      if (!deleted) {
        return res.status(404).json({ error: "SoD rule not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting SoD rule:", error);
      res.status(500).json({ error: "Failed to delete SoD rule" });
    }
  });

  app.get("/api/security/sod/violations", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { status } = req.query;
      const violations = await securityPolicyService.getSodViolations(tenantId, status as string);
      res.json(violations);
    } catch (error) {
      console.error("Error fetching SoD violations:", error);
      res.status(500).json({ error: "Failed to fetch SoD violations" });
    }
  });

  app.post("/api/security/sod/violations/:id/acknowledge", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const userId = requireUserId(req, res);
      if (!userId) return;

      const violation = await securityPolicyService.acknowledgeSodViolation(req.params.id, userId);
      if (!violation) {
        return res.status(404).json({ error: "Violation not found" });
      }

      res.json(violation);
    } catch (error) {
      console.error("Error acknowledging SoD violation:", error);
      res.status(500).json({ error: "Failed to acknowledge SoD violation" });
    }
  });

  app.post("/api/security/sod/violations/:id/exempt", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const userId = requireUserId(req, res);
      if (!userId) return;

      const { reason, expiresAt } = req.body;
      if (!reason) {
        return res.status(400).json({ error: "Exemption reason is required" });
      }

      const violation = await securityPolicyService.exemptSodViolation(
        req.params.id,
        reason,
        userId,
        expiresAt ? new Date(expiresAt) : undefined
      );

      if (!violation) {
        return res.status(404).json({ error: "Violation not found" });
      }

      res.json(violation);
    } catch (error) {
      console.error("Error exempting SoD violation:", error);
      res.status(500).json({ error: "Failed to exempt SoD violation" });
    }
  });

  app.post("/api/security/sod/check", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { userId, permissions } = req.body;
      if (!userId || !permissions) {
        return res.status(400).json({ error: "User ID and permissions are required" });
      }

      const violations = await securityPolicyService.checkSodViolations(userId, tenantId, permissions);
      res.json({
        hasViolations: violations.length > 0,
        violations,
      });
    } catch (error) {
      console.error("Error checking SoD violations:", error);
      res.status(500).json({ error: "Failed to check SoD violations" });
    }
  });

  // ============================================================================
  // SESSION MANAGEMENT
  // ============================================================================

  app.get("/api/security/sessions", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      const sessions = await sessionService.getUserActiveSessions(userId);
      res.json(sessions.map(s => ({
        id: s.id,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        deviceType: s.deviceType,
        location: s.location,
        lastActivityAt: s.lastActivityAt,
        createdAt: s.createdAt,
        mfaVerified: s.mfaVerified,
        isCurrent: s.sessionToken === req.sessionID,
      })));
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  app.delete("/api/security/sessions/:id", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      await sessionService.invalidateSession(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error invalidating session:", error);
      res.status(500).json({ error: "Failed to invalidate session" });
    }
  });

  app.delete("/api/security/sessions", async (req, res) => {
    try {
      const userId = requireUserId(req, res);
      if (!userId) return;

      await sessionService.invalidateAllUserSessions(userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error invalidating all sessions:", error);
      res.status(500).json({ error: "Failed to invalidate sessions" });
    }
  });

  app.get("/api/security/sessions/stats", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const stats = await sessionService.getSessionStats(tenantId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching session stats:", error);
      res.status(500).json({ error: "Failed to fetch session stats" });
    }
  });

  // ============================================================================
  // ACCOUNT LOCKOUTS
  // ============================================================================

  app.get("/api/security/lockouts", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { username } = req.query;
      
      if (username) {
        const lockout = await securityPolicyService.getActiveLockout(username as string);
        res.json(lockout ? [lockout] : []);
      } else {
        const lockouts = await securityPolicyService.getActiveLockouts(tenantId);
        res.json(lockouts);
      }
    } catch (error) {
      console.error("Error fetching lockouts:", error);
      res.status(500).json({ error: "Failed to fetch lockouts" });
    }
  });

  app.post("/api/security/lockouts/:id/unlock", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const userId = requireUserId(req, res);
      if (!userId) return;

      await securityPolicyService.unlockAccount(req.params.id, userId);

      const ctx = auditService.extractAuditContext(req);
      await auditService.logSecurityEvent({
        ctx,
        eventType: "user_unlocked",
        severity: "medium",
        source: "admin",
        message: `Account unlocked by administrator`,
        details: { lockoutId: req.params.id },
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error unlocking account:", error);
      res.status(500).json({ error: "Failed to unlock account" });
    }
  });

  app.delete("/api/security/lockouts/history", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const count = await securityPolicyService.clearLockoutHistory(tenantId);

      res.json({ success: true, count });
    } catch (error) {
      console.error("Error clearing lockout history:", error);
      res.status(500).json({ error: "Failed to clear lockout history" });
    }
  });

  // ============================================================================
  // SECURITY DASHBOARD
  // ============================================================================

  app.get("/api/security/dashboard", async (req, res) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [
        recentEvents,
        auditLogs24h,
        sessionStats,
        sodViolations,
        activeLockouts,
      ] = await Promise.all([
        auditService.getSecurityEvents({
          tenantId,
          startDate: weekAgo,
          limit: 10,
        }),
        auditService.getAuditLogs({
          tenantId,
          startDate: dayAgo,
          limit: 1000,
        }),
        sessionService.getSessionStats(tenantId),
        securityPolicyService.getSodViolations(tenantId, "open"),
        securityPolicyService.getActiveLockouts(tenantId),
      ]);

      const criticalEvents = recentEvents.events.filter(e => 
        e.severity === "critical" || e.severity === "high"
      );

      const failedLogins = auditLogs24h.logs.filter(log => 
        log.eventType === "login_failed"
      ).length;

      res.json({
        totalEvents: auditLogs24h.total,
        criticalEvents: criticalEvents.length,
        failedLogins: failedLogins,
        activeLockouts: activeLockouts.length,
        activeSessions: sessionStats.activeSessions,
        uniqueUsers: sessionStats.uniqueUsers,
        recentSecurityEvents: recentEvents.events.slice(0, 5),
        openSodViolations: sodViolations.length,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error fetching security dashboard:", error);
      res.status(500).json({ error: "Failed to fetch security dashboard" });
    }
  });

  // ============================================================================
  // SIEM INTEGRATION - Webhook Management (Super Admin Only)
  // ============================================================================

  const siemWebhookSchema = z.object({
    name: z.string().min(3).max(100),
    description: z.string().max(500).optional(),
    url: z.string().url(),
    authType: z.enum(["none", "bearer", "basic", "api_key"]).optional(),
    authHeader: z.string().max(100).optional(),
    authValue: z.string().max(500).optional(),
    format: z.enum(["json", "cef", "syslog"]).optional(),
    eventTypes: z.array(z.string()).optional(),
    severityFilter: z.enum(["info", "low", "medium", "high", "critical"]).optional(),
    batchSize: z.number().min(1).max(1000).optional(),
    flushIntervalSeconds: z.number().min(10).max(3600).optional(),
    retryAttempts: z.number().min(0).max(10).optional(),
    timeoutSeconds: z.number().min(5).max(120).optional(),
    isActive: z.boolean().optional(),
  });

  app.get("/api/security/siem/webhooks", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const webhooks = await auditService.getSiemWebhooks(tenantId);
      res.json(webhooks);
    } catch (error) {
      console.error("Error fetching SIEM webhooks:", error);
      res.status(500).json({ error: "Failed to fetch SIEM webhooks" });
    }
  });

  app.post("/api/security/siem/webhooks", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const userId = req.session?.userId;

      const parseResult = siemWebhookSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid webhook data", 
          details: parseResult.error.errors 
        });
      }

      const { eventTypes, ...restData } = parseResult.data;
      const webhook = await auditService.createSiemWebhook({
        tenantId,
        createdBy: userId,
        eventTypes: eventTypes ? JSON.stringify(eventTypes) : null,
        ...restData,
      });

      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx,
        eventType: "data_modification",
        severity: "high",
        resource: "siem_webhook",
        resourceId: webhook.id,
        action: "create",
        description: `SIEM webhook '${parseResult.data.name}' created`,
        newValue: { name: parseResult.data.name, url: parseResult.data.url },
      });

      res.status(201).json(webhook);
    } catch (error) {
      console.error("Error creating SIEM webhook:", error);
      res.status(500).json({ error: "Failed to create SIEM webhook" });
    }
  });

  app.put("/api/security/siem/webhooks/:id", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const parseResult = siemWebhookSchema.partial().safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          error: "Invalid webhook data", 
          details: parseResult.error.errors 
        });
      }

      const updateData = {
        ...parseResult.data,
        eventTypes: parseResult.data.eventTypes ? JSON.stringify(parseResult.data.eventTypes) : undefined,
      };

      const webhook = await auditService.updateSiemWebhook(req.params.id, tenantId, updateData);
      if (!webhook) {
        return res.status(404).json({ error: "Webhook not found" });
      }

      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx,
        eventType: "data_modification",
        severity: "high",
        resource: "siem_webhook",
        resourceId: req.params.id,
        action: "update",
        description: `SIEM webhook updated`,
        newValue: parseResult.data,
      });

      res.json(webhook);
    } catch (error) {
      console.error("Error updating SIEM webhook:", error);
      res.status(500).json({ error: "Failed to update SIEM webhook" });
    }
  });

  app.delete("/api/security/siem/webhooks/:id", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const deleted = await auditService.deleteSiemWebhook(req.params.id, tenantId);
      if (!deleted) {
        return res.status(404).json({ error: "Webhook not found" });
      }

      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx,
        eventType: "data_modification",
        severity: "high",
        resource: "siem_webhook",
        resourceId: req.params.id,
        action: "delete",
        description: "SIEM webhook deleted",
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting SIEM webhook:", error);
      res.status(500).json({ error: "Failed to delete SIEM webhook" });
    }
  });

  app.post("/api/security/siem/webhooks/:id/test", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const result = await auditService.testSiemWebhook(req.params.id, tenantId);
      res.json(result);
    } catch (error) {
      console.error("Error testing SIEM webhook:", error);
      res.status(500).json({ error: "Failed to test SIEM webhook" });
    }
  });

  app.get("/api/security/siem/webhooks/:id/logs", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { limit = "50" } = req.query;
      const logs = await auditService.getSiemDeliveryLogs(req.params.id, parseInt(limit as string));
      res.json(logs);
    } catch (error) {
      console.error("Error fetching SIEM delivery logs:", error);
      res.status(500).json({ error: "Failed to fetch delivery logs" });
    }
  });

  // Enhanced export with CEF and Syslog formats
  app.get("/api/security/audit-logs/export/siem", async (req, res) => {
    try {
      if (!await requireSuperAdmin(req, res)) return;

      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { startDate, endDate, format = "json" } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({ error: "Start date and end date are required" });
      }

      const logs = await auditService.exportAuditLogsForSIEM({
        tenantId,
        startDate: new Date(startDate as string),
        endDate: new Date(endDate as string),
      });

      if (format === "cef") {
        const cefLogs = logs.map(log => auditService.formatLogAsCEF(log));
        res.setHeader("Content-Type", "text/plain");
        res.setHeader("Content-Disposition", `attachment; filename=audit-logs-${Date.now()}.cef`);
        res.send(cefLogs.join("\n"));
      } else if (format === "syslog") {
        const syslogLogs = logs.map(log => auditService.formatLogAsSyslog(log));
        res.setHeader("Content-Type", "text/plain");
        res.setHeader("Content-Disposition", `attachment; filename=audit-logs-${Date.now()}.log`);
        res.send(syslogLogs.join("\n"));
      } else {
        res.json(logs);
      }
    } catch (error) {
      console.error("Error exporting audit logs for SIEM:", error);
      res.status(500).json({ error: "Failed to export audit logs" });
    }
  });
}
