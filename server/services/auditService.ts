/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Audit Logging Service
 * 
 * This service provides comprehensive audit logging for security and compliance.
 * It tracks all user actions, security events, and data access for:
 * - Regulatory compliance (SBP, PBA requirements)
 * - Security monitoring and SIEM integration
 * - User activity tracking
 * - Data access auditing
 * 
 * @module services/auditService
 * @author Averox Ltd Development Team
 */

import { db } from "../db";
import * as schema from "@shared/schema";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import type { Request } from "express";
import crypto from "crypto";

/**
 * Context information extracted from HTTP requests for audit logging
 */
export interface AuditContext {
  tenantId?: string | null;
  userId?: string | null;
  username?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  requestId?: string;
}

export function extractAuditContext(req: Request): AuditContext {
  const requestId = crypto.randomUUID();
  
  return {
    tenantId: req.session?.tenantId || null,
    userId: req.session?.userId || null,
    username: undefined,
    userRole: undefined,
    ipAddress: req.ip || req.headers['x-forwarded-for']?.toString() || req.socket.remoteAddress,
    userAgent: req.headers['user-agent'],
    sessionId: req.sessionID,
    requestId,
  };
}

export async function logAuditEvent(params: {
  ctx: AuditContext;
  eventType: schema.SecurityEventType;
  severity?: schema.AuditSeverity;
  resource?: string;
  resourceId?: string;
  action: string;
  description?: string;
  previousValue?: object | null;
  newValue?: object | null;
  success?: boolean;
  errorMessage?: string;
  metadata?: object;
}): Promise<schema.AuditLog> {
  const {
    ctx,
    eventType,
    severity = "info",
    resource,
    resourceId,
    action,
    description,
    previousValue,
    newValue,
    success = true,
    errorMessage,
    metadata,
  } = params;

  const [log] = await db.insert(schema.auditLogs).values({
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    username: ctx.username,
    userRole: ctx.userRole,
    eventType,
    severity,
    resource,
    resourceId,
    action,
    description,
    previousValue: previousValue ? JSON.stringify(previousValue) : null,
    newValue: newValue ? JSON.stringify(newValue) : null,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    sessionId: ctx.sessionId,
    requestId: ctx.requestId,
    success,
    errorMessage,
    metadata: metadata ? JSON.stringify(metadata) : null,
  }).returning();

  return log;
}

export async function logSecurityEvent(params: {
  ctx: AuditContext;
  eventType: schema.SecurityEventType;
  severity?: schema.AuditSeverity;
  source: string;
  message: string;
  details?: object;
  correlationId?: string;
}): Promise<schema.SecurityEvent> {
  const {
    ctx,
    eventType,
    severity = "info",
    source,
    message,
    details,
    correlationId,
  } = params;

  const [event] = await db.insert(schema.securityEvents).values({
    tenantId: ctx.tenantId,
    eventType,
    severity,
    source,
    userId: ctx.userId,
    username: ctx.username,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
    message,
    details: details ? JSON.stringify(details) : null,
    correlationId,
  }).returning();

  return event;
}

export async function logDataAccess(params: {
  ctx: AuditContext;
  entityType: string;
  entityId: string;
  accessType: "view" | "download" | "export" | "print";
  fieldsAccessed?: string[];
  purpose?: string;
}): Promise<schema.DataAccessLog> {
  const { ctx, entityType, entityId, accessType, fieldsAccessed, purpose } = params;

  if (!ctx.userId) {
    throw new Error("User ID is required for data access logging");
  }

  const [log] = await db.insert(schema.dataAccessLogs).values({
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    entityType,
    entityId,
    accessType,
    fieldsAccessed: fieldsAccessed ? JSON.stringify(fieldsAccessed) : null,
    purpose,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  }).returning();

  return log;
}

