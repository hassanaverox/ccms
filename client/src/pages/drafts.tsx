/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Case Drafting Page
 * 
 * Provides comprehensive document drafting capabilities:
 * - Rich text editor with TipTap
 * - Draft listing with filtering
 * - Version history management
 * - Approval workflow (submit, approve, reject)
 * - Digital signature collection
 * - Collaboration features
 * 
 * @module pages/drafts
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Eye, 
  Edit, 
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Send,
  PenLine,
  Trash2,
  Copy,
  Users,
  History,
  FileSignature
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type DraftStatus = "draft" | "submitted" | "under_review" | "approved" | "rejected" | "signed" | "finalized";

interface Draft {
  id: string;
  tenantId: string;
  title: string;
  description: string | null;
  caseId: string | null;
  documentType: string;
  status: DraftStatus;
  requiresSignature: boolean;
  requiredSignatures: number;
  signatureCount: number;
  currentVersionId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  case?: { id: string; caseNumber: string; title: string } | null;
  creator?: { id: string; fullName: string; email: string } | null;
  currentVersion?: { id: string; versionNumber: number; wordCount: number } | null;
}

const documentTypes = [
  { value: "petition", label: "Petition" },
  { value: "application", label: "Application" },
  { value: "reply", label: "Reply" },
  { value: "rejoinder", label: "Rejoinder" },
  { value: "affidavit", label: "Affidavit" },
  { value: "statement", label: "Statement" },
  { value: "written_arguments", label: "Written Arguments" },
  { value: "notice", label: "Notice" },
  { value: "memo", label: "Memo" },
  { value: "letter", label: "Letter" },
  { value: "agreement", label: "Agreement" },
  { value: "other", label: "Other" },
];

const statusConfig: Record<DraftStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: typeof FileText }> = {
  draft: { label: "Draft", variant: "secondary", icon: FileText },
  submitted: { label: "Submitted", variant: "outline", icon: Send },
  under_review: { label: "Under Review", variant: "outline", icon: Clock },
  approved: { label: "Approved", variant: "default", icon: CheckCircle },
  rejected: { label: "Rejected", variant: "destructive", icon: XCircle },
  signed: { label: "Signed", variant: "default", icon: PenLine },
  finalized: { label: "Finalized", variant: "default", icon: CheckCircle },
};

