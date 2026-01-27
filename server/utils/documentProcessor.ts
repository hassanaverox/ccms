import crypto from "crypto";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";

const ENCRYPTION_ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 32;

function getEncryptionSecret(): string {
  const secret = process.env.DOCUMENT_ENCRYPTION_KEY || process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("DOCUMENT_ENCRYPTION_KEY or SESSION_SECRET environment variable is required for encryption");
  }
  return secret;
}

function deriveKey(salt: Buffer): Buffer {
  const secret = getEncryptionSecret();
  return crypto.scryptSync(secret, salt, 32);
}

export interface ProcessedDocument {
  buffer: Buffer;
  originalSize: number;
  processedSize: number;
  wasCompressed: boolean;
  wasEncrypted: boolean;
  contentType: string;
  metadata: {
    iv?: string;
    authTag?: string;
    salt?: string;
    originalContentType?: string;
  };
}

export async function compressDocument(
  buffer: Buffer,
  contentType: string,
  quality: number = 80
): Promise<{ buffer: Buffer; wasCompressed: boolean }> {
  const normalizedQuality = Math.max(20, Math.min(100, quality));

  if (contentType.startsWith("image/")) {
    try {
      const metadata = await sharp(buffer).metadata();
      
      if (metadata.format === "jpeg" || metadata.format === "jpg") {
        const compressed = await sharp(buffer)
          .jpeg({ quality: normalizedQuality })
          .toBuffer();
        return { buffer: compressed, wasCompressed: true };
      } else if (metadata.format === "png") {
        const compressionLevel = Math.round((100 - normalizedQuality) / 10);
        const compressed = await sharp(buffer)
          .png({ compressionLevel: Math.min(9, compressionLevel) })
          .toBuffer();
        return { buffer: compressed, wasCompressed: true };
      } else if (metadata.format === "webp") {
        const compressed = await sharp(buffer)
          .webp({ quality: normalizedQuality })
          .toBuffer();
        return { buffer: compressed, wasCompressed: true };
      }
    } catch (error) {
      console.error("Image compression failed:", error);
      return { buffer, wasCompressed: false };
    }
  }

  if (contentType === "application/pdf") {
    try {
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const compressedPdf = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
      });
      return { buffer: Buffer.from(compressedPdf), wasCompressed: true };
    } catch (error) {
      console.error("PDF compression failed:", error);
      return { buffer, wasCompressed: false };
    }
  }

  return { buffer, wasCompressed: false };
}

export function encryptDocument(buffer: Buffer): {
  encryptedBuffer: Buffer;
  iv: string;
  authTag: string;
  salt: string;
} {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = deriveKey(salt);

  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
  
  const encrypted = Buffer.concat([
    cipher.update(buffer),
    cipher.final()
  ]);
  
  const authTag = cipher.getAuthTag();

  return {
    encryptedBuffer: encrypted,
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    salt: salt.toString("base64"),
  };
}

export function decryptDocument(
  encryptedBuffer: Buffer,
  iv: string,
  authTag: string,
  salt: string
): Buffer {
  const saltBuffer = Buffer.from(salt, "base64");
  const key = deriveKey(saltBuffer);
  const ivBuffer = Buffer.from(iv, "base64");
  const authTagBuffer = Buffer.from(authTag, "base64");

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, ivBuffer);
  decipher.setAuthTag(authTagBuffer);

  const decrypted = Buffer.concat([
    decipher.update(encryptedBuffer),
    decipher.final()
  ]);

  return decrypted;
}

export async function processDocument(
  buffer: Buffer,
  contentType: string,
  options: {
    enableCompression: boolean;
    compressionQuality: number;
    enableEncryption: boolean;
  }
): Promise<ProcessedDocument> {
  const originalSize = buffer.length;
  let processedBuffer = buffer;
  let wasCompressed = false;
  let wasEncrypted = false;
  let metadata: ProcessedDocument["metadata"] = {};

  if (options.enableCompression) {
    const compressionResult = await compressDocument(
      processedBuffer,
      contentType,
      options.compressionQuality
    );
    processedBuffer = compressionResult.buffer;
    wasCompressed = compressionResult.wasCompressed;
  }

  if (options.enableEncryption) {
    const encryptionResult = encryptDocument(processedBuffer);
    processedBuffer = encryptionResult.encryptedBuffer;
    wasEncrypted = true;
    metadata = {
      iv: encryptionResult.iv,
      authTag: encryptionResult.authTag,
      salt: encryptionResult.salt,
      originalContentType: contentType,
    };
  }

  return {
    buffer: processedBuffer,
    originalSize,
    processedSize: processedBuffer.length,
    wasCompressed,
    wasEncrypted,
    contentType: wasEncrypted ? "application/octet-stream" : contentType,
    metadata,
  };
}

export function canCompress(contentType: string): boolean {
  return (
    contentType.startsWith("image/jpeg") ||
    contentType.startsWith("image/jpg") ||
    contentType.startsWith("image/png") ||
    contentType.startsWith("image/webp") ||
    contentType === "application/pdf"
  );
}
