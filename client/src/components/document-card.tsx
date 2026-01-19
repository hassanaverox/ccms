import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Download, Trash2, Eye, MoreVertical, File, FileImage } from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import type { Document } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DocumentCardProps {
  document: Document;
  onView?: () => void;
  onDownload?: () => void;
  onDelete?: () => void;
}

const categoryColors: Record<string, string> = {
  pleading: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  evidence: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  order: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  judgment: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  correspondence: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  miscellaneous: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
};

function getFileIcon(fileType: string | null | undefined) {
  if (!fileType) return FileText;
  if (fileType.includes("pdf")) return FileText;
  if (fileType.includes("image")) return FileImage;
  return File;
}

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentCard({ document, onView, onDownload, onDelete }: DocumentCardProps) {
  const FileIconComponent = getFileIcon(document.fileType);

  return (
    <Card className="hover-elevate" data-testid={`card-document-${document.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-md bg-muted flex-shrink-0">
            <FileIconComponent className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium truncate" title={document.title}>
                  {document.title}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {document.fileName}
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" data-testid={`button-document-menu-${document.id}`}>
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onView && (
                    <DropdownMenuItem onClick={onView}>
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </DropdownMenuItem>
                  )}
                  {onDownload && (
                    <DropdownMenuItem onClick={onDownload}>
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={onDelete} className="text-destructive">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge 
                variant="secondary" 
                className={cn("text-xs capitalize", categoryColors[document.category] || categoryColors.miscellaneous)}
              >
                {document.category}
              </Badge>
              {document.version && document.version > 1 && (
                <Badge variant="outline" className="text-xs">
                  v{document.version}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              <span>{formatFileSize(document.fileSize)}</span>
              <span>{formatDate(document.uploadedAt)}</span>
            </div>

            {document.tags && document.tags.length > 0 && (
              <div className="flex items-center gap-1 mt-2 flex-wrap">
                {document.tags.slice(0, 3).map((tag, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {document.tags.length > 3 && (
                  <span className="text-xs text-muted-foreground">
                    +{document.tags.length - 3} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
