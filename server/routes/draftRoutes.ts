/**
 * Averox Legal - Court Case Management System
 * Case Drafting Routes - Document Collaboration & eSigning
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 */

import type { Express, Request, Response } from "express";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import * as schema from "@shared/schema";
import { logAuditEvent, extractAuditContext } from "../services/auditService";
import { dbStorage as storage } from "../dbStorage";
import { sendEmail, getTenantEmailConfig, getSignatoryNotificationEmail, getExternalSignatoryEmail } from "../email";
import crypto from "crypto";

export function registerDraftRoutes(app: Express) {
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

  // GET /api/drafts - List all drafts for tenant
  app.get("/api/drafts", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;

      const { caseId, status, documentType } = req.query;

      const drafts = await db
        .select()
        .from(schema.caseDrafts)
        .where(eq(schema.caseDrafts.tenantId, tenantId))
        .orderBy(desc(schema.caseDrafts.updatedAt));

      let filtered = drafts;
      if (caseId) filtered = filtered.filter(d => d.caseId === caseId);
      if (status) filtered = filtered.filter(d => d.status === status);
      if (documentType) filtered = filtered.filter(d => d.documentType === documentType);

      const enrichedDrafts = await Promise.all(
        filtered.map(async (draft) => {
          const [caseInfo] = draft.caseId
            ? await db.select().from(schema.cases).where(eq(schema.cases.id, draft.caseId))
            : [null];
          const [creator] = await db
            .select({ id: schema.users.id, fullName: schema.users.fullName, email: schema.users.email })
            .from(schema.users)
            .where(eq(schema.users.id, draft.createdBy));
          const [currentVersion] = draft.currentVersionId
            ? await db.select().from(schema.draftVersions).where(eq(schema.draftVersions.id, draft.currentVersionId))
            : [null];

          return { ...draft, case: caseInfo, creator, currentVersion };
        })
      );

      res.json(enrichedDrafts);
    } catch (error) {
      console.error("Error fetching drafts:", error);
      res.status(500).json({ error: "Failed to fetch drafts" });
    }
  });

  // GET /api/drafts/:id - Get single draft with full details
  app.get("/api/drafts/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { id } = req.params;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      const versions = await db
        .select()
        .from(schema.draftVersions)
        .where(eq(schema.draftVersions.draftId, id))
        .orderBy(desc(schema.draftVersions.versionNumber));

      const comments = await db
        .select()
        .from(schema.draftComments)
        .where(eq(schema.draftComments.draftId, id))
        .orderBy(desc(schema.draftComments.createdAt));

      const collaborators = await db
        .select()
        .from(schema.draftCollaborators)
        .where(eq(schema.draftCollaborators.draftId, id));

      const signatures = await db
        .select()
        .from(schema.draftSignatures)
        .where(eq(schema.draftSignatures.draftId, id))
        .orderBy(desc(schema.draftSignatures.signedAt));

      const [caseInfo] = draft.caseId
        ? await db.select().from(schema.cases).where(eq(schema.cases.id, draft.caseId))
        : [null];

      const [creator] = await db
        .select({ id: schema.users.id, fullName: schema.users.fullName, email: schema.users.email })
        .from(schema.users)
        .where(eq(schema.users.id, draft.createdBy));

      const enrichedComments = await Promise.all(
        comments.map(async (comment) => {
          const [author] = await db
            .select({ id: schema.users.id, fullName: schema.users.fullName })
            .from(schema.users)
            .where(eq(schema.users.id, comment.authorId));
          return { ...comment, author };
        })
      );

      const enrichedCollaborators = await Promise.all(
        collaborators.map(async (collab) => {
          const [user] = await db
            .select({ id: schema.users.id, fullName: schema.users.fullName, email: schema.users.email })
            .from(schema.users)
            .where(eq(schema.users.id, collab.userId));
          return { ...collab, user };
        })
      );

      const enrichedSignatures = await Promise.all(
        signatures.map(async (sig) => {
          const [signer] = await db
            .select({ id: schema.users.id, fullName: schema.users.fullName })
            .from(schema.users)
            .where(eq(schema.users.id, sig.signerId));
          return { ...sig, signer };
        })
      );

      res.json({
        ...draft,
        case: caseInfo,
        creator,
        versions,
        comments: enrichedComments,
        collaborators: enrichedCollaborators,
        signatures: enrichedSignatures,
      });
    } catch (error) {
      console.error("Error fetching draft:", error);
      res.status(500).json({ error: "Failed to fetch draft" });
    }
  });

  // POST /api/drafts - Create new draft
  app.post("/api/drafts", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;

      const { title, description, caseId, documentType, content, requiresSignature, requiredSignatures } = req.body;

      if (!title) {
        return res.status(400).json({ error: "Title is required" });
      }

      const [draft] = await db
        .insert(schema.caseDrafts)
        .values({
          tenantId,
          title,
          description,
          caseId: caseId || null,
          documentType: documentType || "other",
          status: "draft",
          requiresSignature: requiresSignature || false,
          requiredSignatures: requiredSignatures || 1,
          createdBy: userId,
        })
        .returning();

      // Always create an initial version (Version 1)
      const initialContent = content || "";
      const plainText = initialContent.replace(/<[^>]*>/g, "").trim();
      const wordCount = plainText.split(/\s+/).filter(Boolean).length;

      const [version] = await db
        .insert(schema.draftVersions)
        .values({
          draftId: draft.id,
          versionNumber: 1,
          content: initialContent,
          plainText,
          wordCount,
          createdBy: userId,
        })
        .returning();

      await db
        .update(schema.caseDrafts)
        .set({ currentVersionId: version.id })
        .where(eq(schema.caseDrafts.id, draft.id));

      draft.currentVersionId = version.id;

      await db.insert(schema.draftCollaborators).values({
        draftId: draft.id,
        userId,
        role: "editor",
        canComment: true,
        canEdit: true,
        canApprove: true,
        canSign: true,
        invitedBy: userId,
      });

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_create",
        action: "create",
        resource: "drafts",
        resourceId: draft.id,
        metadata: { title, documentType },
        severity: "info",
      });

      res.status(201).json(draft);
    } catch (error) {
      console.error("Error creating draft:", error);
      res.status(500).json({ error: "Failed to create draft" });
    }
  });

  // PUT /api/drafts/:id - Update draft metadata
  app.put("/api/drafts/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { id } = req.params;
      const { title, description, documentType, requiresSignature, requiredSignatures } = req.body;

      const [existing] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!existing) {
        return res.status(404).json({ error: "Draft not found" });
      }

      if (["approved", "signed", "finalized"].includes(existing.status)) {
        return res.status(400).json({ error: "Cannot edit finalized drafts" });
      }

      const [updated] = await db
        .update(schema.caseDrafts)
        .set({
          title: title || existing.title,
          description: description !== undefined ? description : existing.description,
          documentType: documentType || existing.documentType,
          requiresSignature: requiresSignature !== undefined ? requiresSignature : existing.requiresSignature,
          requiredSignatures: requiredSignatures !== undefined ? requiredSignatures : existing.requiredSignatures,
          updatedAt: new Date(),
        })
        .where(eq(schema.caseDrafts.id, id))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error updating draft:", error);
      res.status(500).json({ error: "Failed to update draft" });
    }
  });

  // DELETE /api/drafts/:id - Delete draft
  app.delete("/api/drafts/:id", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;

      const [existing] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!existing) {
        return res.status(404).json({ error: "Draft not found" });
      }

      await db.delete(schema.draftSignatures).where(eq(schema.draftSignatures.draftId, id));
      await db.delete(schema.draftComments).where(eq(schema.draftComments.draftId, id));
      await db.delete(schema.draftCollaborators).where(eq(schema.draftCollaborators.draftId, id));
      await db.delete(schema.draftVersions).where(eq(schema.draftVersions.draftId, id));
      await db.delete(schema.caseDrafts).where(eq(schema.caseDrafts.id, id));

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_delete",
        action: "delete",
        resource: "drafts",
        resourceId: id,
        metadata: { title: existing.title },
        severity: "warning",
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting draft:", error);
      res.status(500).json({ error: "Failed to delete draft" });
    }
  });

  // POST /api/drafts/:id/versions - Save new version
  app.post("/api/drafts/:id/versions", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { content, changeNotes } = req.body;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      if (["approved", "signed", "finalized"].includes(draft.status)) {
        return res.status(400).json({ error: "Cannot edit finalized drafts" });
      }

      const [latestVersion] = await db
        .select()
        .from(schema.draftVersions)
        .where(eq(schema.draftVersions.draftId, id))
        .orderBy(desc(schema.draftVersions.versionNumber))
        .limit(1);

      const newVersionNumber = (latestVersion?.versionNumber || 0) + 1;
      const plainText = content.replace(/<[^>]*>/g, "").trim();
      const wordCount = plainText.split(/\s+/).filter(Boolean).length;

      const [version] = await db
        .insert(schema.draftVersions)
        .values({
          draftId: id,
          versionNumber: newVersionNumber,
          content,
          plainText,
          wordCount,
          changeNotes,
          createdBy: userId,
        })
        .returning();

      await db
        .update(schema.caseDrafts)
        .set({ currentVersionId: version.id, updatedAt: new Date() })
        .where(eq(schema.caseDrafts.id, id));

      res.status(201).json(version);
    } catch (error) {
      console.error("Error creating version:", error);
      res.status(500).json({ error: "Failed to save version" });
    }
  });

  // GET /api/drafts/:id/versions/:versionId - Get specific version
  app.get("/api/drafts/:id/versions/:versionId", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { id, versionId } = req.params;

      const [version] = await db
        .select()
        .from(schema.draftVersions)
        .where(and(eq(schema.draftVersions.id, versionId), eq(schema.draftVersions.draftId, id)));

      if (!version) {
        return res.status(404).json({ error: "Version not found" });
      }

      res.json(version);
    } catch (error) {
      console.error("Error fetching version:", error);
      res.status(500).json({ error: "Failed to fetch version" });
    }
  });

  // POST /api/drafts/:id/comments - Add comment
  app.post("/api/drafts/:id/comments", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { content, versionId, parentId, selectionAnchor } = req.body;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      const [comment] = await db
        .insert(schema.draftComments)
        .values({
          draftId: id,
          versionId: versionId || draft.currentVersionId,
          parentId,
          content,
          selectionAnchor: selectionAnchor ? JSON.stringify(selectionAnchor) : null,
          authorId: userId,
        })
        .returning();

      const [author] = await db
        .select({ id: schema.users.id, fullName: schema.users.fullName })
        .from(schema.users)
        .where(eq(schema.users.id, userId));

      res.status(201).json({ ...comment, author });
    } catch (error) {
      console.error("Error adding comment:", error);
      res.status(500).json({ error: "Failed to add comment" });
    }
  });

  // PUT /api/drafts/:id/comments/:commentId/resolve - Resolve comment
  app.put("/api/drafts/:id/comments/:commentId/resolve", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { commentId } = req.params;

      const [updated] = await db
        .update(schema.draftComments)
        .set({
          status: "resolved",
          resolvedAt: new Date(),
          resolvedBy: userId,
          updatedAt: new Date(),
        })
        .where(eq(schema.draftComments.id, commentId))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error resolving comment:", error);
      res.status(500).json({ error: "Failed to resolve comment" });
    }
  });

  // DELETE /api/drafts/:id/comments/:commentId - Delete comment
  app.delete("/api/drafts/:id/comments/:commentId", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { commentId } = req.params;

      await db.delete(schema.draftComments).where(eq(schema.draftComments.id, commentId));

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting comment:", error);
      res.status(500).json({ error: "Failed to delete comment" });
    }
  });

  // POST /api/drafts/:id/collaborators - Add collaborators
  app.post("/api/drafts/:id/collaborators", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { userIds, role, canComment, canEdit, canApprove, canSign } = req.body;

      const collaborators = await Promise.all(
        (userIds || []).map(async (targetUserId: string) => {
          const [existing] = await db
            .select()
            .from(schema.draftCollaborators)
            .where(
              and(
                eq(schema.draftCollaborators.draftId, id),
                eq(schema.draftCollaborators.userId, targetUserId)
              )
            );

          if (existing) return existing;

          const [collab] = await db
            .insert(schema.draftCollaborators)
            .values({
              draftId: id,
              userId: targetUserId,
              role: role || "viewer",
              canComment: canComment !== undefined ? canComment : true,
              canEdit: canEdit !== undefined ? canEdit : false,
              canApprove: canApprove !== undefined ? canApprove : false,
              canSign: canSign !== undefined ? canSign : false,
              invitedBy: userId,
            })
            .returning();

          return collab;
        })
      );

      res.status(201).json(collaborators);
    } catch (error) {
      console.error("Error adding collaborators:", error);
      res.status(500).json({ error: "Failed to add collaborators" });
    }
  });

  // DELETE /api/drafts/:id/collaborators/:collabId - Remove collaborator
  app.delete("/api/drafts/:id/collaborators/:collabId", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { collabId } = req.params;

      await db.delete(schema.draftCollaborators).where(eq(schema.draftCollaborators.id, collabId));

      res.json({ success: true });
    } catch (error) {
      console.error("Error removing collaborator:", error);
      res.status(500).json({ error: "Failed to remove collaborator" });
    }
  });

  // POST /api/drafts/:id/signatories - Add a signatory (internal or external)
  app.post("/api/drafts/:id/signatories", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { userId: signatoryUserId, externalEmail, externalName } = req.body;

      // Verify draft exists
      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      // Get inviter (current user) info
      const [inviter] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, userId));

      // Get tenant info for email config
      const [tenant] = await db
        .select()
        .from(schema.tenants)
        .where(eq(schema.tenants.id, tenantId));

      // Add as collaborator with canSign permission
      if (signatoryUserId) {
        // Get signatory user info
        const [signatory] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.id, signatoryUserId));

        if (!signatory) {
          return res.status(404).json({ error: "Signatory user not found" });
        }

        // Internal user - add as collaborator with sign permission
        const [existing] = await db
          .select()
          .from(schema.draftCollaborators)
          .where(
            and(
              eq(schema.draftCollaborators.draftId, id),
              eq(schema.draftCollaborators.userId, signatoryUserId)
            )
          );

        if (existing) {
          // Update existing collaborator to add sign permission
          await db
            .update(schema.draftCollaborators)
            .set({ canSign: true })
            .where(eq(schema.draftCollaborators.id, existing.id));
        } else {
          // Create new collaborator with sign permission
          await db
            .insert(schema.draftCollaborators)
            .values({
              draftId: id,
              userId: signatoryUserId,
              role: "signer",
              canComment: true,
              canEdit: false,
              canApprove: false,
              canSign: true,
              invitedBy: userId,
            });
        }

        // Update required signatures count and enable signing
        await db
          .update(schema.caseDrafts)
          .set({
            requiresSignature: true,
            requiredSignatures: (draft.requiredSignatures || 0) + 1,
            updatedAt: new Date(),
          })
          .where(eq(schema.caseDrafts.id, id));

        // Create in-app alert for the signatory (targeted to specific user)
        await storage.createAlert({
          tenantId,
          caseId: draft.caseId || null,
          userId: signatoryUserId, // Target the specific signatory user
          draftId: id, // Reference to the draft
          title: "Signature Required",
          message: `You have been requested to sign "${draft.title}" by ${inviter?.fullName || "a colleague"}`,
          alertType: "signature_request",
          alertDate: new Date(),
          isRead: false,
          isDismissed: false,
        });

        // Send email notification if SMTP is configured
        let emailSent = false;
        let emailError = null;
        if (tenant && signatory.email) {
          const emailConfig = getTenantEmailConfig(tenant);
          if (emailConfig) {
            try {
              const emailContent = getSignatoryNotificationEmail(
                signatory.fullName || signatory.username,
                draft.title,
                inviter?.fullName || "System",
                tenant.name
              );
              emailSent = await sendEmail(emailConfig, signatory.email, emailContent.subject, emailContent.html);
            } catch (err: any) {
              emailError = err.message;
              console.error("Failed to send signatory email:", err);
            }
          }
        }

        res.status(201).json({ 
          success: true, 
          type: "internal",
          emailSent,
          emailError: emailError ? "Email notification could not be sent" : undefined
        });
      } else if (externalEmail && externalName) {
        // External signatory - create a draftCollaborators record with external flag and unique token
        
        // Generate a unique cryptographically secure token for this specific signatory
        const signatoryToken = crypto.randomBytes(32).toString('hex');
        
        // Create external signatory collaborator record with their own unique token
        await db
          .insert(schema.draftCollaborators)
          .values({
            draftId: id,
            userId: null, // External users don't have system user IDs
            userName: externalName,
            userEmail: externalEmail,
            role: "signer",
            canComment: false,
            canEdit: false,
            canApprove: false,
            canSign: true,
            isExternal: true,
            shareToken: signatoryToken,
            invitedBy: userId,
          });
        
        // Update required signatures count and enable signing
        await db
          .update(schema.caseDrafts)
          .set({
            requiresSignature: true,
            requiredSignatures: (draft.requiredSignatures || 0) + 1,
            updatedAt: new Date(),
          })
          .where(eq(schema.caseDrafts.id, id));

        // Send email notification to external signatory if SMTP is configured
        let emailSent = false;
        let emailError = null;
        if (tenant) {
          const emailConfig = getTenantEmailConfig(tenant);
          if (emailConfig) {
            try {
              // Use the collaborator-specific token for the signing URL
              const signatureUrl = `${req.protocol}://${req.get('host')}/drafts/sign/${signatoryToken}`;
              const emailContent = getExternalSignatoryEmail(
                externalName,
                draft.title,
                inviter?.fullName || "System",
                tenant.name,
                signatureUrl
              );
              emailSent = await sendEmail(emailConfig, externalEmail, emailContent.subject, emailContent.html);
            } catch (err: any) {
              emailError = err.message;
              console.error("Failed to send external signatory email:", err);
            }
          }
        }

        res.status(201).json({ 
          success: true, 
          type: "external",
          message: `Signing request sent to ${externalEmail}`,
          emailSent,
          emailError: emailError ? "Email notification could not be sent" : undefined
        });
      } else {
        return res.status(400).json({ error: "Either userId or externalEmail/externalName is required" });
      }
    } catch (error) {
      console.error("Error adding signatory:", error);
      res.status(500).json({ error: "Failed to add signatory" });
    }
  });

  // POST /api/drafts/:id/submit - Submit for approval
  app.post("/api/drafts/:id/submit", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      if (draft.status !== "draft" && draft.status !== "rejected") {
        return res.status(400).json({ error: "Draft cannot be submitted in current state" });
      }

      const [updated] = await db
        .update(schema.caseDrafts)
        .set({
          status: "submitted",
          submittedAt: new Date(),
          submittedBy: userId,
          rejectedAt: null,
          rejectedBy: null,
          rejectionReason: null,
          updatedAt: new Date(),
        })
        .where(eq(schema.caseDrafts.id, id))
        .returning();

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_update",
        action: "update",
        resource: "drafts",
        resourceId: id,
        metadata: { title: draft.title, status: "submitted" },
        severity: "info",
      });

      res.json(updated);
    } catch (error) {
      console.error("Error submitting draft:", error);
      res.status(500).json({ error: "Failed to submit draft" });
    }
  });

  // POST /api/drafts/:id/approve - Approve draft
  app.post("/api/drafts/:id/approve", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      if (draft.status !== "submitted" && draft.status !== "under_review") {
        return res.status(400).json({ error: "Draft cannot be approved in current state" });
      }

      const newStatus = draft.requiresSignature ? "approved" : "finalized";

      const [updated] = await db
        .update(schema.caseDrafts)
        .set({
          status: newStatus,
          approvedAt: new Date(),
          approvedBy: userId,
          updatedAt: new Date(),
        })
        .where(eq(schema.caseDrafts.id, id))
        .returning();

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_update",
        action: "approve",
        resource: "drafts",
        resourceId: id,
        metadata: { title: draft.title, status: "approved" },
        severity: "info",
      });

      res.json(updated);
    } catch (error) {
      console.error("Error approving draft:", error);
      res.status(500).json({ error: "Failed to approve draft" });
    }
  });

  // POST /api/drafts/:id/reject - Reject draft
  app.post("/api/drafts/:id/reject", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { reason } = req.body;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      if (draft.status !== "submitted" && draft.status !== "under_review") {
        return res.status(400).json({ error: "Draft cannot be rejected in current state" });
      }

      const [updated] = await db
        .update(schema.caseDrafts)
        .set({
          status: "rejected",
          rejectedAt: new Date(),
          rejectedBy: userId,
          rejectionReason: reason || null,
          updatedAt: new Date(),
        })
        .where(eq(schema.caseDrafts.id, id))
        .returning();

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_update",
        action: "update",
        resource: "drafts",
        resourceId: id,
        metadata: { title: draft.title, status: "rejected", reason },
        severity: "warning",
      });

      res.json(updated);
    } catch (error) {
      console.error("Error rejecting draft:", error);
      res.status(500).json({ error: "Failed to reject draft" });
    }
  });

  // POST /api/drafts/:id/sign - Sign draft
  app.post("/api/drafts/:id/sign", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const userId = requireUserId(req, res);
      if (!userId) return;
      const { id } = req.params;
      const { signatureType, signatureData, signerDesignation, certificateId, placement } = req.body;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      if (draft.status !== "approved") {
        return res.status(400).json({ error: "Draft must be approved before signing" });
      }

      // Validate certificate if provided
      if (certificateId) {
        const [certificate] = await db
          .select()
          .from(schema.signingCertificates)
          .where(eq(schema.signingCertificates.id, certificateId));

        if (!certificate) {
          return res.status(400).json({ error: "Certificate not found" });
        }

        if (!certificate.isActive) {
          return res.status(400).json({ error: "Certificate is not active" });
        }

        const now = new Date();
        if (certificate.validFrom && new Date(certificate.validFrom) > now) {
          return res.status(400).json({ error: "Certificate is not yet valid" });
        }
        if (certificate.validUntil && new Date(certificate.validUntil) < now) {
          return res.status(400).json({ error: "Certificate has expired" });
        }
      }

      const [signer] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, userId));

      const [signature] = await db
        .insert(schema.draftSignatures)
        .values({
          draftId: id,
          signerId: userId,
          signerName: signer.fullName || signer.username,
          signerEmail: signer.email,
          signerDesignation,
          signatureType: signatureType || "drawn",
          signatureData,
          certificateId: certificateId || null,
          placement: placement ? JSON.stringify(placement) : null,
          ipAddress: req.ip,
          userAgent: req.headers["user-agent"],
        })
        .returning();

      const newSignatureCount = (draft.signatureCount || 0) + 1;
      const newStatus = newSignatureCount >= (draft.requiredSignatures || 1) ? "signed" : "approved";

      await db
        .update(schema.caseDrafts)
        .set({
          signatureCount: newSignatureCount,
          status: newStatus,
          updatedAt: new Date(),
        })
        .where(eq(schema.caseDrafts.id, id));

      const ctx = extractAuditContext(req);
      await logAuditEvent({
        ctx: { ...ctx, tenantId, userId },
        eventType: "data_update",
        action: "update",
        resource: "drafts",
        resourceId: id,
        metadata: { title: draft.title, status: "signed", signatureType },
        severity: "info",
      });

      res.status(201).json(signature);
    } catch (error) {
      console.error("Error signing draft:", error);
      res.status(500).json({ error: "Failed to sign draft" });
    }
  });

  // POST /api/drafts/:id/share - Generate share link
  app.post("/api/drafts/:id/share", async (req: Request, res: Response) => {
    try {
      const tenantId = requireTenantId(req, res);
      if (!tenantId) return;
      const { id } = req.params;
      const { isPublic } = req.body;

      const shareToken = crypto.randomUUID();

      const [updated] = await db
        .update(schema.caseDrafts)
        .set({
          isPublic: isPublic || false,
          shareToken,
          updatedAt: new Date(),
        })
        .where(and(eq(schema.caseDrafts.id, id), eq(schema.caseDrafts.tenantId, tenantId)))
        .returning();

      res.json({ shareToken, shareUrl: `/drafts/shared/${shareToken}` });
    } catch (error) {
      console.error("Error sharing draft:", error);
      res.status(500).json({ error: "Failed to share draft" });
    }
  });

  // GET /api/drafts/shared/:token - Access shared draft (public)
  app.get("/api/drafts/shared/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;

      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(eq(schema.caseDrafts.shareToken, token));

      if (!draft) {
        return res.status(404).json({ error: "Draft not found" });
      }

      const [currentVersion] = draft.currentVersionId
        ? await db.select().from(schema.draftVersions).where(eq(schema.draftVersions.id, draft.currentVersionId))
        : [null];

      res.json({
        id: draft.id,
        title: draft.title,
        description: draft.description,
        documentType: draft.documentType,
        status: draft.status,
        content: currentVersion?.content,
        createdAt: draft.createdAt,
      });
    } catch (error) {
      console.error("Error fetching shared draft:", error);
      res.status(500).json({ error: "Failed to fetch shared draft" });
    }
  });

  // GET /api/drafts/sign/:token - External signatory signing page (stub)
  // This endpoint is for external signatories who receive a signing link via email
  // Full implementation would include: token validation, signature capture UI, and signature submission
  app.get("/api/drafts/sign/:token", async (req: Request, res: Response) => {
    try {
      const { token } = req.params;

      // Find the external signatory by their secure share token
      const [signatory] = await db
        .select()
        .from(schema.draftCollaborators)
        .where(and(
          eq(schema.draftCollaborators.shareToken, token),
          eq(schema.draftCollaborators.isExternal, true)
        ));

      if (!signatory) {
        return res.status(404).json({ 
          error: "Invalid or expired signing link",
          message: "This signing link is no longer valid. Please contact the document owner for a new link."
        });
      }

      // Get the draft details
      const [draft] = await db
        .select()
        .from(schema.caseDrafts)
        .where(eq(schema.caseDrafts.id, signatory.draftId));

      if (!draft) {
        return res.status(404).json({ error: "Document not found" });
      }

      // Return signing page info (for now, indicate feature not yet available)
      res.json({
        status: "pending_implementation",
        message: "External signing functionality is coming soon. The document owner has been notified of your signing request.",
        draftTitle: draft.title,
        signatoryName: signatory.userName || signatory.userEmail,
        draftId: draft.id
      });
    } catch (error) {
      console.error("Error accessing external signing:", error);
      res.status(500).json({ error: "Failed to access signing page" });
    }
  });

  // POST /api/drafts/sign/:token - Submit external signature (stub)
  app.post("/api/drafts/sign/:token", async (req: Request, res: Response) => {
    res.status(501).json({
      error: "Not implemented",
      message: "External signature submission is not yet available. This feature is coming soon."
    });
  });
}
