/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Security Policy Service
 * 
 * This service manages security policies and controls:
 * - Password policies (length, complexity, history)
 * - Account lockout after failed attempts
 * - Session timeout configuration
 * - Segregation of Duties (SoD) rules
 * - Login attempt tracking
 * 
 * @module services/securityPolicyService
 * @author Averox Ltd Development Team
 */

import { db } from "../db";
import * as schema from "@shared/schema";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import bcrypt from "bcrypt";

export async function getSecurityPolicy(tenantId: string): Promise<schema.SecurityPolicy | null> {
  const [policy] = await db
    .select()
    .from(schema.securityPolicies)
    .where(eq(schema.securityPolicies.tenantId, tenantId));
  return policy || null;
}

export async function createOrUpdateSecurityPolicy(
  tenantId: string,
  updates: Partial<schema.InsertSecurityPolicy>
): Promise<schema.SecurityPolicy> {
  const existing = await getSecurityPolicy(tenantId);

  if (existing) {
    const [updated] = await db
      .update(schema.securityPolicies)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(schema.securityPolicies.tenantId, tenantId))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(schema.securityPolicies)
    .values({ tenantId, ...updates })
    .returning();
  return created;
}

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export async function validatePassword(
  password: string,
  tenantId: string
): Promise<PasswordValidationResult> {
  const policy = await getSecurityPolicy(tenantId);
  const errors: string[] = [];

  const minLength = policy?.minPasswordLength || 12;
  const requireUppercase = policy?.requireUppercase ?? true;
  const requireLowercase = policy?.requireLowercase ?? true;
  const requireNumbers = policy?.requireNumbers ?? true;
  const requireSpecialChars = policy?.requireSpecialChars ?? true;

  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  }

  if (requireUppercase && !/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (requireLowercase && !/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (requireNumbers && !/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  if (requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export async function checkPasswordHistory(
  userId: string,
  newPassword: string,
  tenantId: string
): Promise<{ reused: boolean; error?: string }> {
  const policy = await getSecurityPolicy(tenantId);
  const historyCount = policy?.passwordHistoryCount || 12;

  const history = await db
    .select()
    .from(schema.passwordHistory)
    .where(eq(schema.passwordHistory.userId, userId))
    .orderBy(desc(schema.passwordHistory.createdAt))
    .limit(historyCount);

  for (const entry of history) {
    const isMatch = await bcrypt.compare(newPassword, entry.passwordHash);
    if (isMatch) {
      return {
        reused: true,
        error: `Password was used in the last ${historyCount} passwords. Please choose a different password.`,
      };
    }
  }

  return { reused: false };
}

export async function addPasswordToHistory(userId: string, passwordHash: string): Promise<void> {
  await db.insert(schema.passwordHistory).values({
    userId,
    passwordHash,
  });
}

export async function recordLoginAttempt(params: {
  username: string;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  failureReason?: string;
}): Promise<void> {
  await db.insert(schema.loginAttempts).values(params);
}

export async function getRecentLoginAttempts(
  username: string,
  minutes: number = 30
): Promise<schema.LoginAttempt[]> {
  const since = new Date(Date.now() - minutes * 60 * 1000);
  
  return db
    .select()
    .from(schema.loginAttempts)
    .where(and(
      eq(schema.loginAttempts.username, username),
      gte(schema.loginAttempts.createdAt, since)
    ))
    .orderBy(desc(schema.loginAttempts.createdAt));
}

export async function shouldLockAccount(
  username: string,
  tenantId: string
): Promise<{ shouldLock: boolean; attempts: number; maxAttempts: number }> {
  const policy = await getSecurityPolicy(tenantId);
  const maxAttempts = policy?.maxLoginAttempts || 5;
  const lockoutDuration = policy?.lockoutDurationMinutes || 30;

  const recentAttempts = await getRecentLoginAttempts(username, lockoutDuration);
  const failedAttempts = recentAttempts.filter(a => !a.success);

  return {
    shouldLock: failedAttempts.length >= maxAttempts,
    attempts: failedAttempts.length,
    maxAttempts,
  };
}

export async function lockAccount(
  userId: string | null,
  username: string,
  reason: string,
  tenantId: string
): Promise<schema.AccountLockout> {
  const policy = await getSecurityPolicy(tenantId);
  const lockoutDuration = policy?.lockoutDurationMinutes || 30;
  const lockedUntil = new Date(Date.now() + lockoutDuration * 60 * 1000);

  const [lockout] = await db.insert(schema.accountLockouts).values({
    userId,
    username,
    reason,
    lockedUntil,
    unlockToken: crypto.randomUUID(),
  }).returning();

  return lockout;
}

export async function getActiveLockout(username: string): Promise<schema.AccountLockout | null> {
  const [lockout] = await db
    .select()
    .from(schema.accountLockouts)
    .where(and(
      eq(schema.accountLockouts.username, username),
      eq(schema.accountLockouts.isActive, true)
    ))
    .orderBy(desc(schema.accountLockouts.lockedAt))
    .limit(1);

  if (!lockout) return null;

  if (lockout.lockedUntil && new Date() > lockout.lockedUntil) {
    await db
      .update(schema.accountLockouts)
      .set({ isActive: false })
      .where(eq(schema.accountLockouts.id, lockout.id));
    return null;
  }

  return lockout;
}

export async function unlockAccount(
  lockoutId: string,
  unlockedBy: string
): Promise<boolean> {
  await db
    .update(schema.accountLockouts)
    .set({
      isActive: false,
      unlockedBy,
      unlockedAt: new Date(),
    })
    .where(eq(schema.accountLockouts.id, lockoutId));

  return true;
}

export async function clearLockoutHistory(tenantId: string): Promise<number> {
  const inactiveLockoutsForTenant = await db
    .select({ lockoutId: schema.accountLockouts.id })
    .from(schema.accountLockouts)
    .leftJoin(schema.users, eq(schema.accountLockouts.userId, schema.users.id))
    .where(and(
      eq(schema.accountLockouts.isActive, false),
      eq(schema.users.tenantId, tenantId)
    ));

  if (inactiveLockoutsForTenant.length === 0) {
    return 0;
  }

  const lockoutIds = inactiveLockoutsForTenant.map(l => l.lockoutId);
  let deletedCount = 0;
  
  for (const lockoutId of lockoutIds) {
    await db
      .delete(schema.accountLockouts)
      .where(eq(schema.accountLockouts.id, lockoutId));
    deletedCount++;
  }
  
  return deletedCount;
}

export async function getActiveLockouts(tenantId: string): Promise<schema.AccountLockout[]> {
  const lockouts = await db
    .select({
      lockout: schema.accountLockouts,
      user: schema.users,
    })
    .from(schema.accountLockouts)
    .leftJoin(schema.users, eq(schema.accountLockouts.userId, schema.users.id))
    .where(eq(schema.accountLockouts.isActive, true))
    .orderBy(desc(schema.accountLockouts.lockedAt));

  const now = new Date();
  const activeLockouts: schema.AccountLockout[] = [];

  for (const { lockout, user } of lockouts) {
    if (user && user.tenantId !== tenantId) {
      continue;
    }
    if (lockout.lockedUntil && now > lockout.lockedUntil) {
      await db
        .update(schema.accountLockouts)
        .set({ isActive: false })
        .where(eq(schema.accountLockouts.id, lockout.id));
    } else {
      activeLockouts.push({
        ...lockout,
        username: user?.username || lockout.username,
      });
    }
  }

  return activeLockouts;
}

export async function getSodRules(tenantId: string): Promise<schema.SodRule[]> {
  return db
    .select()
    .from(schema.sodRules)
    .where(and(
      eq(schema.sodRules.tenantId, tenantId),
      eq(schema.sodRules.isActive, true)
    ));
}

export async function createSodRule(rule: schema.InsertSodRule): Promise<schema.SodRule> {
  const [created] = await db.insert(schema.sodRules).values(rule).returning();
  return created;
}

export async function updateSodRule(
  ruleId: string,
  tenantId: string,
  updates: Partial<schema.InsertSodRule>
): Promise<schema.SodRule | null> {
  const [updated] = await db
    .update(schema.sodRules)
    .set({ ...updates, updatedAt: new Date() })
    .where(and(
      eq(schema.sodRules.id, ruleId),
      eq(schema.sodRules.tenantId, tenantId)
    ))
    .returning();
  return updated || null;
}

export async function deleteSodRule(
  ruleId: string,
  tenantId: string
): Promise<boolean> {
  const result = await db
    .delete(schema.sodRules)
    .where(and(
      eq(schema.sodRules.id, ruleId),
      eq(schema.sodRules.tenantId, tenantId)
    ))
    .returning();
  return result.length > 0;
}

export async function checkSodViolations(
  userId: string,
  tenantId: string,
  permissions: { resource: string; action: string }[]
): Promise<schema.SodRule[]> {
  const rules = await getSodRules(tenantId);
  const violations: schema.SodRule[] = [];

  for (const rule of rules) {
    const hasPermission1 = permissions.some(
      p => p.resource === rule.permission1Resource && p.action === rule.permission1Action
    );
    const hasPermission2 = permissions.some(
      p => p.resource === rule.permission2Resource && p.action === rule.permission2Action
    );

    if (hasPermission1 && hasPermission2) {
      violations.push(rule);
    }
  }

  return violations;
}

export async function recordSodViolation(violation: schema.InsertSodViolation): Promise<schema.SodViolation> {
  const [created] = await db.insert(schema.sodViolations).values(violation).returning();
  return created;
}

export async function getSodViolations(
  tenantId: string,
  status?: string
): Promise<schema.SodViolation[]> {
  const conditions = [eq(schema.sodViolations.tenantId, tenantId)];
  if (status) {
    conditions.push(eq(schema.sodViolations.status, status));
  }

  return db
    .select()
    .from(schema.sodViolations)
    .where(and(...conditions))
    .orderBy(desc(schema.sodViolations.detectedAt));
}

export async function acknowledgeSodViolation(
  violationId: string,
  acknowledgedBy: string
): Promise<schema.SodViolation | null> {
  const [updated] = await db
    .update(schema.sodViolations)
    .set({
      status: "acknowledged",
      acknowledgedBy,
      acknowledgedAt: new Date(),
    })
    .where(eq(schema.sodViolations.id, violationId))
    .returning();

  return updated || null;
}

export async function exemptSodViolation(
  violationId: string,
  exemptionReason: string,
  approvedBy: string,
  expiresAt?: Date
): Promise<schema.SodViolation | null> {
  const [updated] = await db
    .update(schema.sodViolations)
    .set({
      status: "exempted",
      exemptionReason,
      exemptionApprovedBy: approvedBy,
      exemptionExpiresAt: expiresAt,
    })
    .where(eq(schema.sodViolations.id, violationId))
    .returning();

  return updated || null;
}

export async function initializeDefaultSecurityPolicy(tenantId: string): Promise<schema.SecurityPolicy> {
  const existing = await getSecurityPolicy(tenantId);
  if (existing) return existing;

  return createOrUpdateSecurityPolicy(tenantId, {
    minPasswordLength: 12,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    passwordExpiryDays: 90,
    passwordHistoryCount: 12,
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 30,
    sessionTimeoutMinutes: 30,
    maxConcurrentSessions: 3,
    requireMfaForPrivilegedRoles: true,
    auditLogRetentionDays: 365,
    securityEventRetentionDays: 730,
    ipWhitelistEnabled: false,
  });
}

export async function initializeDefaultSodRules(tenantId: string): Promise<void> {
  const existingRules = await getSodRules(tenantId);
  if (existingRules.length > 0) return;

  const defaultRules: Omit<schema.InsertSodRule, "tenantId">[] = [
    {
      name: "Case Creation and Approval Separation",
      description: "Users who can create cases should not be able to approve them",
      permission1Resource: "cases",
      permission1Action: "create",
      permission2Resource: "cases",
      permission2Action: "approve",
      severity: "high",
    },
    {
      name: "User Creation and Role Assignment Separation",
      description: "Users who can create users should not be able to assign roles",
      permission1Resource: "users",
      permission1Action: "create",
      permission2Resource: "roles",
      permission2Action: "update",
      severity: "critical",
    },
    {
      name: "Expense Creation and Approval Separation",
      description: "Users who can create expenses should not be able to approve them",
      permission1Resource: "expenses",
      permission1Action: "create",
      permission2Resource: "expenses",
      permission2Action: "approve",
      severity: "high",
    },
    {
      name: "Document Upload and Deletion Separation",
      description: "Users who can upload documents should not be able to delete them",
      permission1Resource: "documents",
      permission1Action: "create",
      permission2Resource: "documents",
      permission2Action: "delete",
      severity: "medium",
    },
    {
      name: "Recovery Recording and Approval Separation",
      description: "Users who record recoveries should not approve them",
      permission1Resource: "recoveries",
      permission1Action: "create",
      permission2Resource: "recoveries",
      permission2Action: "approve",
      severity: "critical",
    },
  ];

  for (const rule of defaultRules) {
    await createSodRule({ ...rule, tenantId });
  }
}