export default function DraftsPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedDraft, setSelectedDraft] = useState<Draft | null>(null);

  // New draft form state
  const [newDraftTitle, setNewDraftTitle] = useState("");
  const [newDraftDescription, setNewDraftDescription] = useState("");
  const [newDraftType, setNewDraftType] = useState("petition");
  const [newDraftCase, setNewDraftCase] = useState("none");
  const [requiresSignature, setRequiresSignature] = useState(false);
  const [requiredSignatures, setRequiredSignatures] = useState(1);

  const { data: drafts = [], isLoading } = useQuery<Draft[]>({
    queryKey: ["/api/drafts"],
  });

  const { data: cases = [] } = useQuery<{ id: string; caseNumber: string; title: string }[]>({
    queryKey: ["/api/cases"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; description: string; documentType: string; caseId: string | null; requiresSignature: boolean; requiredSignatures: number }) => {
      const res = await apiRequest("POST", "/api/drafts", data);
      return res.json();
    },
    onSuccess: (data: Draft) => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts"] });
      setCreateDialogOpen(false);
      resetForm();
      toast({ title: "Draft created", description: "Your new draft has been created." });
      setLocation(`/drafts/${data.id}`);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create draft.", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/drafts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts"] });
      setDeleteDialogOpen(false);
      setSelectedDraft(null);
      toast({ title: "Draft deleted", description: "The draft has been permanently deleted." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete draft.", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setNewDraftTitle("");
    setNewDraftDescription("");
    setNewDraftType("petition");
    setNewDraftCase("none");
    setRequiresSignature(false);
    setRequiredSignatures(1);
  };

  const handleCreateDraft = () => {
    if (!newDraftTitle.trim()) {
      toast({ title: "Error", description: "Please enter a title.", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      title: newDraftTitle.trim(),
      description: newDraftDescription.trim(),
      documentType: newDraftType,
      caseId: newDraftCase === "none" ? null : newDraftCase,
      requiresSignature,
      requiredSignatures,
    });
  };

  const handleDeleteDraft = () => {
    if (selectedDraft) {
      deleteMutation.mutate(selectedDraft.id);
    }
  };

  const filteredDrafts = drafts.filter((d) => {
    const matchesSearch = searchQuery === "" || 
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.case?.caseNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    const matchesType = typeFilter === "all" || d.documentType === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  if (isLoading) {
    return <DraftsPageSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Case Drafts</h1>
          <p className="text-muted-foreground">
            Create, collaborate, and manage legal document drafts
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} data-testid="button-new-draft">
          <Plus className="h-4 w-4 mr-2" />
          New Draft
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search drafts by title or case..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-drafts"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="select-status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {Object.entries(statusConfig).map(([value, config]) => (
                  <SelectItem key={value} value={value}>{config.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40" data-testid="select-type-filter">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {documentTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {filteredDrafts.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No drafts found</h3>
              <p className="text-muted-foreground mt-1">
                {searchQuery || statusFilter !== "all" || typeFilter !== "all" 
                  ? "Try adjusting your search or filters."
                  : "Get started by creating a new draft."}
              </p>
              {!searchQuery && statusFilter === "all" && typeFilter === "all" && (
                <Button className="mt-4" onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Draft
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Related Case</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDrafts.map((draft) => {
                  const statusInfo = statusConfig[draft.status];
                  const StatusIcon = statusInfo.icon;
                  return (
                    <TableRow key={draft.id} data-testid={`row-draft-${draft.id}`}>
                      <TableCell>
                        <div className="flex flex-col">
                          <Link href={`/drafts/${draft.id}`}>
                            <span className="font-medium hover:text-primary cursor-pointer" data-testid={`link-draft-${draft.id}`}>
                              {draft.title}
                            </span>
                          </Link>
                          {draft.description && (
                            <span className="text-sm text-muted-foreground line-clamp-1">
                              {draft.description}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {documentTypes.find(t => t.value === draft.documentType)?.label || draft.documentType}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {draft.case ? (
                          <Link href={`/cases/${draft.case.id}`}>
                            <span className="text-sm hover:text-primary cursor-pointer">
                              {draft.case.caseNumber}
                            </span>
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant} className="gap-1">
                          <StatusIcon className="h-3 w-3" />
                          {statusInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">
                          v{draft.currentVersion?.versionNumber || 1}
                        </span>
                        {draft.currentVersion?.wordCount && (
                          <span className="text-xs text-muted-foreground ml-2">
                            ({draft.currentVersion.wordCount} words)
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-sm">
                          <span>{formatDate(draft.createdAt)}</span>
                          {draft.creator && (
                            <span className="text-xs text-muted-foreground">
                              by {draft.creator.fullName}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" data-testid={`button-actions-${draft.id}`}>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setLocation(`/drafts/${draft.id}`)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View
                            </DropdownMenuItem>
                            {draft.status === "draft" && (
                              <DropdownMenuItem onClick={() => setLocation(`/drafts/${draft.id}`)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => setLocation(`/drafts/${draft.id}`)}>
                              <History className="h-4 w-4 mr-2" />
                              Version History
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setLocation(`/drafts/${draft.id}`)}>
                              <Users className="h-4 w-4 mr-2" />
                              Collaborators
                            </DropdownMenuItem>
                            {draft.requiresSignature && draft.status === "approved" && (
                              <DropdownMenuItem onClick={() => setLocation(`/drafts/${draft.id}`)}>
                                <FileSignature className="h-4 w-4 mr-2" />
                                Sign Document
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={() => {
                                setSelectedDraft(draft);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Draft Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Draft</DialogTitle>
            <DialogDescription>
              Start a new document draft for your case.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="draft-title">Title *</Label>
              <Input
                id="draft-title"
                value={newDraftTitle}
                onChange={(e) => setNewDraftTitle(e.target.value)}
                placeholder="e.g., Petition for Recovery of Loan"
                data-testid="input-draft-title"
              />
            </div>
            <div>
              <Label htmlFor="draft-description">Description</Label>
              <Textarea
                id="draft-description"
                value={newDraftDescription}
                onChange={(e) => setNewDraftDescription(e.target.value)}
                placeholder="Brief description of the document..."
                rows={2}
                data-testid="input-draft-description"
              />
            </div>
            <div>
              <Label htmlFor="draft-type">Document Type</Label>
              <Select value={newDraftType} onValueChange={setNewDraftType}>
                <SelectTrigger id="draft-type" data-testid="select-draft-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="draft-case">Related Case (Optional)</Label>
              <Select value={newDraftCase} onValueChange={setNewDraftCase}>
                <SelectTrigger id="draft-case" data-testid="select-draft-case">
                  <SelectValue placeholder="Select a case" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No case</SelectItem>
                  {cases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.caseNumber} - {c.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="requires-signature">Requires Signature</Label>
                <p className="text-sm text-muted-foreground">
                  Document must be signed after approval
                </p>
              </div>
              <Switch
                id="requires-signature"
                checked={requiresSignature}
                onCheckedChange={setRequiresSignature}
                data-testid="switch-requires-signature"
              />
            </div>
            {requiresSignature && (
              <div>
                <Label htmlFor="required-signatures">Number of Required Signatures</Label>
                <Input
                  id="required-signatures"
                  type="number"
                  min={1}
                  max={10}
                  value={requiredSignatures}
                  onChange={(e) => setRequiredSignatures(parseInt(e.target.value) || 1)}
                  data-testid="input-required-signatures"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateDraft} disabled={createMutation.isPending} data-testid="button-confirm-create">
              {createMutation.isPending ? "Creating..." : "Create Draft"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Draft</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedDraft?.title}"? This action cannot be undone and will remove all versions, comments, and signatures.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteDraft} disabled={deleteMutation.isPending} data-testid="button-confirm-delete">
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DraftsPageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-40" />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-6 flex-1" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-8" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
