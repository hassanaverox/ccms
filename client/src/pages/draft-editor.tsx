/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Draft Editor Page
 * 
 * Full-featured document editor with:
 * - TipTap rich text editor (Word-like experience)
 * - Real-time collaboration indicators
 * - Version history sidebar
 * - Comments panel with threading
 * - Approval workflow actions
 * - Digital signature modal
 * 
 * @module pages/draft-editor
 * @author Averox Ltd Development Team
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { useEditor, EditorContent, BubbleMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  ArrowLeft,
  Save,
  Send,
  CheckCircle,
  XCircle,
  FileSignature,
  History,
  MessageSquare,
  Users,
  MoreVertical,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Highlighter,
  Undo,
  Redo,
  FileText,
  Clock,
  PenLine,
  Eye,
  Edit,
  Plus,
  Trash2,
  Check,
  X,
  Share2,
  Copy,
  ExternalLink
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type DraftStatus = "draft" | "submitted" | "under_review" | "approved" | "rejected" | "signed" | "finalized";

interface DraftVersion {
  id: string;
  draftId: string;
  versionNumber: number;
  content: string;
  plainText: string;
  wordCount: number;
  changeNotes: string | null;
  createdBy: string;
  createdAt: string;
}

interface DraftComment {
  id: string;
  draftId: string;
  versionId: string | null;
  parentId: string | null;
  content: string;
  status: string;
  authorId: string;
  createdAt: string;
  resolvedAt: string | null;
  author?: { id: string; fullName: string };
}

interface DraftCollaborator {
  id: string;
  draftId: string;
  userId: string;
  role: string;
  canComment: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canSign: boolean;
  user?: { id: string; fullName: string; email: string };
}

interface DraftSignature {
  id: string;
  draftId: string;
  signerId: string;
  signerName: string;
  signatureType: string;
  signedAt: string;
  signer?: { id: string; fullName: string };
}

interface DraftFull {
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
  submittedBy: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  rejectionReason: string | null;
  shareToken: string | null;
  isPublic: boolean;
  case?: { id: string; caseNumber: string; title: string } | null;
  creator?: { id: string; fullName: string; email: string } | null;
  versions: DraftVersion[];
  comments: DraftComment[];
  collaborators: DraftCollaborator[];
  signatures: DraftSignature[];
}

const statusConfig: Record<DraftStatus, { label: string; color: string; icon: typeof FileText }> = {
  draft: { label: "Draft", color: "bg-gray-500", icon: FileText },
  submitted: { label: "Submitted", color: "bg-blue-500", icon: Send },
  under_review: { label: "Under Review", color: "bg-yellow-500", icon: Clock },
  approved: { label: "Approved", color: "bg-green-500", icon: CheckCircle },
  rejected: { label: "Rejected", color: "bg-red-500", icon: XCircle },
  signed: { label: "Signed", color: "bg-green-600", icon: PenLine },
  finalized: { label: "Finalized", color: "bg-green-700", icon: CheckCircle },
};

export default function DraftEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"history" | "comments" | "collaborators">("history");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  
  // Dialogs
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [signDialogOpen, setSignDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [newComment, setNewComment] = useState("");
  const [changeNotes, setChangeNotes] = useState("");

  // Signature state
  const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
  const [signatureType, setSignatureType] = useState<"drawn" | "typed">("drawn");
  const [typedSignature, setTypedSignature] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  const { data: draft, isLoading, refetch } = useQuery<DraftFull>({
    queryKey: ["/api/drafts", id],
    enabled: !!id,
  });

  const currentVersion = draft?.versions?.[0];
  const canEdit = draft?.status === "draft" || draft?.status === "rejected";
  const canSubmit = draft?.status === "draft" || draft?.status === "rejected";
  const canApprove = draft?.status === "submitted" || draft?.status === "under_review";
  const canSign = draft?.status === "approved" && draft?.requiresSignature;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing your document..." }),
      Highlight,
    ],
    content: currentVersion?.content || "",
    editable: canEdit,
    onUpdate: () => {
      if (canEdit) {
        setSaveStatus("unsaved");
      }
    },
  });

  // Update editor content when draft loads
  useEffect(() => {
    if (editor && currentVersion?.content && editor.getHTML() !== currentVersion.content) {
      editor.commands.setContent(currentVersion.content);
    }
  }, [currentVersion?.content, editor]);

  // Update editable state
  useEffect(() => {
    if (editor) {
      editor.setEditable(canEdit);
    }
  }, [canEdit, editor]);

  const saveVersionMutation = useMutation({
    mutationFn: async (data: { content: string; changeNotes?: string }) => {
      return apiRequest("POST", `/api/drafts/${id}/versions`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setSaveStatus("saved");
      setLastSaved(new Date());
      setChangeNotes("");
      toast({ title: "Saved", description: "Your changes have been saved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save changes.", variant: "destructive" });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/drafts/${id}/submit`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setSubmitDialogOpen(false);
      toast({ title: "Submitted", description: "Draft has been submitted for approval." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to submit draft.", variant: "destructive" });
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/drafts/${id}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setApproveDialogOpen(false);
      toast({ title: "Approved", description: "Draft has been approved." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to approve draft.", variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/drafts/${id}/reject`, { reason: rejectionReason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setRejectDialogOpen(false);
      setRejectionReason("");
      toast({ title: "Rejected", description: "Draft has been rejected." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reject draft.", variant: "destructive" });
    },
  });

  const signMutation = useMutation({
    mutationFn: async () => {
      const data = signatureType === "drawn" ? signatureData : typedSignature;
      return apiRequest("POST", `/api/drafts/${id}/sign`, {
        signatureType,
        signatureData: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setSignDialogOpen(false);
      clearSignature();
      toast({ title: "Signed", description: "Your signature has been added." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to sign document.", variant: "destructive" });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest("POST", `/api/drafts/${id}/comments`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setNewComment("");
      toast({ title: "Comment added" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add comment.", variant: "destructive" });
    },
  });

  const resolveCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      return apiRequest("PUT", `/api/drafts/${id}/comments/${commentId}/resolve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      toast({ title: "Comment resolved" });
    },
  });

  const shareMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/drafts/${id}/share`, { isPublic: true });
    },
    onSuccess: (data: { shareToken: string; shareUrl: string }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      toast({ title: "Share link created" });
    },
  });

  const handleSave = () => {
    if (!editor) return;
    setSaveStatus("saving");
    saveVersionMutation.mutate({
      content: editor.getHTML(),
      changeNotes: changeNotes || undefined,
    });
  };

  // Signature canvas handlers
  const startDrawing = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    
    setIsDrawing(true);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ("touches" in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ("touches" in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
  }, []);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ("touches" in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ("touches" in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#000";
    ctx.lineTo(x, y);
    ctx.stroke();
  }, [isDrawing]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
    const canvas = signatureCanvasRef.current;
    if (canvas) {
      setSignatureData(canvas.toDataURL());
    }
  }, []);

  const clearSignature = useCallback(() => {
    const canvas = signatureCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setSignatureData(null);
    setTypedSignature("");
  }, []);

  const copyShareLink = () => {
    if (draft?.shareToken) {
      const url = `${window.location.origin}/drafts/shared/${draft.shareToken}`;
      navigator.clipboard.writeText(url);
      toast({ title: "Link copied to clipboard" });
    }
  };

  if (isLoading) {
    return <DraftEditorSkeleton />;
  }

  if (!draft) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[400px]">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">Draft not found</h3>
        <p className="text-muted-foreground">The draft you're looking for doesn't exist.</p>
        <Button className="mt-4" onClick={() => setLocation("/drafts")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Drafts
        </Button>
      </div>
    );
  }

  const statusInfo = statusConfig[draft.status];
  const StatusIcon = statusInfo.icon;

  return (
    <div className="flex h-[calc(100vh-64px)]">
      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="border-b p-4 flex items-center justify-between bg-background">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/drafts")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold">{draft.title}</h1>
                <Badge variant="outline" className={cn("gap-1", statusInfo.color, "text-white")}>
                  <StatusIcon className="h-3 w-3" />
                  {statusInfo.label}
                </Badge>
              </div>
              {draft.case && (
                <Link href={`/cases/${draft.case.id}`}>
                  <span className="text-sm text-muted-foreground hover:text-primary">
                    {draft.case.caseNumber} - {draft.case.title}
                  </span>
                </Link>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {saveStatus === "saving" && "Saving..."}
              {saveStatus === "saved" && lastSaved && `Saved ${formatDate(lastSaved.toISOString())}`}
              {saveStatus === "unsaved" && "Unsaved changes"}
            </span>
            
            {canEdit && (
              <Button onClick={handleSave} disabled={saveVersionMutation.isPending || saveStatus === "saved"} data-testid="button-save">
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            )}
            
            {canSubmit && (
              <Button variant="outline" onClick={() => setSubmitDialogOpen(true)} data-testid="button-submit">
                <Send className="h-4 w-4 mr-2" />
                Submit for Approval
              </Button>
            )}
            
            {canApprove && (
              <>
                <Button variant="outline" onClick={() => setApproveDialogOpen(true)} data-testid="button-approve">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Approve
                </Button>
                <Button variant="outline" onClick={() => setRejectDialogOpen(true)} data-testid="button-reject">
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </>
            )}
            
            {canSign && (
              <Button onClick={() => setSignDialogOpen(true)} data-testid="button-sign">
                <FileSignature className="h-4 w-4 mr-2" />
                Sign Document
              </Button>
            )}
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setShareDialogOpen(true)}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSidebarOpen(true)}>
                  <History className="h-4 w-4 mr-2" />
                  View History
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Toolbar */}
        {canEdit && editor && (
          <div className="border-b p-2 flex items-center gap-1 flex-wrap bg-muted/30">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
                  <Undo className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Undo</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
                  <Redo className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Redo</TooltipContent>
            </Tooltip>
            
            <Separator orientation="vertical" className="mx-1 h-6" />
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive("bold") ? "bg-muted" : ""}>
                  <Bold className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Bold</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive("italic") ? "bg-muted" : ""}>
                  <Italic className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Italic</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive("underline") ? "bg-muted" : ""}>
                  <UnderlineIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Underline</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleStrike().run()} className={editor.isActive("strike") ? "bg-muted" : ""}>
                  <Strikethrough className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Strikethrough</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleHighlight().run()} className={editor.isActive("highlight") ? "bg-muted" : ""}>
                  <Highlighter className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Highlight</TooltipContent>
            </Tooltip>
            
            <Separator orientation="vertical" className="mx-1 h-6" />
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive("bulletList") ? "bg-muted" : ""}>
                  <List className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Bullet List</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive("orderedList") ? "bg-muted" : ""}>
                  <ListOrdered className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Numbered List</TooltipContent>
            </Tooltip>
            
            <Separator orientation="vertical" className="mx-1 h-6" />
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("left").run()} className={editor.isActive({ textAlign: "left" }) ? "bg-muted" : ""}>
                  <AlignLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Align Left</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("center").run()} className={editor.isActive({ textAlign: "center" }) ? "bg-muted" : ""}>
                  <AlignCenter className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Align Center</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("right").run()} className={editor.isActive({ textAlign: "right" }) ? "bg-muted" : ""}>
                  <AlignRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Align Right</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("justify").run()} className={editor.isActive({ textAlign: "justify" }) ? "bg-muted" : ""}>
                  <AlignJustify className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Justify</TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Editor Content */}
        <div className="flex-1 overflow-auto p-6 bg-muted/20">
          <div className="max-w-4xl mx-auto bg-background rounded-lg border shadow-sm p-8 min-h-[600px]">
            {draft.rejectionReason && draft.status === "rejected" && (
              <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-sm font-medium text-destructive">Rejection Reason:</p>
                <p className="text-sm text-destructive/80">{draft.rejectionReason}</p>
              </div>
            )}
            <EditorContent 
              editor={editor} 
              className="prose prose-sm max-w-none dark:prose-invert min-h-[500px] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer with word count */}
        <div className="border-t p-2 flex items-center justify-between text-sm text-muted-foreground bg-background">
          <div className="flex items-center gap-4">
            <span>Version {currentVersion?.versionNumber || 1}</span>
            <span>{currentVersion?.wordCount || 0} words</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => { setActiveTab("history"); setSidebarOpen(true); }}>
              <History className="h-4 w-4 mr-1" />
              History ({draft.versions?.length || 0})
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setActiveTab("comments"); setSidebarOpen(true); }}>
              <MessageSquare className="h-4 w-4 mr-1" />
              Comments ({draft.comments?.filter(c => c.status === "open").length || 0})
            </Button>
          </div>
        </div>
      </div>

      {/* Sidebar Sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent className="w-[400px] sm:w-[500px]">
          <SheetHeader>
            <SheetTitle>Document Details</SheetTitle>
          </SheetHeader>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="mt-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="history">History</TabsTrigger>
              <TabsTrigger value="comments">Comments</TabsTrigger>
              <TabsTrigger value="collaborators">Team</TabsTrigger>
            </TabsList>
            
            <TabsContent value="history" className="mt-4">
              <ScrollArea className="h-[calc(100vh-220px)]">
                <div className="space-y-3">
                  {draft.versions?.map((version) => (
                    <Card key={version.id} className={cn(version.id === draft.currentVersionId && "border-primary")}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium">Version {version.versionNumber}</span>
                            {version.id === draft.currentVersionId && (
                              <Badge variant="secondary" className="ml-2">Current</Badge>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground">{formatDate(version.createdAt)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{version.wordCount} words</p>
                        {version.changeNotes && (
                          <p className="text-sm mt-2">{version.changeNotes}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
            
            <TabsContent value="comments" className="mt-4">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={2}
                  />
                  <Button size="icon" onClick={() => newComment && addCommentMutation.mutate(newComment)} disabled={!newComment || addCommentMutation.isPending}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                <ScrollArea className="h-[calc(100vh-320px)]">
                  <div className="space-y-3">
                    {draft.comments?.map((comment) => (
                      <Card key={comment.id} className={cn(comment.status === "resolved" && "opacity-60")}>
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-xs">
                                  {comment.author?.fullName?.charAt(0) || "?"}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-medium">{comment.author?.fullName}</span>
                            </div>
                            {comment.status === "open" && (
                              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => resolveCommentMutation.mutate(comment.id)}>
                                <Check className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                          <p className="text-sm mt-2">{comment.content}</p>
                          <span className="text-xs text-muted-foreground">{formatDate(comment.createdAt)}</span>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </TabsContent>
            
            <TabsContent value="collaborators" className="mt-4">
              <ScrollArea className="h-[calc(100vh-220px)]">
                <div className="space-y-3">
                  {draft.collaborators?.map((collab) => (
                    <Card key={collab.id}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>
                                {collab.user?.fullName?.charAt(0) || "?"}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{collab.user?.fullName}</p>
                              <p className="text-xs text-muted-foreground">{collab.user?.email}</p>
                            </div>
                          </div>
                          <Badge variant="outline">{collab.role}</Badge>
                        </div>
                        <div className="flex gap-2 mt-2">
                          {collab.canEdit && <Badge variant="secondary" className="text-xs">Edit</Badge>}
                          {collab.canComment && <Badge variant="secondary" className="text-xs">Comment</Badge>}
                          {collab.canApprove && <Badge variant="secondary" className="text-xs">Approve</Badge>}
                          {collab.canSign && <Badge variant="secondary" className="text-xs">Sign</Badge>}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      {/* Submit Dialog */}
      <AlertDialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit for Approval</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to submit this draft for approval? You won't be able to edit it until it's approved or rejected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending}>
              {submitMutation.isPending ? "Submitting..." : "Submit"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Approve Dialog */}
      <AlertDialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve Draft</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to approve this draft? 
              {draft.requiresSignature && " It will then require signatures before finalization."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
              {approveMutation.isPending ? "Approving..." : "Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Draft</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this draft.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Reason for rejection..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => rejectMutation.mutate()} disabled={!rejectionReason || rejectMutation.isPending}>
              {rejectMutation.isPending ? "Rejecting..." : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sign Dialog */}
      <Dialog open={signDialogOpen} onOpenChange={setSignDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Sign Document</DialogTitle>
            <DialogDescription>
              Add your signature to this document.
            </DialogDescription>
          </DialogHeader>
          <Tabs value={signatureType} onValueChange={(v) => setSignatureType(v as typeof signatureType)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="drawn">Draw Signature</TabsTrigger>
              <TabsTrigger value="typed">Type Signature</TabsTrigger>
            </TabsList>
            <TabsContent value="drawn" className="mt-4">
              <div className="border rounded-md p-2 bg-white">
                <canvas
                  ref={signatureCanvasRef}
                  width={450}
                  height={150}
                  className="border border-dashed border-gray-300 rounded cursor-crosshair"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
              </div>
              <Button variant="ghost" size="sm" className="mt-2" onClick={clearSignature}>
                Clear
              </Button>
            </TabsContent>
            <TabsContent value="typed" className="mt-4">
              <Input
                placeholder="Type your full name as signature"
                value={typedSignature}
                onChange={(e) => setTypedSignature(e.target.value)}
                className="text-2xl font-signature h-20 text-center"
                style={{ fontFamily: "cursive" }}
              />
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSignDialogOpen(false); clearSignature(); }}>Cancel</Button>
            <Button 
              onClick={() => signMutation.mutate()} 
              disabled={signMutation.isPending || (signatureType === "drawn" ? !signatureData : !typedSignature)}
            >
              {signMutation.isPending ? "Signing..." : "Sign Document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Document</DialogTitle>
            <DialogDescription>
              Create a shareable link to this document.
            </DialogDescription>
          </DialogHeader>
          {draft.shareToken ? (
            <div className="flex items-center gap-2">
              <Input 
                readOnly 
                value={`${window.location.origin}/drafts/shared/${draft.shareToken}`}
              />
              <Button size="icon" onClick={copyShareLink}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button onClick={() => shareMutation.mutate()} disabled={shareMutation.isPending}>
              {shareMutation.isPending ? "Creating..." : "Create Share Link"}
            </Button>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShareDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DraftEditorSkeleton() {
  return (
    <div className="flex h-[calc(100vh-64px)]">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="h-8 w-8" />
            <div>
              <Skeleton className="h-6 w-64" />
              <Skeleton className="h-4 w-32 mt-1" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>
        <div className="border-b p-2">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-8 w-8" />
            ))}
          </div>
        </div>
        <div className="flex-1 p-6">
          <Skeleton className="max-w-4xl mx-auto h-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
