/**
 * Averox Legal - Court Case Management System
 * Digital Certificate Management Routes (Super Admin)
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 */

import type { Express, Request, Response } from "express";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import * as schema from "@shared/schema";
import { logAuditEvent, extractAuditContext } from "../services/auditService";
import { dbStorage as storage } from "../dbStorage";

export function registerCertificateRoutes(app: Express) {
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

  // GET /api/certificates - List all certificates for tenant
  app.get("/api/certificates", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!(await requireSuperAdmin(req, res))) return;

      const certificates = await db
        .select()
        .from(schema.signingCertificates)
        .where(eq(schema.signingCertificates.tenantId, tenantId))
        .orderBy(desc(schema.signingCertificates.createdAt));

      const enriched = await Promise.all(
        certificates.map(async (cert) => {
          const [uploader] = await db
            .select({ id: schema.users.id, fullName: schema.users.fullName })
            .from(schema.users)
            .where(eq(schema.users.id, cert.uploadedBy));
          return { ...cert, uploader };
        })
      );

      res.json(enriched);
    } catch (error) {
      console.error("Error fetching certificates:", error);
      res.status(500).json({ error: "Failed to fetch certificates" });
    }
  });

  // GET /api/certificates/:id - Get single certificate
  app.get("/api/certificates/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!(await requireSuperAdmin(req, res))) return;
      const { id } = req.params;

      const [cert] = await db
        .select()
        .from(schema.signingCertificates)
        .where(and(
          eq(schema.signingCertificates.id, id),
          eq(schema.signingCertificates.tenantId, tenantId)
        ));

      if (!cert) {
        return res.status(404).json({ error: "Certificate not found" });
      }

      res.json(cert);
    } catch (error) {
      console.error("Error fetching certificate:", error);
      res.status(500).json({ error: "Failed to fetch certificate" });
    }
  });

  // POST /api/certificates - Upload new certificate
  app.post("/api/certificates", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      if (!(await requireSuperAdmin(req, res))) return;

      const {
        name,
        description,
        certificateType,
        filePath,
        fileName,
        issuer,
        subject,
        serialNumber,
        validFrom,
        validUntil,
        thumbprint,
        isDefault,
      } = req.body;

      if (!name || !filePath || !fileName) {
        return res.status(400).json({ error: "Name, file path, and file name are required" });
      }

      if (isDefault) {
        await db
          .update(schema.signingCertificates)
          .set({ isDefault: false })
          .where(and(
            eq(schema.signingCertificates.tenantId, tenantId),
            eq(schema.signingCertificates.isDefault, true)
          ));
      }

      const [cert] = await db
        .insert(schema.signingCertificates)
        .values({
          tenantId,
          name,
          description,
          certificateType: certificateType || "organization",
          filePath,
          fileName,
          issuer,
          subject,
          serialNumber,
          validFrom: validFrom ? new Date(validFrom) : null,
          validUntil: validUntil ? new Date(validUntil) : null,
          thumbprint,
          isDefault: isDefault || false,
          uploadedBy: userId,
        })
        .returning();

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_create",
        action: "create",
        resource: "certificates",
        resourceId: cert.id,
        metadata: { name, certificateType },
        severity: "info",
      });

      res.status(201).json(cert);
    } catch (error) {
      console.error("Error uploading certificate:", error);
      res.status(500).json({ error: "Failed to upload certificate" });
    }
  });

  // PUT /api/certificates/:id - Update certificate
  app.put("/api/certificates/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!(await requireSuperAdmin(req, res))) return;
      const { id } = req.params;
      const { name, description, isActive, isDefault } = req.body;

      const [existing] = await db
        .select()
        .from(schema.signingCertificates)
        .where(and(
          eq(schema.signingCertificates.id, id),
          eq(schema.signingCertificates.tenantId, tenantId)
        ));

      if (!existing) {
        return res.status(404).json({ error: "Certificate not found" });
      }

      if (isDefault && !existing.isDefault) {
        await db
          .update(schema.signingCertificates)
          .set({ isDefault: false })
          .where(and(
            eq(schema.signingCertificates.tenantId, tenantId),
            eq(schema.signingCertificates.isDefault, true)
          ));
      }

      const [updated] = await db
        .update(schema.signingCertificates)
        .set({
          name: name || existing.name,
          description: description !== undefined ? description : existing.description,
          isActive: isActive !== undefined ? isActive : existing.isActive,
          isDefault: isDefault !== undefined ? isDefault : existing.isDefault,
          updatedAt: new Date(),
        })
        .where(eq(schema.signingCertificates.id, id))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error updating certificate:", error);
      res.status(500).json({ error: "Failed to update certificate" });
    }
  });

  // DELETE /api/certificates/:id - Delete certificate
  app.delete("/api/certificates/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      if (!(await requireSuperAdmin(req, res))) return;
      const { id } = req.params;

      const [existing] = await db
        .select()
        .from(schema.signingCertificates)
        .where(and(
          eq(schema.signingCertificates.id, id),
          eq(schema.signingCertificates.tenantId, tenantId)
        ));

      if (!existing) {
        return res.status(404).json({ error: "Certificate not found" });
      }

      const [usedSignature] = await db
        .select()
        .from(schema.draftSignatures)
        .where(eq(schema.draftSignatures.certificateId, id))
        .limit(1);

      if (usedSignature) {
        return res.status(400).json({ error: "Certificate is in use and cannot be deleted" });
      }

      await db.delete(schema.signingCertificates).where(eq(schema.signingCertificates.id, id));

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_delete",
        action: "delete",
        resource: "certificates",
        resourceId: id,
        metadata: { name: existing.name },
        severity: "warning",
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting certificate:", error);
      res.status(500).json({ error: "Failed to delete certificate" });
    }
  });

  // POST /api/certificates/:id/set-default - Set as default certificate
  app.post("/api/certificates/:id/set-default", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      if (!(await requireSuperAdmin(req, res))) return;
      const { id } = req.params;

      await db
        .update(schema.signingCertificates)
        .set({ isDefault: false })
        .where(eq(schema.signingCertificates.tenantId, tenantId));

      const [updated] = await db
        .update(schema.signingCertificates)
        .set({ isDefault: true, updatedAt: new Date() })
        .where(and(
          eq(schema.signingCertificates.id, id),
          eq(schema.signingCertificates.tenantId, tenantId)
        ))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: "Certificate not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error setting default certificate:", error);
      res.status(500).json({ error: "Failed to set default certificate" });
    }
  });
}
