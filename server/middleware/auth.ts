/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Authentication and Authorization Middleware
 * 
 * This module provides middleware functions for:
 * - Session-based tenant identification
 * - Multi-tenant data isolation
 * - Resource ownership verification
 * - User sanitization for API responses
 * 
 * @module middleware/auth
 * @author Averox Ltd Development Team
 */

import type { Request, Response, NextFunction } from "express";
import { dbStorage as storage } from "../dbStorage";

/**
 * Extracts the tenant ID from the user session
 * Used for multi-tenant data isolation across all API endpoints
 * 
 * @param req - Express request object with session
 * @returns Tenant ID string or null if not authenticated
 */
export const getSessionTenantId = (req: Request): string | null => {
  return req.session.tenantId || null;
};

/**
 * Middleware to require an authenticated tenant
 * Returns 401 if no tenant ID in session
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @returns Tenant ID string or null (with 401 response sent)
 */
export const requireTenantId = (req: Request, res: Response): string | null => {
  const tenantId = getSessionTenantId(req);
  if (!tenantId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return tenantId;
};

/**
 * Verifies that a case belongs to the specified tenant
 * Prevents cross-tenant data access
 * 
 * @param caseId - The case ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyCaseOwnership = async (caseId: string, tenantId: string): Promise<boolean> => {
  const caseData = await storage.getCase(caseId);
  return caseData?.tenantId === tenantId;
};

/**
 * Verifies that a lawyer belongs to the specified tenant
 * 
 * @param lawyerId - The lawyer ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyLawyerOwnership = async (lawyerId: string, tenantId: string): Promise<boolean> => {
  const lawyer = await storage.getLawyer(lawyerId);
  return lawyer?.tenantId === tenantId;
};

/**
 * Verifies that an alert belongs to the specified tenant and optionally the user
 * For user-targeted alerts, only the target user can access them
 * 
 * @param alertId - The alert ID to verify
 * @param tenantId - The tenant ID to check against
 * @param userId - Optional user ID to check for user-targeted alerts
 * @returns Boolean indicating ownership
 */
export const verifyAlertOwnership = async (alertId: string, tenantId: string, userId?: string): Promise<boolean> => {
  const alert = await storage.getAlert(alertId);
  if (!alert || alert.tenantId !== tenantId) {
    return false;
  }
  // If alert is user-targeted, REQUIRE userId to match (deny if userId not provided or mismatched)
  if (alert.userId) {
    if (!userId || alert.userId !== userId) {
      return false;
    }
  }
  return true;
};

/**
 * Verifies that a role belongs to the specified tenant
 * 
 * @param roleId - The role ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyRoleOwnership = async (roleId: string, tenantId: string): Promise<boolean> => {
  const role = await storage.getRole(roleId);
  return role?.tenantId === tenantId;
};

/**
 * Verifies that a department belongs to the specified tenant
 * 
 * @param deptId - The department ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyDepartmentOwnership = async (deptId: string, tenantId: string): Promise<boolean> => {
  const dept = await storage.getDepartment(deptId);
  return dept?.tenantId === tenantId;
};

/**
 * Verifies that a region belongs to the specified tenant
 * 
 * @param regionId - The region ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyRegionOwnership = async (regionId: string, tenantId: string): Promise<boolean> => {
  const region = await storage.getRegion(regionId);
  return region?.tenantId === tenantId;
};

/**
 * Verifies that a city belongs to the specified tenant (via region)
 * 
 * @param cityId - The city ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyCityOwnership = async (cityId: string, tenantId: string): Promise<boolean> => {
  const city = await storage.getCity(cityId);
  if (!city) return false;
  return verifyRegionOwnership(city.regionId, tenantId);
};

/**
 * Verifies that a user belongs to the specified tenant
 * 
 * @param userId - The user ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyUserOwnership = async (userId: string, tenantId: string): Promise<boolean> => {
  const user = await storage.getUser(userId);
  return user?.tenantId === tenantId;
};

/**
 * Verifies that a collateral record belongs to the specified tenant
 * 
 * @param collateralId - The collateral ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyCollateralOwnership = async (collateralId: string, tenantId: string): Promise<boolean> => {
  const collateral = await storage.getCollateral(collateralId);
  if (!collateral) return false;
  return verifyCaseOwnership(collateral.caseId, tenantId);
};

/**
 * Verifies that an expense record belongs to the specified tenant
 * 
 * @param expenseId - The expense ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyExpenseOwnership = async (expenseId: string, tenantId: string): Promise<boolean> => {
  const expense = await storage.getExpense(expenseId);
  if (!expense) return false;
  return verifyCaseOwnership(expense.caseId, tenantId);
};

/**
 * Verifies that a fee milestone record belongs to the specified tenant
 * 
 * @param milestoneId - The milestone ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyMilestoneOwnership = async (milestoneId: string, tenantId: string): Promise<boolean> => {
  const milestone = await storage.getMilestone(milestoneId);
  if (!milestone) return false;
  return verifyCaseOwnership(milestone.caseId, tenantId);
};

/**
 * Verifies that a recovery record belongs to the specified tenant
 * 
 * @param recoveryId - The recovery ID to verify
 * @param tenantId - The tenant ID to check against
 * @returns Boolean indicating ownership
 */
export const verifyRecoveryOwnership = async (recoveryId: string, tenantId: string): Promise<boolean> => {
  const recovery = await storage.getRecovery(recoveryId);
  if (!recovery) return false;
  return verifyCaseOwnership(recovery.caseId, tenantId);
};

/**
 * Sanitizes user objects by removing sensitive fields before API responses
 * Removes: password, passwordResetToken, passwordResetExpiry
 * 
 * @param user - User object that may contain sensitive fields
 * @returns Sanitized user object without sensitive data
 */
export const sanitizeUser = <T extends { 
  password?: string; 
  passwordResetToken?: string | null; 
  passwordResetExpiry?: Date | null 
}>(user: T | null | undefined): Omit<T, 'password' | 'passwordResetToken' | 'passwordResetExpiry'> | null => {
  if (!user) return null;
  const { password, passwordResetToken, passwordResetExpiry, ...sanitized } = user;
  return sanitized as Omit<T, 'password' | 'passwordResetToken' | 'passwordResetExpiry'>;
};
