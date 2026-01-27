import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, Loader2, CheckCircle, AlertCircle, FileImage, FileText as FileIcon, File } from "lucide-react";

interface SystemSettings {
  enableDocumentCompression: boolean;
  compressionQuality: number;
  maxUploadSizeMB: number;
  enableDocumentEncryption: boolean;
}

interface UploadResult {
  objectPath: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  wasCompressed?: boolean;
  wasEncrypted?: boolean;
  compressionRatio?: number;
}

interface DocumentUploaderProps {
  onUploadComplete: (result: UploadResult) => void;
  onError?: (error: Error) => void;
  accept?: string;
  maxSizeMB?: number;
  className?: string;
  children?: React.ReactNode;
}

function getFileIcon(type: string) {
  if (type.startsWith("image/")) {
    return <FileImage className="h-4 w-4 mr-2" />;
  }
  if (type === "application/pdf") {
    return <FileIcon className="h-4 w-4 mr-2" />;
  }
  return <File className="h-4 w-4 mr-2" />;
}

export function DocumentUploader({
  onUploadComplete,
  onError,
  accept = "image/*,application/pdf,.doc,.docx",
  maxSizeMB,
  className,
  children,
}: DocumentUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ["/api/system-settings"],
  });

  const effectiveMaxSize = maxSizeMB || settings?.maxUploadSizeMB || 20;
  const needsProcessing = settings?.enableDocumentCompression || settings?.enableDocumentEncryption;

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > effectiveMaxSize * 1024 * 1024) {
      setStatus("error");
      setStatusMessage(`File size exceeds ${effectiveMaxSize}MB limit`);
      if (onError) onError(new Error(`File size exceeds ${effectiveMaxSize}MB limit`));
      return;
    }

    setIsUploading(true);
    setStatus("uploading");
    setProgress(10);
    setStatusMessage("Uploading...");

    try {
      if (needsProcessing) {
        setStatusMessage("Processing and uploading...");
        setProgress(20);

        const formData = new FormData();
        formData.append("file", file);
        // Settings are enforced server-side based on tenant configuration

        const response = await fetch("/api/uploads/process", {
          method: "POST",
          body: formData,
        });

        setProgress(80);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || "Failed to process and upload file");
        }

        const result = await response.json();
        setProgress(100);
        setStatus("success");
        
        let message = "Upload complete";
        if (result.wasCompressed) {
          message += ` (compressed ${result.compressionRatio}%)`;
        }
        if (result.wasEncrypted) {
          message += " (encrypted)";
        }
        setStatusMessage(message);

        onUploadComplete({
          objectPath: result.objectPath,
          fileName: file.name,
          fileSize: result.processedSize,
          fileType: file.type || "application/octet-stream",
          wasCompressed: result.wasCompressed,
          wasEncrypted: result.wasEncrypted,
          compressionRatio: result.compressionRatio,
        });
      } else {
        setProgress(20);
        const metaResponse = await fetch("/api/uploads/request-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name,
            size: file.size,
            contentType: file.type || "application/octet-stream",
          }),
        });

        if (!metaResponse.ok) {
          throw new Error("Failed to get upload URL");
        }

        const { uploadURL, objectPath } = await metaResponse.json();

        setProgress(50);

        const uploadResponse = await fetch(uploadURL, {
          method: "PUT",
          body: file,
          headers: {
            "Content-Type": file.type || "application/octet-stream",
          },
        });

        if (!uploadResponse.ok) {
          throw new Error("Failed to upload file to storage");
        }

        setProgress(100);
        setStatus("success");
        setStatusMessage("Upload complete");

        onUploadComplete({
          objectPath,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type || "application/octet-stream",
        });
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error("Upload failed");
      setStatus("error");
      setStatusMessage(error.message);
      if (onError) onError(error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        className="hidden"
        disabled={isUploading}
        data-testid="input-document-file"
      />
      
      <Button
        type="button"
        variant="outline"
        className="w-full justify-start"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        data-testid="button-upload-document"
      >
        {isUploading ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : status === "success" ? (
          <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
        ) : status === "error" ? (
          <AlertCircle className="h-4 w-4 mr-2 text-red-500" />
        ) : (
          <Upload className="h-4 w-4 mr-2" />
        )}
        {children || "Select File to Upload"}
      </Button>

      {isUploading && (
        <div className="mt-2 space-y-1">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground">{statusMessage}</p>
        </div>
      )}

      {status === "success" && !isUploading && (
        <p className="mt-1 text-xs text-green-600 dark:text-green-400">{statusMessage}</p>
      )}

      {status === "error" && !isUploading && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{statusMessage}</p>
      )}

      {needsProcessing && status === "idle" && (
        <p className="mt-1 text-xs text-muted-foreground">
          {settings?.enableDocumentCompression && settings?.enableDocumentEncryption
            ? "Files will be compressed and encrypted"
            : settings?.enableDocumentCompression
            ? "Files will be compressed"
            : "Files will be encrypted"}
        </p>
      )}
    </div>
  );
}
