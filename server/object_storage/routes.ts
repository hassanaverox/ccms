/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Object Storage Routes
 * 
 * This module provides HTTP endpoints for file upload and download.
 * Supports document compression and encryption based on tenant settings.
 * 
 * @module object_storage/routes
 * @author Averox Ltd Development Team
 */

import type { Express, Request, Response } from "express";
import multer from "multer";
import { ObjectStorageService, ObjectNotFoundError, objectStorageClient } from "./objectStorage";
import { processDocument, decryptDocument, canCompress } from "../utils/documentProcessor";
import { randomUUID } from "crypto";
import type { IStorage } from "../storage";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB max
});

/**
 * Register object storage routes for file uploads.
 *
 * This provides routes for document uploads with optional compression and encryption:
 * 1. POST /api/uploads/request-url - Get a presigned URL for uploading (legacy)
 * 2. POST /api/uploads/process - Upload file through server with processing (enforces tenant settings)
 *
 * IMPORTANT: These are example routes. Customize based on your use case:
 * - Add authentication middleware for protected uploads
 * - Add file metadata storage (save to database after upload)
 * - Add ACL policies for access control
 */
export function registerObjectStorageRoutes(app: Express, storage?: IStorage): void {
  const objectStorageService = new ObjectStorageService();

  const getTenantId = (req: Request): string | null => {
    const session = (req as any).session;
    return session?.tenantId || null;
  };

  /**
   * Request a presigned URL for file upload.
   *
   * Request body (JSON):
   * {
   *   "name": "filename.jpg",
   *   "size": 12345,
   *   "contentType": "image/jpeg"
   * }
   *
   * Response:
   * {
   *   "uploadURL": "https://storage.googleapis.com/...",
   *   "objectPath": "/objects/uploads/uuid"
   * }
   *
   * IMPORTANT: The client should NOT send the file to this endpoint.
   * Send JSON metadata only, then upload the file directly to uploadURL.
   */
  app.post("/api/uploads/request-url", async (req, res) => {
    try {
      const { name, size, contentType } = req.body;

      if (!name) {
        return res.status(400).json({
          error: "Missing required field: name",
        });
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();

      // Extract object path from the presigned URL for later reference
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json({
        uploadURL,
        objectPath,
        // Echo back the metadata for client convenience
        metadata: { name, size, contentType },
      });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  /**
   * Upload file through server with compression and encryption processing.
   *
   * POST /api/uploads/process
   * 
   * This endpoint receives the file, processes it (compress/encrypt based on tenant settings),
   * and uploads to object storage. Settings are enforced server-side for security.
   */
  app.post("/api/uploads/process", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const tenantId = getTenantId(req);
      if (!tenantId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Enforce tenant system settings server-side (ignore client values for security)
      let enableCompression = false;
      let compressionQuality = 80;
      let enableEncryption = false;

      if (storage) {
        const settings = await storage.getSystemSettings(tenantId);
        if (settings) {
          enableCompression = settings.enableDocumentCompression;
          compressionQuality = settings.compressionQuality;
          enableEncryption = settings.enableDocumentEncryption;
        }
      }

      // Process the document
      const processed = await processDocument(
        req.file.buffer,
        req.file.mimetype,
        {
          enableCompression,
          compressionQuality,
          enableEncryption,
        }
      );

      // Get upload path
      const privateObjectDir = objectStorageService.getPrivateObjectDir();
      const objectId = randomUUID();
      const fullPath = `${privateObjectDir}/uploads/${objectId}`;

      // Parse the path to get bucket and object name
      const pathParts = fullPath.startsWith("/") ? fullPath.slice(1).split("/") : fullPath.split("/");
      const bucketName = pathParts[0];
      const objectName = pathParts.slice(1).join("/");

      // Upload processed file to object storage
      const bucket = objectStorageClient.bucket(bucketName);
      const file = bucket.file(objectName);

      await file.save(processed.buffer, {
        contentType: processed.contentType,
        metadata: {
          originalName: req.file.originalname,
          originalSize: processed.originalSize.toString(),
          processedSize: processed.processedSize.toString(),
          wasCompressed: processed.wasCompressed.toString(),
          wasEncrypted: processed.wasEncrypted.toString(),
          encryptionIv: processed.metadata.iv || "",
          encryptionAuthTag: processed.metadata.authTag || "",
          encryptionSalt: processed.metadata.salt || "",
          originalContentType: processed.metadata.originalContentType || req.file.mimetype,
        },
      });

      const objectPath = `/objects/uploads/${objectId}`;

      res.json({
        objectPath,
        originalSize: processed.originalSize,
        processedSize: processed.processedSize,
        wasCompressed: processed.wasCompressed,
        wasEncrypted: processed.wasEncrypted,
        compressionRatio: processed.originalSize > 0 
          ? Math.round((1 - processed.processedSize / processed.originalSize) * 100) 
          : 0,
        metadata: {
          name: req.file.originalname,
          size: processed.processedSize,
          contentType: processed.contentType,
        },
      });
    } catch (error) {
      console.error("Error processing upload:", error);
      res.status(500).json({ error: "Failed to process and upload file" });
    }
  });

  /**
   * Serve uploaded objects with decryption if needed.
   *
   * GET /objects/uploads/:objectId
   *
   * This serves files from object storage. For public files, no auth needed.
   * For protected files, add authentication middleware and ACL checks.
   * Encrypted files are automatically decrypted before serving.
   */
  app.get("/objects/uploads/:objectId", async (req, res) => {
    try {
      const objectPath = `/objects/uploads/${req.params.objectId}`;
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      
      // Get metadata to check if file is encrypted
      const [metadata] = await objectFile.getMetadata();
      const wasEncrypted = metadata.metadata?.wasEncrypted === "true";
      
      if (wasEncrypted) {
        // Download, decrypt, and serve
        const [encryptedBuffer] = await objectFile.download();
        const iv = metadata.metadata?.encryptionIv;
        const authTag = metadata.metadata?.encryptionAuthTag;
        const salt = metadata.metadata?.encryptionSalt;
        const originalContentType = metadata.metadata?.originalContentType || "application/octet-stream";

        if (!iv || !authTag || !salt) {
          throw new Error("Missing encryption metadata");
        }

        const decryptedBuffer = decryptDocument(encryptedBuffer, iv, authTag, salt);

        res.set({
          "Content-Type": originalContentType,
          "Content-Length": decryptedBuffer.length.toString(),
          "Content-Disposition": `inline; filename="${metadata.metadata?.originalName || "document"}"`,
        });
        res.send(decryptedBuffer);
      } else {
        // Serve normally
        await objectStorageService.downloadObject(objectFile, res);
      }
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      return res.status(500).json({ error: "Failed to serve object" });
    }
  });
}