export async function getAuditLogs(params: {
  tenantId: string;
  userId?: string;
  eventType?: string;
  resource?: string;
  resourceId?: string;
  severity?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<{ logs: schema.AuditLog[]; total: number }> {
  const {
    tenantId,
    userId,
    eventType,
    resource,
    resourceId,
    severity,
    startDate,
    endDate,
    limit = 100,
    offset = 0,
  } = params;

  const conditions = [eq(schema.auditLogs.tenantId, tenantId)];

  if (userId) conditions.push(eq(schema.auditLogs.userId, userId));
  if (eventType) conditions.push(eq(schema.auditLogs.eventType, eventType));
  if (resource) conditions.push(eq(schema.auditLogs.resource, resource));
  if (resourceId) conditions.push(eq(schema.auditLogs.resourceId, resourceId));
  if (severity) conditions.push(eq(schema.auditLogs.severity, severity));
  if (startDate) conditions.push(gte(schema.auditLogs.createdAt, startDate));
  if (endDate) conditions.push(lte(schema.auditLogs.createdAt, endDate));

  const logs = await db
    .select()
    .from(schema.auditLogs)
    .where(and(...conditions))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.auditLogs)
    .where(and(...conditions));

  return { logs, total: Number(count) };
}

export async function getSecurityEvents(params: {
  tenantId?: string;
  eventType?: string;
  severity?: string;
  acknowledged?: boolean;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<{ events: schema.SecurityEvent[]; total: number }> {
  const {
    tenantId,
    eventType,
    severity,
    acknowledged,
    startDate,
    endDate,
    limit = 100,
    offset = 0,
  } = params;

  const conditions: ReturnType<typeof eq>[] = [];

  if (tenantId) conditions.push(eq(schema.securityEvents.tenantId, tenantId));
  if (eventType) conditions.push(eq(schema.securityEvents.eventType, eventType));
  if (severity) conditions.push(eq(schema.securityEvents.severity, severity));
  if (acknowledged !== undefined) conditions.push(eq(schema.securityEvents.acknowledged, acknowledged));
  if (startDate) conditions.push(gte(schema.securityEvents.createdAt, startDate));
  if (endDate) conditions.push(lte(schema.securityEvents.createdAt, endDate));

  const events = await db
    .select()
    .from(schema.securityEvents)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.securityEvents.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.securityEvents)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  return { events, total: Number(count) };
}

export async function acknowledgeSecurityEvent(
  eventId: string,
  acknowledgedBy: string
): Promise<schema.SecurityEvent | null> {
  const [event] = await db
    .update(schema.securityEvents)
    .set({
      acknowledged: true,
      acknowledgedBy,
      acknowledgedAt: new Date(),
    })
    .where(eq(schema.securityEvents.id, eventId))
    .returning();

  return event || null;
}

export async function deleteSecurityEvent(
  eventId: string,
  tenantId: string
): Promise<boolean> {
  const result = await db
    .delete(schema.securityEvents)
    .where(and(
      eq(schema.securityEvents.id, eventId),
      eq(schema.securityEvents.tenantId, tenantId)
    ))
    .returning();
  return result.length > 0;
}

export async function clearSecurityEvents(
  tenantId: string,
  acknowledgedOnly: boolean = false
): Promise<number> {
  const conditions = [eq(schema.securityEvents.tenantId, tenantId)];
  if (acknowledgedOnly) {
    conditions.push(eq(schema.securityEvents.acknowledged, true));
  }

  const result = await db
    .delete(schema.securityEvents)
    .where(and(...conditions))
    .returning();
  return result.length;
}

export async function acknowledgeAllSecurityEvents(
  tenantId: string,
  acknowledgedBy: string
): Promise<number> {
  const result = await db
    .update(schema.securityEvents)
    .set({
      acknowledged: true,
      acknowledgedBy,
      acknowledgedAt: new Date(),
    })
    .where(and(
      eq(schema.securityEvents.tenantId, tenantId),
      eq(schema.securityEvents.acknowledged, false)
    ))
    .returning();
  return result.length;
}

export async function getDataAccessLogs(params: {
  tenantId: string;
  userId?: string;
  entityType?: string;
  entityId?: string;
  accessType?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<{ logs: schema.DataAccessLog[]; total: number }> {
  const {
    tenantId,
    userId,
    entityType,
    entityId,
    accessType,
    startDate,
    endDate,
    limit = 100,
    offset = 0,
  } = params;

  const conditions = [eq(schema.dataAccessLogs.tenantId, tenantId)];

  if (userId) conditions.push(eq(schema.dataAccessLogs.userId, userId));
  if (entityType) conditions.push(eq(schema.dataAccessLogs.entityType, entityType));
  if (entityId) conditions.push(eq(schema.dataAccessLogs.entityId, entityId));
  if (accessType) conditions.push(eq(schema.dataAccessLogs.accessType, accessType));
  if (startDate) conditions.push(gte(schema.dataAccessLogs.createdAt, startDate));
  if (endDate) conditions.push(lte(schema.dataAccessLogs.createdAt, endDate));

  const logs = await db
    .select()
    .from(schema.dataAccessLogs)
    .where(and(...conditions))
    .orderBy(desc(schema.dataAccessLogs.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(schema.dataAccessLogs)
    .where(and(...conditions));

  return { logs, total: Number(count) };
}

export async function clearAuditLogs(
  tenantId: string,
  olderThanDays: number = 90
): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  const result = await db
    .delete(schema.auditLogs)
    .where(and(
      eq(schema.auditLogs.tenantId, tenantId),
      lte(schema.auditLogs.createdAt, cutoffDate)
    ))
    .returning();
  return result.length;
}

export async function exportAuditLogsForSIEM(params: {
  tenantId?: string;
  startDate: Date;
  endDate: Date;
}): Promise<object[]> {
  const { tenantId, startDate, endDate } = params;

  const conditions = [
    gte(schema.auditLogs.createdAt, startDate),
    lte(schema.auditLogs.createdAt, endDate),
  ];

  if (tenantId) {
    conditions.push(eq(schema.auditLogs.tenantId, tenantId));
  }

  const logs = await db
    .select()
    .from(schema.auditLogs)
    .where(and(...conditions))
    .orderBy(schema.auditLogs.createdAt);

  return logs.map(log => ({
    timestamp: log.createdAt.toISOString(),
    eventId: log.id,
    tenantId: log.tenantId,
    userId: log.userId,
    username: log.username,
    userRole: log.userRole,
    eventType: log.eventType,
    severity: log.severity,
    resource: log.resource,
    resourceId: log.resourceId,
    action: log.action,
    description: log.description,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    sessionId: log.sessionId,
    requestId: log.requestId,
    success: log.success,
    errorMessage: log.errorMessage,
    metadata: log.metadata ? JSON.parse(log.metadata) : null,
  }));
}

// ============================================================================
// SIEM WEBHOOK MANAGEMENT
// ============================================================================

export async function getSiemWebhooks(tenantId: string): Promise<schema.SiemWebhook[]> {
  return db
    .select()
    .from(schema.siemWebhooks)
    .where(eq(schema.siemWebhooks.tenantId, tenantId))
    .orderBy(desc(schema.siemWebhooks.createdAt));
}

export async function createSiemWebhook(data: Partial<schema.InsertSiemWebhook>): Promise<schema.SiemWebhook> {
  const [webhook] = await db
    .insert(schema.siemWebhooks)
    .values(data as schema.InsertSiemWebhook)
    .returning();
  return webhook;
}

export async function updateSiemWebhook(
  id: string,
  tenantId: string,
  updates: Partial<schema.InsertSiemWebhook>
): Promise<schema.SiemWebhook | null> {
  const [webhook] = await db
    .update(schema.siemWebhooks)
    .set({ ...updates, updatedAt: new Date() })
    .where(and(eq(schema.siemWebhooks.id, id), eq(schema.siemWebhooks.tenantId, tenantId)))
    .returning();
  return webhook || null;
}

export async function deleteSiemWebhook(id: string, tenantId: string): Promise<boolean> {
  const result = await db
    .delete(schema.siemWebhooks)
    .where(and(eq(schema.siemWebhooks.id, id), eq(schema.siemWebhooks.tenantId, tenantId)))
    .returning();
  return result.length > 0;
}

export async function testSiemWebhook(id: string, tenantId: string): Promise<{ success: boolean; message: string; responseTime?: number }> {
  const [webhook] = await db
    .select()
    .from(schema.siemWebhooks)
    .where(and(eq(schema.siemWebhooks.id, id), eq(schema.siemWebhooks.tenantId, tenantId)));

  if (!webhook) {
    return { success: false, message: "Webhook not found" };
  }

  try {
    const testPayload = {
      test: true,
      timestamp: new Date().toISOString(),
      source: "Averox Legal",
      message: "SIEM webhook connectivity test",
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (webhook.authType === "bearer" && webhook.authValue) {
      headers["Authorization"] = `Bearer ${webhook.authValue}`;
    } else if (webhook.authType === "basic" && webhook.authValue) {
      headers["Authorization"] = `Basic ${webhook.authValue}`;
    } else if (webhook.authType === "api_key" && webhook.authHeader && webhook.authValue) {
      headers[webhook.authHeader] = webhook.authValue;
    }

    const startTime = Date.now();
    const response = await fetch(webhook.url, {
      method: "POST",
      headers,
      body: JSON.stringify(testPayload),
      signal: AbortSignal.timeout((webhook.timeoutSeconds || 30) * 1000),
    });
    const responseTime = Date.now() - startTime;

    await db
      .update(schema.siemWebhooks)
      .set({
        lastDeliveryAt: new Date(),
        lastDeliveryStatus: response.ok ? "success" : "failed",
        lastError: response.ok ? null : `HTTP ${response.status}`,
        updatedAt: new Date(),
      })
      .where(eq(schema.siemWebhooks.id, id));

    return {
      success: response.ok,
      message: response.ok ? `Test successful (HTTP ${response.status})` : `Test failed (HTTP ${response.status})`,
      responseTime,
    };
  } catch (error: any) {
    await db
      .update(schema.siemWebhooks)
      .set({
        lastDeliveryAt: new Date(),
        lastDeliveryStatus: "failed",
        lastError: error.message,
        failureCount: sql`${schema.siemWebhooks.failureCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(schema.siemWebhooks.id, id));

    return { success: false, message: error.message };
  }
}

export async function getSiemDeliveryLogs(webhookId: string, limit: number = 50): Promise<schema.SiemDeliveryLog[]> {
  return db
    .select()
    .from(schema.siemDeliveryLogs)
    .where(eq(schema.siemDeliveryLogs.webhookId, webhookId))
    .orderBy(desc(schema.siemDeliveryLogs.createdAt))
    .limit(limit);
}

// ============================================================================
// SIEM LOG FORMATS (CEF, Syslog)
// ============================================================================

export function formatLogAsCEF(log: any): string {
  const severity = mapSeverityToCEF(log.severity);
  const extension = [
    `rt=${new Date(log.timestamp).getTime()}`,
    `src=${log.ipAddress || "unknown"}`,
    `suser=${log.username || log.userId || "unknown"}`,
    `act=${log.action}`,
    `msg=${(log.description || "").replace(/\|/g, "\\|")}`,
    `cs1=${log.resource || ""}`,
    `cs1Label=Resource`,
    `cs2=${log.resourceId || ""}`,
    `cs2Label=ResourceId`,
    `outcome=${log.success ? "success" : "failure"}`,
  ].join(" ");

  return `CEF:0|Averox|Legal|1.0|${log.eventType}|${log.action}|${severity}|${extension}`;
}

function mapSeverityToCEF(severity: string): number {
  const mapping: Record<string, number> = {
    info: 1,
    low: 3,
    medium: 5,
    high: 7,
    critical: 10,
  };
  return mapping[severity] || 5;
}

export function formatLogAsSyslog(log: any): string {
  const priority = mapSeverityToSyslog(log.severity);
  const timestamp = new Date(log.timestamp).toISOString();
  const hostname = "averox-legal";
  const appName = "court-case-mgmt";
  const msgId = log.eventId || crypto.randomUUID();
  
  const structuredData = [
    `[averox@49152`,
    `eventType="${log.eventType}"`,
    `action="${log.action}"`,
    `resource="${log.resource || ""}"`,
    `resourceId="${log.resourceId || ""}"`,
    `userId="${log.userId || ""}"`,
    `username="${log.username || ""}"`,
    `success="${log.success}"`,
    `ipAddress="${log.ipAddress || ""}"`,
    `]`,
  ].join(" ");

  return `<${priority}>1 ${timestamp} ${hostname} ${appName} - ${msgId} ${structuredData} ${log.description || ""}`;
}

function mapSeverityToSyslog(severity: string): number {
  const facilityLocal0 = 16;
  const severityMapping: Record<string, number> = {
    critical: 2,
    high: 3,
    medium: 4,
    low: 5,
    info: 6,
  };
  const syslogSeverity = severityMapping[severity] || 6;
  return facilityLocal0 * 8 + syslogSeverity;
}
