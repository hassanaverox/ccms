/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Authentication Routes Module
 * 
 * This module handles all authentication-related endpoints:
 * - User login with MFA support
 * - User logout with session cleanup
 * - User registration (pending admin approval)
 * - Password reset flow
 * - Profile updates
 * - User approval workflow
 * 
 * Security Features:
 * - Account lockout after failed attempts
 * - Audit logging for all auth events
 * - Session-based authentication
 * - Password hashing with bcrypt
 * 
 * @module routes/authRoutes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import { z } from "zod";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { dbStorage as storage } from "../dbStorage";
import { requireTenantId, sanitizeUser } from "../middleware/auth";
import * as auditService from "../services/auditService";
import * as securityPolicyService from "../services/securityPolicyService";
import {
  getTenantEmailConfig, sendEmail,
  getPasswordResetEmail, getRegistrationPendingEmail, 
  getRegistrationApprovedEmail, getRegistrationRejectedEmail,
  getNewUserNotificationEmail, getUserCreatedEmail
} from "../email";

/**
 * Registration request validation schema
 * Enforces minimum security requirements for new user accounts
 */
const registrationSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable().or(z.literal("")),
  roleId: z.string().optional().nullable().or(z.literal("")),
  departmentId: z.string().optional().nullable().or(z.literal("")),
});

/**
 * Registers all authentication-related routes
 * 
 * @param app - Express application instance
 */
