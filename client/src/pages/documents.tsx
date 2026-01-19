import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DocumentCard } from "@/components/document-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  Search, 
  Upload, 
  Grid3X3, 
  List,
  FileText,
  Folder,
  SlidersHorizontal,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { documentCategories } from "@shared/schema";
import type { Document } from "@shared/schema";

const categoryLabels: Record<string, string> = {
  pleading: "Pleadings",
  evidence: "Evidence",
  order: "Orders",
  judgment: "Judgments",
  correspondence: "Correspondence",
  miscellaneous: "Miscellaneous",
};

export default function DocumentsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const { data: documents, isLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
  });

  const mockDocuments: Document[] = documents || [
    { id: "d1", caseId: "1", title: "Plaint - HBL vs Aslam", category: "pleading", fileName: "plaint_bc_2024_0145.pdf", fileSize: 245000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-01-15") },
    { id: "d2", caseId: "1", title: "Loan Agreement", category: "evidence", fileName: "loan_agreement.pdf", fileSize: 1200000, fileType: "application/pdf", version: 1, tags: ["loan", "primary"], uploadedAt: new Date("2024-01-15") },
    { id: "d3", caseId: "2", title: "Mortgage Deed", category: "evidence", fileName: "mortgage_deed.pdf", fileSize: 890000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-01-20") },
    { id: "d4", caseId: "1", title: "Legal Notice", category: "correspondence", fileName: "legal_notice.pdf", fileSize: 156000, fileType: "application/pdf", version: 2, uploadedAt: new Date("2023-12-01") },
    { id: "d5", caseId: "3", title: "Guarantee Agreement", category: "evidence", fileName: "guarantee.pdf", fileSize: 520000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-02-10") },
    { id: "d6", caseId: "2", title: "Interim Order", category: "order", fileName: "interim_order_hc.pdf", fileSize: 180000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-03-05") },
    { id: "d7", caseId: "4", title: "Supreme Court Judgment", category: "judgment", fileName: "sc_judgment.pdf", fileSize: 2500000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-01-28") },
    { id: "d8", caseId: "5", title: "Written Statement", category: "pleading", fileName: "written_statement.pdf", fileSize: 340000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-02-15") },
    { id: "d9", caseId: "1", title: "Bank Statement 2023", category: "evidence", fileName: "bank_statement.pdf", fileSize: 890000, fileType: "application/pdf", version: 1, tags: ["financial"], uploadedAt: new Date("2024-01-18") },
    { id: "d10", caseId: "2", title: "Reply to Notice", category: "correspondence", fileName: "reply_notice.pdf", fileSize: 120000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-01-25") },
  ];

  const filteredDocuments = mockDocuments.filter((doc) => {
    const matchesSearch = searchQuery === "" ||
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || doc.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  const documentsByCategory = documentCategories.reduce((acc, category) => {
    acc[category] = mockDocuments.filter((d) => d.category === category).length;
    return acc;
  }, {} as Record<string, number>);

  if (isLoading) {
    return <DocumentsSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Documents</h1>
          <p className="text-muted-foreground">
            Manage case documents and files
          </p>
        </div>
        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-upload-document">
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
              <DialogDescription>
                Upload a new document to the document library
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Document Title</Label>
                <Input id="title" placeholder="Enter document title" data-testid="input-doc-title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select defaultValue="pleading">
                  <SelectTrigger data-testid="select-doc-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {documentCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {categoryLabels[cat]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="case">Related Case</Label>
                <Select>
                  <SelectTrigger data-testid="select-doc-case">
                    <SelectValue placeholder="Select case" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">BC-2024-0145 - HBL vs Muhammad Aslam</SelectItem>
                    <SelectItem value="2">HC-2024-0089 - MCB vs Allied Industries</SelectItem>
                    <SelectItem value="3">BC-2024-0167 - UBL vs Karachi Traders</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>File</Label>
                <div className="border-2 border-dashed rounded-md p-8 text-center hover-elevate cursor-pointer">
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Drag and drop or click to upload
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, DOC, DOCX up to 10MB
                  </p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsUploadOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsUploadOpen(false)} data-testid="button-confirm-upload">
                Upload
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {documentCategories.map((category) => (
          <Card
            key={category}
            className={cn(
              "cursor-pointer hover-elevate transition-all",
              categoryFilter === category && "ring-2 ring-primary"
            )}
            onClick={() => setCategoryFilter(categoryFilter === category ? "all" : category)}
            data-testid={`category-${category}`}
          >
            <CardContent className="p-4 text-center">
              <Folder className="h-8 w-8 mx-auto text-primary mb-2" />
              <p className="text-sm font-medium">{categoryLabels[category]}</p>
              <p className="text-xs text-muted-foreground">
                {documentsByCategory[category]} files
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-documents"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-44" data-testid="select-category-filter">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {documentCategories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {categoryLabels[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center rounded-md border p-1">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                data-testid="button-view-grid"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                data-testid="button-view-list"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {filteredDocuments.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No documents found</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery || categoryFilter !== "all"
                ? "Try adjusting your search or filters"
                : "Upload your first document to get started"
              }
            </p>
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onView={() => {}}
              onDownload={() => {}}
              onDelete={() => {}}
            />
          ))}
        </div>
      ) : (
        <Card>
          <div className="divide-y">
            {filteredDocuments.map((doc) => (
              <div key={doc.id} className="p-4" data-testid={`doc-list-item-${doc.id}`}>
                <DocumentCard
                  document={doc}
                  onView={() => {}}
                  onDownload={() => {}}
                  onDelete={() => {}}
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="text-sm text-muted-foreground">
        Showing {filteredDocuments.length} of {mockDocuments.length} documents
      </div>
    </div>
  );
}

function DocumentsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-8 w-8 mx-auto mb-2" />
              <Skeleton className="h-4 w-20 mx-auto" />
              <Skeleton className="h-3 w-12 mx-auto mt-1" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
