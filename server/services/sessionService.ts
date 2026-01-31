/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Session Management Service
 * 
 * This service handles user session lifecycle:
 * - Session creation with device tracking
 * - Concurrent session limits per user
 * - Session expiration and cleanup
 * - Session activity monitoring
 * 
 * @module services/sessionService
 * @author Averox Ltd Development Team
 */

import { db } from "../db";
import * as schema from "@shared/schema";
import { eq, and, desc, lt, sql } from "drizzle-orm";
import crypto from "crypto";

export async function createUserSession(params: {
  userId: string;
  tenantId?: string | null;
  ipAddress?: string;
  userAgent?: string;
  deviceType?: string;
  location?: string;
  sessionTimeoutMinutes?: number;
  mfaVerified?: boolean;
}): Promise<schema.UserSession> {
  const {
    userId,
    tenantId,
    ipAddress,
    userAgent,
    deviceType,
    location,
    sessionTimeoutMinutes = 30,
    mfaVerified = false,
  } = params;

  const sessionToken = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + sessionTimeoutMinutes * 60 * 1000);

  const [session] = await db.insert(schema.userSessions).values({
    userId,
    tenantId,
    sessionToken,
    ipAddress,
    userAgent,
    deviceType,
    location,
    expiresAt,
    mfaVerified,
  }).returning();

  return session;
}

export async function getActiveSession(sessionToken: string): Promise<schema.UserSession | null> {
  const [session] = await db
    .select()
    .from(schema.userSessions)
    .where(and(
      eq(schema.userSessions.sessionToken, sessionToken),
      eq(schema.userSessions.isActive, true)
    ));

  if (!session) return null;

  if (new Date() > session.expiresAt) {
    await invalidateSession(session.id);
    return null;
  }

  return session;
}

export async function getUserActiveSessions(userId: string): Promise<schema.UserSession[]> {
  return db
    .select()
    .from(schema.userSessions)
    .where(and(
      eq(schema.userSessions.userId, userId),
      eq(schema.userSessions.isActive, true)
    ))
    .orderBy(desc(schema.userSessions.lastActivityAt));
}

export async function updateSessionActivity(sessionId: string): Promise<void> {
  await db
    .update(schema.userSessions)
    .set({ lastActivityAt: new Date() })
    .where(eq(schema.userSessions.id, sessionId));
}

export async function invalidateSession(sessionId: string): Promise<void> {
  await db
    .update(schema.userSessions)
    .set({ isActive: false })
    .where(eq(schema.userSessions.id, sessionId));
}

export async function invalidateAllUserSessions(userId: string): Promise<number> {
  const result = await db
    .update(schema.userSessions)
    .set({ isActive: false })
    .where(and(
      eq(schema.userSessions.userId, userId),
      eq(schema.userSessions.isActive, true)
    ));

  return 1;
}

export async function enforceMaxConcurrentSessions(
  userId: string,
  maxSessions: number
): Promise<void> {
  const activeSessions = await getUserActiveSessions(userId);

  if (activeSessions.length >= maxSessions) {
    const sessionsToInvalidate = activeSessions
      .slice(maxSessions - 1)
      .map(s => s.id);

    for (const sessionId of sessionsToInvalidate) {
      await invalidateSession(sessionId);
    }
  }
}

export async function markSessionMfaVerified(sessionId: string): Promise<void> {
  await db
    .update(schema.userSessions)
    .set({ mfaVerified: true })
    .where(eq(schema.userSessions.id, sessionId));
}

export async function cleanupExpiredSessions(): Promise<number> {
  const result = await db
    .update(schema.userSessions)
    .set({ isActive: false })
    .where(and(
      eq(schema.userSessions.isActive, true),
      lt(schema.userSessions.expiresAt, new Date())
    ));

  return 1;
}

export async function getSessionStats(tenantId?: string): Promise<{
  activeSessions: number;
  uniqueUsers: number;
  expiredToday: number;
}> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const conditions = tenantId 
    ? [eq(schema.userSessions.tenantId, tenantId)]
    : [];

  const [activeResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.userSessions)
    .where(and(
      eq(schema.userSessions.isActive, true),
      ...conditions
    ));

  const [uniqueResult] = await db
    .select({ count: sql<number>`count(distinct ${schema.userSessions.userId})` })
    .from(schema.userSessions)
    .where(and(
      eq(schema.userSessions.isActive, true),
      ...conditions
    ));

  const [expiredResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.userSessions)
    .where(and(
      eq(schema.userSessions.isActive, false),
      sql`${schema.userSessions.expiresAt} >= ${today}`,
      ...conditions
    ));

  return {
    activeSessions: Number(activeResult?.count || 0),
    uniqueUsers: Number(uniqueResult?.count || 0),
    expiredToday: Number(expiredResult?.count || 0),
  };
}

export function parseUserAgent(userAgent: string): {
  browser: string;
  os: string;
  deviceType: string;
} {
  let browser = "Unknown";
  let os = "Unknown";
  let deviceType = "desktop";

  if (userAgent.includes("Firefox")) browser = "Firefox";
  else if (userAgent.includes("Chrome")) browser = "Chrome";
  else if (userAgent.includes("Safari")) browser = "Safari";
  else if (userAgent.includes("Edge")) browser = "Edge";
  else if (userAgent.includes("Opera")) browser = "Opera";

  if (userAgent.includes("Windows")) os = "Windows";
  else if (userAgent.includes("Mac OS")) os = "macOS";
  else if (userAgent.includes("Linux")) os = "Linux";
  else if (userAgent.includes("Android")) os = "Android";
  else if (userAgent.includes("iOS") || userAgent.includes("iPhone")) os = "iOS";

  if (userAgent.includes("Mobile") || userAgent.includes("Android")) {
    deviceType = "mobile";
  } else if (userAgent.includes("Tablet") || userAgent.includes("iPad")) {
    deviceType = "tablet";
  }

  return { browser, os, deviceType };
}
