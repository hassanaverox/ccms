/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Multi-Factor Authentication (MFA) Service
 * 
 * This service provides TOTP-based multi-factor authentication:
 * - QR code generation for authenticator apps
 * - TOTP token validation
 * - Backup codes generation and validation
 * - Encrypted secret storage using AES-256-GCM
 * 
 * @module services/mfaService
 * @author Averox Ltd Development Team
 */

import { db } from "../db";
import * as schema from "@shared/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";
import * as OTPAuth from "otplib";

const authenticator = OTPAuth.authenticator;

const ENCRYPTION_KEY = process.env.MFA_ENCRYPTION_KEY || process.env.SESSION_SECRET || "default-mfa-key-change-in-production";

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag();
  return iv.toString("hex") + ":" + authTag.toString("hex") + ":" + encrypted;
}

function decrypt(encryptedText: string): string {
  const parts = encryptedText.split(":");
  const iv = Buffer.from(parts[0], "hex");
  const authTag = Buffer.from(parts[1], "hex");
  const encrypted = parts[2];
  const key = crypto.scryptSync(ENCRYPTION_KEY, "salt", 32);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();
    codes.push(`${code.slice(0, 4)}-${code.slice(4, 8)}`);
  }
  return codes;
}

export async function getMfaSettings(userId: string): Promise<schema.MfaSetting | null> {
  const [settings] = await db
    .select()
    .from(schema.mfaSettings)
    .where(eq(schema.mfaSettings.userId, userId));
  return settings || null;
}

export async function setupMfa(userId: string, mfaType: "totp" = "totp"): Promise<{
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}> {
  const secret = authenticator.generateSecret();
  const backupCodes = generateBackupCodes(10);

  const existingSettings = await getMfaSettings(userId);
  
  if (existingSettings) {
    await db
      .update(schema.mfaSettings)
      .set({
        mfaType,
        secret: encrypt(secret),
        backupCodes: encrypt(JSON.stringify(backupCodes)),
        backupCodesUsed: 0,
        isEnabled: false,
        updatedAt: new Date(),
      })
      .where(eq(schema.mfaSettings.userId, userId));
  } else {
    await db.insert(schema.mfaSettings).values({
      userId,
      mfaType,
      secret: encrypt(secret),
      backupCodes: encrypt(JSON.stringify(backupCodes)),
      isEnabled: false,
    });
  }

  const otpAuthUrl = authenticator.keyuri(userId, "Averox Legal", secret);

  return {
    secret,
    qrCodeUrl: otpAuthUrl,
    backupCodes,
  };
}

export async function verifyAndEnableMfa(userId: string, token: string): Promise<boolean> {
  const settings = await getMfaSettings(userId);
  if (!settings || !settings.secret) {
    return false;
  }

  const secret = decrypt(settings.secret);
  const isValid = authenticator.verify({ token, secret });

  if (isValid) {
    await db
      .update(schema.mfaSettings)
      .set({
        isEnabled: true,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(schema.mfaSettings.userId, userId));
    return true;
  }

  return false;
}

export async function verifyMfaToken(userId: string, token: string): Promise<boolean> {
  const settings = await getMfaSettings(userId);
  if (!settings || !settings.isEnabled || !settings.secret) {
    return false;
  }

  const secret = decrypt(settings.secret);
  const isValid = authenticator.verify({ token, secret });

  if (isValid) {
    await db
      .update(schema.mfaSettings)
      .set({ lastUsedAt: new Date() })
      .where(eq(schema.mfaSettings.userId, userId));
  }

  return isValid;
}

export async function verifyBackupCode(userId: string, code: string): Promise<boolean> {
  const settings = await getMfaSettings(userId);
  if (!settings || !settings.backupCodes) {
    return false;
  }

  const backupCodes: string[] = JSON.parse(decrypt(settings.backupCodes));
  const normalizedCode = code.toUpperCase().replace(/\s/g, "");
  const codeIndex = backupCodes.findIndex(c => c.replace("-", "") === normalizedCode.replace("-", ""));

  if (codeIndex === -1) {
    return false;
  }

  backupCodes.splice(codeIndex, 1);

  await db
    .update(schema.mfaSettings)
    .set({
      backupCodes: encrypt(JSON.stringify(backupCodes)),
      backupCodesUsed: (settings.backupCodesUsed || 0) + 1,
      lastUsedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(schema.mfaSettings.userId, userId));

  return true;
}

export async function disableMfa(userId: string): Promise<boolean> {
  const result = await db
    .update(schema.mfaSettings)
    .set({
      isEnabled: false,
      secret: null,
      backupCodes: null,
      updatedAt: new Date(),
    })
    .where(eq(schema.mfaSettings.userId, userId));

  return true;
}

export async function regenerateBackupCodes(userId: string): Promise<string[] | null> {
  const settings = await getMfaSettings(userId);
  if (!settings || !settings.isEnabled) {
    return null;
  }

  const newCodes = generateBackupCodes(10);

  await db
    .update(schema.mfaSettings)
    .set({
      backupCodes: encrypt(JSON.stringify(newCodes)),
      backupCodesUsed: 0,
      updatedAt: new Date(),
    })
    .where(eq(schema.mfaSettings.userId, userId));

  return newCodes;
}

export async function createMfaChallenge(userId: string, sessionId: string): Promise<schema.MfaChallenge> {
  await db
    .delete(schema.mfaChallenges)
    .where(and(
      eq(schema.mfaChallenges.userId, userId),
      eq(schema.mfaChallenges.isVerified, false)
    ));

  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  const [challenge] = await db.insert(schema.mfaChallenges).values({
    userId,
    sessionId,
    challengeType: "totp",
    expiresAt,
  }).returning();

  return challenge;
}

export async function verifyMfaChallenge(
  challengeId: string,
  token: string
): Promise<{ success: boolean; error?: string }> {
  const [challenge] = await db
    .select()
    .from(schema.mfaChallenges)
    .where(eq(schema.mfaChallenges.id, challengeId));

  if (!challenge) {
    return { success: false, error: "Challenge not found" };
  }

  if (challenge.isVerified) {
    return { success: false, error: "Challenge already verified" };
  }

  if (new Date() > challenge.expiresAt) {
    return { success: false, error: "Challenge expired" };
  }

  if (challenge.attempts >= (challenge.maxAttempts || 3)) {
    return { success: false, error: "Maximum attempts exceeded" };
  }

  const isValidToken = await verifyMfaToken(challenge.userId, token);
  const isValidBackup = !isValidToken && await verifyBackupCode(challenge.userId, token);

  if (isValidToken || isValidBackup) {
    await db
      .update(schema.mfaChallenges)
      .set({ isVerified: true })
      .where(eq(schema.mfaChallenges.id, challengeId));

    return { success: true };
  }

  await db
    .update(schema.mfaChallenges)
    .set({ attempts: (challenge.attempts || 0) + 1 })
    .where(eq(schema.mfaChallenges.id, challengeId));

  return { success: false, error: "Invalid token" };
}

export async function isMfaRequired(userId: string, userRoleHierarchy: number, tenantId: string): Promise<boolean> {
  const [policy] = await db
    .select()
    .from(schema.securityPolicies)
    .where(eq(schema.securityPolicies.tenantId, tenantId));

  if (!policy) {
    return false;
  }

  if (policy.requireMfaForPrivilegedRoles && userRoleHierarchy >= 60) {
    const settings = await getMfaSettings(userId);
    return settings?.isEnabled || false;
  }

  return false;
}