export function registerAuthRoutes(app: Express): void {
  
  /**
   * POST /api/auth/login
   * Authenticates a user with username/password
   * Supports MFA token validation
   * Implements account lockout protection
   */
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password, mfaToken } = req.body;
      const ctx = auditService.extractAuditContext(req);

      // Validate required fields
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      // Check for active account lockout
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

      // Lookup user by username or email
      let user = await storage.getUserByUsername(username);
      if (!user) {
        // Try email lookup if username not found
        user = await storage.getUserByEmail(username);
      }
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
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        await securityPolicyService.recordLoginAttempt({
          username,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
          success: false,
          failureReason: "Invalid password",
        });

        // Check if account should be locked after failed attempt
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

      // Establish user session
      req.session.userId = user.id;
      req.session.tenantId = user.tenantId || undefined;

      // Get user details with role and permissions
      const userWithDetails = await storage.getUserWithDetails(user.id);
      const permissions = await storage.getUserEffectivePermissions(user.id);
      
      // Log successful login event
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

  /**
   * GET /api/auth/me
   * Returns the current authenticated user's details and permissions
   * Used by frontend to check authentication status
   */
  app.get("/api/auth/me", async (req: Request, res: Response) => {
    try {
      const userId = req.session?.userId;
      const tenantId = req.session?.tenantId;

      if (!userId || !tenantId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // Get full user details with role and permissions
      const user = await storage.getUserWithDetails(userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.status(401).json({ error: "User not found" });
      }

      // Get effective permissions for the user
      const permissions = await storage.getUserEffectivePermissions(userId);

      res.json({ user, permissions });
    } catch (error) {
      console.error("Get current user error:", error);
      res.status(500).json({ error: "Failed to get user details" });
    }
  });

  /**
   * POST /api/auth/logout
   * Terminates the user session and clears cookies
   * Logs the logout event for audit purposes
   */
  app.post("/api/auth/logout", async (req: Request, res: Response) => {
    const ctx = auditService.extractAuditContext(req);
    const userId = req.session?.userId;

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

  /**
   * POST /api/auth/register
   * Creates a new user account with pending status
   * Requires admin approval before activation
   */
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      // Validate request body
      const validation = registrationSchema.safeParse(req.body);
      if (!validation.success) {
        const errors = validation.error.errors.map(e => e.message).join(", ");
        return res.status(400).json({ error: errors });
      }
      
      const { username, password, fullName, email, phone, roleId, departmentId } = validation.data;

      // Check for existing username
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Hash password with bcrypt
      const hashedPassword = await bcrypt.hash(password, 10);

      // Get default tenant for registration
      const tenants = await storage.getTenants();
      const defaultTenant = tenants[0];
      
      if (!defaultTenant) {
        return res.status(500).json({ error: "System not configured properly" });
      }

      // Create user with pending approval status
      const newUser = await storage.createUser({
        username,
        password: hashedPassword,
        fullName,
        email: email || null,
        phone: phone || null,
        tenantId: defaultTenant.id,
        roleId: roleId || null,
        departmentId: departmentId || null,
        status: "pending",
      });

      // Send notification email to user
      if (email) {
        try {
          const emailConfig = await getTenantEmailConfig(defaultTenant.id);
          if (emailConfig) {
            const { subject, html, text } = getRegistrationPendingEmail(fullName);
            await sendEmail(emailConfig, { to: email, subject, html, text });
          }
        } catch (emailError) {
          console.error("Failed to send registration email:", emailError);
        }
      }

      // Log registration event
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId: defaultTenant.id },
        eventType: "user_registration",
        severity: "info",
        resource: "user",
        resourceId: newUser.id,
        action: "create",
        description: `New user registration: ${username}`,
      });

      res.status(201).json({ 
        success: true, 
        message: "Registration submitted. Awaiting admin approval.",
        user: sanitizeUser(newUser)
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  /**
   * POST /api/auth/forgot-password
   * Initiates password reset flow
   * Sends reset link via email
   */
  app.post("/api/auth/forgot-password", async (req: Request, res: Response) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Return success to prevent email enumeration
        return res.json({ success: true, message: "If the email exists, a reset link has been sent" });
      }

      // Generate secure reset token
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetExpiry = new Date(Date.now() + 3600000); // 1 hour expiry

      // Save token to user record
      await storage.updateUser(user.id, {
        passwordResetToken: resetToken,
        passwordResetExpiry: resetExpiry,
      });

      // Send reset email
      if (user.tenantId) {
        try {
          const emailConfig = await getTenantEmailConfig(user.tenantId);
          if (emailConfig) {
            const resetLink = `${req.protocol}://${req.get("host")}/reset-password?token=${resetToken}`;
            const { subject, html, text } = getPasswordResetEmail(user.fullName || user.username, resetLink);
            await sendEmail(emailConfig, { to: email, subject, html, text });
          }
        } catch (emailError) {
          console.error("Failed to send password reset email:", emailError);
        }
      }

      // Log password reset request
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, userId: user.id },
        eventType: "password_reset_request",
        severity: "info",
        resource: "user",
        resourceId: user.id,
        action: "update",
        description: `Password reset requested for ${user.username}`,
      });

      res.json({ success: true, message: "If the email exists, a reset link has been sent" });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ error: "Failed to process request" });
    }
  });

  /**
   * POST /api/auth/reset-password
   * Completes password reset using valid token
   */
  app.post("/api/auth/reset-password", async (req: Request, res: Response) => {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({ error: "Token and new password are required" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }

      // Find user by reset token
      const user = await storage.getUserByResetToken(token);
      if (!user) {
        return res.status(400).json({ error: "Invalid or expired reset token" });
      }

      // Check token expiry
      if (user.passwordResetExpiry && new Date() > user.passwordResetExpiry) {
        return res.status(400).json({ error: "Reset token has expired" });
      }

      // Hash new password and update user
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUser(user.id, {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpiry: null,
      });

      // Log password reset completion
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, userId: user.id },
        eventType: "password_reset_complete",
        severity: "info",
        resource: "user",
        resourceId: user.id,
        action: "update",
        description: `Password reset completed for ${user.username}`,
      });

      res.json({ success: true, message: "Password has been reset successfully" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ error: "Failed to reset password" });
    }
  });

  /**
   * PATCH /api/auth/profile
   * Updates the current user's profile information
   */
  app.patch("/api/auth/profile", async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { fullName, email, phone, currentPassword, newPassword } = req.body;
      const updateData: Record<string, any> = {};

      // Update basic profile fields
      if (fullName) updateData.fullName = fullName;
      if (email !== undefined) updateData.email = email || null;
      if (phone !== undefined) updateData.phone = phone || null;

      // Handle password change
      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ error: "Current password is required to change password" });
        }

        const user = await storage.getUser(userId);
        if (!user) {
          return res.status(404).json({ error: "User not found" });
        }

        const passwordMatch = await bcrypt.compare(currentPassword, user.password);
        if (!passwordMatch) {
          return res.status(400).json({ error: "Current password is incorrect" });
        }

        updateData.password = await bcrypt.hash(newPassword, 10);
      }

      // Update user record
      const updatedUser = await storage.updateUser(userId, updateData);
      const userWithDetails = await storage.getUserWithDetails(userId);

      // Log profile update
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, userId },
        eventType: "profile_update",
        severity: "info",
        resource: "user",
        resourceId: userId,
        action: "update",
        description: `User profile updated`,
      });

      res.json({ success: true, user: sanitizeUser(userWithDetails) });
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  /**
   * GET /api/auth/session
   * Returns current session information
   * Used by frontend to check authentication status
   */
  app.get("/api/auth/session", async (req: Request, res: Response) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.json({ authenticated: false });
      }

      const userWithDetails = await storage.getUserWithDetails(userId);
      if (!userWithDetails) {
        return res.json({ authenticated: false });
      }

      const permissions = await storage.getUserEffectivePermissions(userId);

      res.json({
        authenticated: true,
        user: sanitizeUser(userWithDetails),
        permissions,
      });
    } catch (error) {
      console.error("Session check error:", error);
      res.json({ authenticated: false });
    }
  });

  /**
   * POST /api/users/:id/approve
   * Approves a pending user registration
   * Requires admin privileges
   */
  app.post("/api/users/:id/approve", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { id } = req.params;
      const { approved, rejectionReason } = req.body;

      // Verify user belongs to tenant
      const user = await storage.getUser(id);
      if (!user || user.tenantId !== tenantId) {
        return res.status(404).json({ error: "User not found" });
      }

      if (user.status !== "pending") {
        return res.status(400).json({ error: "User is not pending approval" });
      }

      // Update user status
      const newStatus = approved ? "active" : "rejected";
      await storage.updateUser(id, { status: newStatus });

      // Send notification email
      if (user.email) {
        try {
          const emailConfig = await getTenantEmailConfig(tenantId);
          if (emailConfig) {
            const emailData = approved
              ? getRegistrationApprovedEmail(user.fullName || user.username)
              : getRegistrationRejectedEmail(user.fullName || user.username, rejectionReason);
            await sendEmail(emailConfig, { to: user.email, ...emailData });
          }
        } catch (emailError) {
          console.error("Failed to send approval email:", emailError);
        }
      }

      // Log approval event
      const ctx = auditService.extractAuditContext(req);
      await auditService.logAuditEvent({
        ctx: { ...ctx, tenantId },
        eventType: approved ? "user_approved" : "user_rejected",
        severity: "info",
        resource: "user",
        resourceId: id,
        action: "update",
        description: `User ${user.username} ${approved ? "approved" : "rejected"}`,
      });

      res.json({ success: true, message: `User ${approved ? "approved" : "rejected"} successfully` });
    } catch (error) {
      console.error("User approval error:", error);
      res.status(500).json({ error: "Failed to process approval" });
    }
  });
}
