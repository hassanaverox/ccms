/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Advanced Draft Editor Page
 * 
 * Enterprise-grade document editor with:
 * - TipTap rich text editor with comprehensive formatting
 * - Font size, font family, text color, highlight color
 * - Tables, links, subscript/superscript
 * - Export to Word (.docx) and PDF
 * - Real-time collaboration panel (always visible)
 * - Version history with restore
 * - Threaded comments
 * - Approval workflow with signatures
 * - Zoom controls and print functionality
 * 
 * @module pages/draft-editor
 * @author Averox Ltd Development Team
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { useEditor, EditorContent, NodeViewWrapper, NodeViewProps, ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import TipTapLink from "@tiptap/extension-link";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import { Node, mergeAttributes } from "@tiptap/core";
import { GripVertical } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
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
  Check,
  X,
  Share2,
  Copy,
  Download,
  FileType,
  Printer,
  ZoomIn,
  ZoomOut,
  Type,
  Palette,
  LinkIcon,
  Unlink,
  Table as TableIcon,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Quote,
  Code,
  Heading1,
  Heading2,
  Heading3,
  ChevronDown,
  Minus,
  Plus,
  RotateCcw,
  UserCheck,
  UserPlus,
  Edit3,
  Eye as EyeIcon
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";
import { saveAs } from "file-saver";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// React component for signature placeholder with drag handle
const SignaturePlaceholderComponent = ({ node, selected, deleteNode }: NodeViewProps) => {
  return (
    <NodeViewWrapper className="signature-placeholder-wrapper">
      <div 
        className={cn(
          "signature-placeholder-box",
          selected && "signature-placeholder-selected"
        )}
        data-signature-placeholder=""
        data-testid={`signature-placeholder-${node.attrs.signatoryId}`}
      >
        <div 
          className="signature-drag-handle" 
          data-drag-handle=""
          contentEditable={false}
        >
          <GripVertical className="h-4 w-4" />
        </div>
        <div className="signature-placeholder-inner">
          <span className="signature-placeholder-icon">X</span>
          <span className="signature-placeholder-text">
            {node.attrs.signatoryName || 'Signatory'}
          </span>
        </div>
      </div>
    </NodeViewWrapper>
  );
};

// Custom TipTap extension for signature placeholder box
// Using ReactNodeViewRenderer for proper drag-and-drop support
const SignaturePlaceholder = Node.create({
  name: 'signaturePlaceholder',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      signatoryId: { default: null },
      signatoryName: { default: 'Signatory' },
      signatureId: { default: null },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-signature-placeholder]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-signature-placeholder': '',
        'class': 'signature-placeholder-box',
        'contenteditable': 'false',
      }),
      [
        'div',
        { class: 'signature-placeholder-inner' },
        [
          'span',
          { class: 'signature-placeholder-icon' },
          'X',
        ],
        [
          'span',
          { class: 'signature-placeholder-text' },
          HTMLAttributes.signatoryName || 'Signatory',
        ],
      ],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SignaturePlaceholderComponent);
  },

  addKeyboardShortcuts() {
    return {
      'Backspace': ({ editor }) => {
        // Only handle if a signature placeholder is selected
        if (editor.isActive('signaturePlaceholder')) {
          return editor.commands.deleteSelection();
        }
        return false; // Let other handlers process the key
      },
      'Delete': ({ editor }) => {
        // Only handle if a signature placeholder is selected
        if (editor.isActive('signaturePlaceholder')) {
          return editor.commands.deleteSelection();
        }
        return false; // Let other handlers process the key
      },
    };
  },

  addCommands() {
    return {
      insertSignaturePlaceholder: (attrs: { signatoryId: string; signatoryName: string; signatureId: string }) => ({ commands }: { commands: any }) => {
        return commands.insertContent({
          type: this.name,
          attrs,
        });
      },
    };
  },
});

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

const fontFamilies = [
  { value: "Inter", label: "Inter" },
  { value: "Arial", label: "Arial" },
  { value: "Times New Roman", label: "Times New Roman" },
  { value: "Georgia", label: "Georgia" },
  { value: "Courier New", label: "Courier New" },
  { value: "Verdana", label: "Verdana" },
  { value: "Roboto", label: "Roboto" },
];

const fontSizes = [
  { value: "10px", label: "10" },
  { value: "12px", label: "12" },
  { value: "14px", label: "14" },
  { value: "16px", label: "16" },
  { value: "18px", label: "18" },
  { value: "20px", label: "20" },
  { value: "24px", label: "24" },
  { value: "28px", label: "28" },
  { value: "32px", label: "32" },
  { value: "36px", label: "36" },
  { value: "48px", label: "48" },
];

const textColors = [
  "#000000", "#374151", "#6B7280", "#DC2626", "#EA580C", "#D97706", 
  "#65A30D", "#16A34A", "#0D9488", "#0284C7", "#2563EB", "#7C3AED", "#DB2777"
];

const highlightColors = [
  "#FEF08A", "#FDE68A", "#FED7AA", "#FECACA", "#E9D5FF", "#BFDBFE", "#A7F3D0", "#D1FAE5"
];

const FontSizeExtension = TextStyle.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      fontSize: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.fontSize,
        renderHTML: (attributes: Record<string, string>) => {
          if (!attributes.fontSize) return {};
          return { style: `font-size: ${attributes.fontSize}` };
        },
      },
    };
  },
});

export default function DraftEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<"history" | "comments">("history");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [zoom, setZoom] = useState(100);
  const [showCollabPanel, setShowCollabPanel] = useState(true);
  
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [signDialogOpen, setSignDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [signatoryDialogOpen, setSignatoryDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [newComment, setNewComment] = useState("");
  const [changeNotes, setChangeNotes] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  
  // Invite collaborator state
  const [selectedUserId, setSelectedUserId] = useState("");
  const [collabCanEdit, setCollabCanEdit] = useState(false);
  const [collabCanApprove, setCollabCanApprove] = useState(false);
  const [collabCanSign, setCollabCanSign] = useState(false);
  
  // Signatory state
  const [signatoryType, setSignatoryType] = useState<"internal" | "external">("internal");
  const [selectedSignatoryId, setSelectedSignatoryId] = useState("");
  const [externalSignatoryName, setExternalSignatoryName] = useState("");
  const [externalSignatoryEmail, setExternalSignatoryEmail] = useState("");

  const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
  const [signatureType, setSignatureType] = useState<"drawn" | "typed">("drawn");
  const [typedSignature, setTypedSignature] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  const { data: draft, isLoading, refetch } = useQuery<DraftFull>({
    queryKey: ["/api/drafts", id],
    enabled: !!id,
  });

  // Fetch users for collaborator/signatory selection
  interface UserOption {
    id: string;
    fullName: string;
    email: string;
  }
  const { data: usersData } = useQuery<UserOption[]>({
    queryKey: ["/api/users"],
  });

  const currentVersion = draft?.versions?.[0];
  const canEdit = draft?.status === "draft" || draft?.status === "rejected";
  const canSubmit = draft?.status === "draft" || draft?.status === "rejected";
  const canApprove = draft?.status === "submitted" || draft?.status === "under_review";
  const canSign = draft?.status === "approved" && draft?.requiresSignature;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline.configure({
        HTMLAttributes: {},
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing your document..." }),
      Highlight.configure({ multicolor: true }),
      FontSizeExtension,
      Color,
      FontFamily,
      Subscript,
      Superscript,
      TipTapLink.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-primary underline cursor-pointer",
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: "border-collapse border border-border",
        },
      }),
      TableRow,
      TableHeader.configure({
        HTMLAttributes: {
          class: "border border-border bg-muted p-2 font-bold",
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: "border border-border p-2",
        },
      }),
      SignaturePlaceholder,
    ],
    content: currentVersion?.content || "",
    editable: canEdit,
    onUpdate: () => {
      if (canEdit) {
        setSaveStatus("unsaved");
      }
    },
  });

  useEffect(() => {
    if (editor && currentVersion?.content && editor.getHTML() !== currentVersion.content) {
      editor.commands.setContent(currentVersion.content);
    }
  }, [currentVersion?.content, editor]);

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
    mutationFn: async () => apiRequest("POST", `/api/drafts/${id}/submit`),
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
    mutationFn: async () => apiRequest("POST", `/api/drafts/${id}/approve`),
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
    mutationFn: async () => apiRequest("POST", `/api/drafts/${id}/reject`, { reason: rejectionReason }),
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
    mutationFn: async (content: string) => apiRequest("POST", `/api/drafts/${id}/comments`, { content }),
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
    mutationFn: async (commentId: string) => apiRequest("PUT", `/api/drafts/${id}/comments/${commentId}/resolve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      toast({ title: "Comment resolved" });
    },
  });

  const shareMutation = useMutation({
    mutationFn: async () => apiRequest("POST", `/api/drafts/${id}/share`, { isPublic: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      toast({ title: "Share link created" });
    },
  });

  // Add collaborator mutation
  const addCollaboratorMutation = useMutation({
    mutationFn: async (data: { userIds: string[]; canComment?: boolean; canEdit: boolean; canApprove: boolean; canSign: boolean }) => 
      apiRequest("POST", `/api/drafts/${id}/collaborators`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setInviteDialogOpen(false);
      setSelectedUserId("");
      setCollabCanEdit(false);
      setCollabCanApprove(false);
      setCollabCanSign(false);
      toast({ title: "Collaborator Added", description: "User has been added to this draft." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add collaborator.", variant: "destructive" });
    },
  });

  // Remove collaborator mutation
  const removeCollaboratorMutation = useMutation({
    mutationFn: async (collabId: string) => 
      apiRequest("DELETE", `/api/drafts/${id}/collaborators/${collabId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      toast({ title: "Collaborator Removed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to remove collaborator.", variant: "destructive" });
    },
  });

  // Add signatory mutation
  const addSignatoryMutation = useMutation({
    mutationFn: async (data: { userId?: string; externalEmail?: string; externalName?: string }) => 
      apiRequest("POST", `/api/drafts/${id}/signatories`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts", id] });
      setSignatoryDialogOpen(false);
      setSelectedSignatoryId("");
      setExternalSignatoryName("");
      setExternalSignatoryEmail("");
      setSignatoryType("internal");
      toast({ title: "Signatory Added", description: "Signatory has been added to this draft." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add signatory.", variant: "destructive" });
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

  const setFontSize = (size: string) => {
    editor?.chain().focus().setMark('textStyle', { fontSize: size }).run();
  };

  const setFontFamily_ = (font: string) => {
    editor?.chain().focus().setFontFamily(font).run();
  };

  const setTextColor = (color: string) => {
    editor?.chain().focus().setColor(color).run();
  };

  const setHighlightColor = (color: string) => {
    editor?.chain().focus().setHighlight({ color }).run();
  };

  const insertLink = () => {
    if (!linkUrl) return;
    editor?.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    setLinkDialogOpen(false);
    setLinkUrl("");
  };

  const removeLink = () => {
    editor?.chain().focus().unsetLink().run();
  };

  const insertTable = () => {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const insertSignaturePlaceholder = (signatory: { id: string; name: string; email?: string }) => {
    if (!editor) return;
    const signatureId = `sig-${signatory.id}-${Date.now()}`;
    // Insert custom signature placeholder node
    editor.chain().focus().insertContent({
      type: 'signaturePlaceholder',
      attrs: {
        signatoryId: signatory.id,
        signatoryName: signatory.name,
        signatureId: signatureId,
      },
    }).run();
  };
  
  // Get all signatories (collaborators with canSign permission)
  const getSignatories = () => {
    const signatories: { id: string; name: string; email?: string }[] = [];
    
    // Signatories are collaborators with canSign: true
    draft?.collaborators?.forEach((collab: any) => {
      if (collab.canSign) {
        signatories.push({
          id: collab.userId || collab.id,
          name: collab.user?.fullName || "Unknown",
          email: collab.user?.email
        });
      }
    });
    
    return signatories;
  };

  const parseHtmlToDocx = (html: string): Paragraph[] => {
    const paragraphs: Paragraph[] = [];
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const processNode = (node: Node): TextRun[] => {
      const runs: TextRun[] = [];
      
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        if (text.trim()) {
          runs.push(new TextRun(text));
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element;
        const tagName = element.tagName.toLowerCase();
        
        if (tagName === 'br') {
          runs.push(new TextRun({ text: '', break: 1 }));
        } else {
          const childRuns: TextRun[] = [];
          element.childNodes.forEach(child => {
            childRuns.push(...processNode(child));
          });
          
          childRuns.forEach(run => {
            const options: any = { text: (run as any).text || '' };
            
            if (tagName === 'strong' || tagName === 'b') options.bold = true;
            if (tagName === 'em' || tagName === 'i') options.italics = true;
            if (tagName === 'u') options.underline = {};
            if (tagName === 's' || tagName === 'strike') options.strike = true;
            if (tagName === 'sub') options.subScript = true;
            if (tagName === 'sup') options.superScript = true;
            if (tagName === 'code') options.font = { name: 'Courier New' };
            
            const style = element.getAttribute('style');
            if (style) {
              const colorMatch = style.match(/color:\s*([^;]+)/);
              if (colorMatch) options.color = colorMatch[1].replace('#', '');
              const fontSizeMatch = style.match(/font-size:\s*(\d+)px/);
              if (fontSizeMatch) options.size = parseInt(fontSizeMatch[1]) * 2;
            }
            
            runs.push(new TextRun(options));
          });
        }
      }
      
      return runs;
    };
    
    const processBlock = (element: Element): void => {
      const tagName = element.tagName.toLowerCase();
      
      if (tagName === 'h1') {
        paragraphs.push(new Paragraph({
          children: processNode(element),
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 200 },
        }));
      } else if (tagName === 'h2') {
        paragraphs.push(new Paragraph({
          children: processNode(element),
          heading: HeadingLevel.HEADING_2,
          spacing: { after: 200 },
        }));
      } else if (tagName === 'h3') {
        paragraphs.push(new Paragraph({
          children: processNode(element),
          heading: HeadingLevel.HEADING_3,
          spacing: { after: 200 },
        }));
      } else if (tagName === 'p') {
        const style = element.getAttribute('style');
        let alignment: typeof AlignmentType[keyof typeof AlignmentType] = AlignmentType.LEFT;
        if (style?.includes('text-align: center')) alignment = AlignmentType.CENTER;
        if (style?.includes('text-align: right')) alignment = AlignmentType.RIGHT;
        if (style?.includes('text-align: justify')) alignment = AlignmentType.JUSTIFIED;
        
        paragraphs.push(new Paragraph({
          children: processNode(element),
          alignment,
          spacing: { after: 200 },
        }));
      } else if (tagName === 'ul' || tagName === 'ol') {
        element.querySelectorAll('li').forEach((li, index) => {
          paragraphs.push(new Paragraph({
            children: processNode(li),
            bullet: tagName === 'ul' ? { level: 0 } : undefined,
            numbering: tagName === 'ol' ? { reference: 'default-numbering', level: 0 } : undefined,
            spacing: { after: 100 },
          }));
        });
      } else if (tagName === 'blockquote') {
        paragraphs.push(new Paragraph({
          children: processNode(element),
          indent: { left: 720 },
          spacing: { after: 200 },
        }));
      } else {
        element.childNodes.forEach(child => {
          if (child.nodeType === Node.ELEMENT_NODE) {
            processBlock(child as Element);
          }
        });
      }
    };
    
    doc.body.childNodes.forEach(child => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        processBlock(child as Element);
      }
    });
    
    return paragraphs;
  };

  const exportToWord = async () => {
    if (!draft || !editor) return;
    
    const htmlContent = editor.getHTML();
    const contentParagraphs = parseHtmlToDocx(htmlContent);
    
    const doc = new Document({
      numbering: {
        config: [{
          reference: 'default-numbering',
          levels: [{
            level: 0,
            format: 'decimal',
            text: '%1.',
            alignment: AlignmentType.START,
          }],
        }],
      },
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            text: draft.title,
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Document Type: ', bold: true }),
              new TextRun(draft.documentType),
            ],
            spacing: { after: 100 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Status: ', bold: true }),
              new TextRun(statusConfig[draft.status].label),
            ],
            spacing: { after: 100 },
          }),
          new Paragraph({
            children: [
              new TextRun({ text: 'Created: ', bold: true }),
              new TextRun(formatDate(draft.createdAt)),
            ],
            spacing: { after: 400 },
          }),
          ...contentParagraphs,
        ],
      }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `${draft.title.replace(/\s+/g, '_')}.docx`);
    toast({ title: "Exported", description: "Document exported to Word format with formatting preserved." });
  };

  const exportToPdf = async () => {
    if (!editorRef.current || !draft) return;
    
    const canvas = await html2canvas(editorRef.current, {
      scale: 2,
      useCORS: true,
      logging: false,
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgWidth = 210;
    const pageHeight = 295;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(`${draft.title.replace(/\s+/g, '_')}.pdf`);
    toast({ title: "Exported", description: "Document exported to PDF format." });
  };

  const handlePrint = () => {
    window.print();
  };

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

  const restoreVersion = (version: DraftVersion) => {
    if (!editor) return;
    editor.commands.setContent(version.content);
    setSaveStatus("unsaved");
    toast({ title: "Version restored", description: `Restored to version ${version.versionNumber}. Save to keep changes.` });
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
    <div className="flex h-[calc(100vh-64px)] print:h-auto">
      <div className="flex-1 flex flex-col overflow-hidden print:overflow-visible">
        {/* Header Bar */}
        <div className="border-b p-3 flex items-center justify-between bg-background print:hidden">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/drafts")} data-testid="button-back">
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
                Submit
              </Button>
            )}
            
            {canApprove && (
              <>
                <Button variant="outline" onClick={() => setApproveDialogOpen(true)} data-testid="button-approve" className="text-green-600 border-green-600">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Approve
                </Button>
                <Button variant="outline" onClick={() => setRejectDialogOpen(true)} data-testid="button-reject" className="text-red-600 border-red-600">
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </>
            )}
            
            {canSign && (
              <Button onClick={() => setSignDialogOpen(true)} data-testid="button-sign">
                <FileSignature className="h-4 w-4 mr-2" />
                Sign
              </Button>
            )}

            {/* Export Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" data-testid="button-export">
                  <Download className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportToWord} data-testid="menu-export-word">
                  <FileType className="h-4 w-4 mr-2" />
                  Export to Word (.docx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToPdf} data-testid="menu-export-pdf">
                  <FileText className="h-4 w-4 mr-2" />
                  Export to PDF
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handlePrint} data-testid="menu-print">
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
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
                <DropdownMenuItem onClick={() => setShowCollabPanel(!showCollabPanel)}>
                  <Users className="h-4 w-4 mr-2" />
                  {showCollabPanel ? "Hide" : "Show"} Collaboration Panel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Enhanced Toolbar */}
        {canEdit && editor && (
          <div className="border-b p-2 flex items-center gap-1 flex-wrap bg-muted/30 print:hidden">
            {/* Undo/Redo */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} data-testid="button-undo">
                  <Undo className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Undo</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} data-testid="button-redo">
                  <Redo className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Redo</TooltipContent>
            </Tooltip>
            
            <Separator orientation="vertical" className="mx-1 h-6" />

            {/* Font Family */}
            <Select onValueChange={setFontFamily_} data-testid="select-font-family">
              <SelectTrigger className="w-[130px] h-8">
                <SelectValue placeholder="Font" />
              </SelectTrigger>
              <SelectContent>
                {fontFamilies.map(font => (
                  <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                    {font.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Font Size */}
            <Select onValueChange={setFontSize} data-testid="select-font-size">
              <SelectTrigger className="w-[70px] h-8">
                <SelectValue placeholder="Size" />
              </SelectTrigger>
              <SelectContent>
                {fontSizes.map(size => (
                  <SelectItem key={size.value} value={size.value}>
                    {size.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Heading Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1" data-testid="button-heading">
                  <Type className="h-4 w-4" />
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => editor.chain().focus().setParagraph().run()}>
                  <Type className="h-4 w-4 mr-2" />
                  Normal Text
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
                  <Heading1 className="h-4 w-4 mr-2" />
                  Heading 1
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
                  <Heading2 className="h-4 w-4 mr-2" />
                  Heading 2
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
                  <Heading3 className="h-4 w-4 mr-2" />
                  Heading 3
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Separator orientation="vertical" className="mx-1 h-6" />
            
            {/* Basic Formatting */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive("bold") ? "bg-muted" : ""} data-testid="button-bold">
                  <Bold className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Bold (Ctrl+B)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive("italic") ? "bg-muted" : ""} data-testid="button-italic">
                  <Italic className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Italic (Ctrl+I)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive("underline") ? "bg-muted" : ""} data-testid="button-underline">
                  <UnderlineIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Underline (Ctrl+U)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleStrike().run()} className={editor.isActive("strike") ? "bg-muted" : ""} data-testid="button-strike">
                  <Strikethrough className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Strikethrough</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleSubscript().run()} className={editor.isActive("subscript") ? "bg-muted" : ""} data-testid="button-subscript">
                  <SubscriptIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Subscript</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleSuperscript().run()} className={editor.isActive("superscript") ? "bg-muted" : ""} data-testid="button-superscript">
                  <SuperscriptIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Superscript</TooltipContent>
            </Tooltip>

            <Separator orientation="vertical" className="mx-1 h-6" />

            {/* Text Color */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" data-testid="button-text-color">
                  <div className="flex flex-col items-center">
                    <Type className="h-4 w-4" />
                    <div className="h-0.5 w-4 bg-current mt-0.5" />
                  </div>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2">
                <div className="grid grid-cols-7 gap-1">
                  {textColors.map(color => (
                    <button
                      key={color}
                      className="h-6 w-6 rounded border hover-elevate"
                      style={{ backgroundColor: color }}
                      onClick={() => setTextColor(color)}
                      data-testid={`button-color-${color}`}
                    />
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Highlight Color */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className={editor.isActive("highlight") ? "bg-muted" : ""} data-testid="button-highlight">
                  <Highlighter className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2">
                <div className="grid grid-cols-4 gap-1">
                  {highlightColors.map(color => (
                    <button
                      key={color}
                      className="h-6 w-6 rounded border hover-elevate"
                      style={{ backgroundColor: color }}
                      onClick={() => setHighlightColor(color)}
                      data-testid={`button-highlight-${color}`}
                    />
                  ))}
                </div>
                <Button variant="ghost" size="sm" className="w-full mt-2" onClick={() => editor.chain().focus().unsetHighlight().run()}>
                  Remove Highlight
                </Button>
              </PopoverContent>
            </Popover>
            
            <Separator orientation="vertical" className="mx-1 h-6" />
            
            {/* Lists */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive("bulletList") ? "bg-muted" : ""} data-testid="button-bullet-list">
                  <List className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Bullet List</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive("orderedList") ? "bg-muted" : ""} data-testid="button-ordered-list">
                  <ListOrdered className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Numbered List</TooltipContent>
            </Tooltip>

            {/* Blockquote & Code */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={editor.isActive("blockquote") ? "bg-muted" : ""} data-testid="button-blockquote">
                  <Quote className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Block Quote</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().toggleCode().run()} className={editor.isActive("code") ? "bg-muted" : ""} data-testid="button-code">
                  <Code className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Inline Code</TooltipContent>
            </Tooltip>
            
            <Separator orientation="vertical" className="mx-1 h-6" />
            
            {/* Alignment */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("left").run()} className={editor.isActive({ textAlign: "left" }) ? "bg-muted" : ""} data-testid="button-align-left">
                  <AlignLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Align Left</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("center").run()} className={editor.isActive({ textAlign: "center" }) ? "bg-muted" : ""} data-testid="button-align-center">
                  <AlignCenter className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Align Center</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("right").run()} className={editor.isActive({ textAlign: "right" }) ? "bg-muted" : ""} data-testid="button-align-right">
                  <AlignRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Align Right</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => editor.chain().focus().setTextAlign("justify").run()} className={editor.isActive({ textAlign: "justify" }) ? "bg-muted" : ""} data-testid="button-align-justify">
                  <AlignJustify className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Justify</TooltipContent>
            </Tooltip>

            <Separator orientation="vertical" className="mx-1 h-6" />

            {/* Link */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setLinkDialogOpen(true)} className={editor.isActive("link") ? "bg-muted" : ""} data-testid="button-link">
                  <LinkIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Insert Link</TooltipContent>
            </Tooltip>
            {editor.isActive("link") && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={removeLink} data-testid="button-unlink">
                    <Unlink className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Remove Link</TooltipContent>
              </Tooltip>
            )}

            {/* Table */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={insertTable} data-testid="button-table">
                  <TableIcon className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Insert Table</TooltipContent>
            </Tooltip>

            <Separator orientation="vertical" className="mx-1 h-6" />

            {/* Signature Placeholder Dropdown */}
            {draft?.requiresSignature && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="gap-1"
                    data-testid="button-insert-signature"
                  >
                    <FileSignature className="h-4 w-4" />
                    <span className="text-xs">eSign</span>
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {getSignatories().length > 0 ? (
                    <>
                      <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                        Insert signature field for:
                      </div>
                      <DropdownMenuSeparator />
                      {getSignatories().map((signatory) => (
                        <DropdownMenuItem
                          key={signatory.id}
                          onClick={() => insertSignaturePlaceholder(signatory)}
                          data-testid={`menu-signatory-${signatory.id}`}
                        >
                          <FileSignature className="h-4 w-4 mr-2" />
                          <div className="flex flex-col">
                            <span className="text-sm">{signatory.name}</span>
                            {signatory.email && (
                              <span className="text-xs text-muted-foreground">{signatory.email}</span>
                            )}
                          </div>
                        </DropdownMenuItem>
                      ))}
                    </>
                  ) : (
                    <div className="px-2 py-3 text-sm text-muted-foreground text-center">
                      <p>No signatories added yet.</p>
                      <p className="text-xs mt-1">Add signatories in the Signatures panel first.</p>
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <div className="flex-1" />

            {/* Zoom Controls */}
            <div className="flex items-center gap-1 border rounded-md px-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom(Math.max(50, zoom - 10))} data-testid="button-zoom-out">
                <ZoomOut className="h-3 w-3" />
              </Button>
              <span className="text-xs w-10 text-center">{zoom}%</span>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom(Math.min(200, zoom + 10))} data-testid="button-zoom-in">
                <ZoomIn className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom(100)} data-testid="button-zoom-reset">
                <RotateCcw className="h-3 w-3" />
              </Button>
            </div>
          </div>
        )}

        {/* Main Content Area with Optional Collab Panel */}
        <div className="flex-1 flex overflow-hidden">
          {/* Editor Content */}
          <div className="flex-1 overflow-auto p-6 bg-muted/20 print:bg-white print:p-0">
            <div 
              ref={editorRef}
              className="max-w-4xl mx-auto bg-background rounded-lg border shadow-sm p-8 min-h-[600px] print:border-0 print:shadow-none print:max-w-none"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            >
              {draft.rejectionReason && draft.status === "rejected" && (
                <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-md print:hidden">
                  <p className="text-sm font-medium text-destructive">Rejection Reason:</p>
                  <p className="text-sm text-destructive/80">{draft.rejectionReason}</p>
                </div>
              )}
              <EditorContent 
                editor={editor} 
                className="prose prose-sm max-w-none dark:prose-invert min-h-[500px] focus:outline-none [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:bg-muted"
              />
            </div>
          </div>

          {/* Collaboration Panel - Always Visible */}
          {showCollabPanel && (
            <div className="w-72 border-l bg-background flex flex-col print:hidden">
              <div className="p-3 border-b bg-muted/30">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Collaboration
                  </h3>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowCollabPanel(false)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <ScrollArea className="flex-1">
                {/* Team Members */}
                <div className="p-3 border-b">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <Users className="h-3 w-3" />
                      Team ({(draft.collaborators?.length || 0) + 1})
                    </h4>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-xs"
                      onClick={() => setInviteDialogOpen(true)}
                      data-testid="button-invite-collaborator"
                    >
                      <UserPlus className="h-3 w-3 mr-1" />
                      Invite
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {/* Creator */}
                    {draft.creator && (
                      <div className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                            {draft.creator.fullName?.charAt(0) || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{draft.creator.fullName}</p>
                          <p className="text-xs text-muted-foreground">Owner</p>
                        </div>
                        <div className="h-2 w-2 rounded-full bg-green-500" title="Online" />
                      </div>
                    )}
                    {draft.collaborators?.map((collab) => (
                      <div key={collab.id} className="flex items-center gap-2 p-2 rounded-md hover-elevate group">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-xs">
                            {collab.user?.fullName?.charAt(0) || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{collab.user?.fullName}</p>
                          <div className="flex gap-1 flex-wrap">
                            {collab.canEdit && <Badge variant="secondary" className="text-[10px] px-1 py-0"><Edit3 className="h-2 w-2 mr-0.5" />Edit</Badge>}
                            {collab.canApprove && <Badge variant="secondary" className="text-[10px] px-1 py-0"><UserCheck className="h-2 w-2 mr-0.5" />Approve</Badge>}
                            {collab.canSign && <Badge variant="secondary" className="text-[10px] px-1 py-0"><PenLine className="h-2 w-2 mr-0.5" />Sign</Badge>}
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeCollaboratorMutation.mutate(collab.id)}
                          data-testid={`button-remove-collaborator-${collab.id}`}
                        >
                          <X className="h-3 w-3 text-muted-foreground" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Approval Status */}
                <div className="p-3 border-b">
                  <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                    <CheckCircle className="h-3 w-3" />
                    Approval Status
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Status</span>
                      <Badge className={cn(statusInfo.color, "text-white")}>{statusInfo.label}</Badge>
                    </div>
                    {draft.submittedAt && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Submitted</span>
                        <span>{formatDate(draft.submittedAt)}</span>
                      </div>
                    )}
                    {draft.approvedAt && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Approved</span>
                        <span className="text-green-600">{formatDate(draft.approvedAt)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Signatures */}
                {draft.requiresSignature && (
                  <div className="p-3 border-b">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <FileSignature className="h-3 w-3" />
                        Signatures ({draft.signatureCount}/{draft.requiredSignatures})
                      </h4>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 text-xs"
                        onClick={() => setSignatoryDialogOpen(true)}
                        data-testid="button-add-signatory"
                      >
                        <UserPlus className="h-3 w-3 mr-1" />
                        Add
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {draft.signatures?.map((sig) => (
                        <div key={sig.id} className="flex items-center gap-2 p-2 rounded-md bg-green-500/10 border border-green-500/20">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-xs bg-green-500 text-white">
                              {sig.signer?.fullName?.charAt(0) || sig.signerName?.charAt(0) || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{sig.signer?.fullName || sig.signerName}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(sig.signedAt)}</p>
                          </div>
                          <Check className="h-4 w-4 text-green-500" />
                        </div>
                      ))}
                      {draft.signatureCount < draft.requiredSignatures && (
                        <p className="text-xs text-muted-foreground">
                          {draft.requiredSignatures - draft.signatureCount} more signature(s) required
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Comments Preview */}
                <div className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      <MessageSquare className="h-3 w-3" />
                      Comments ({draft.comments?.filter(c => c.status === "active").length || 0})
                    </h4>
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => { setActiveTab("comments"); setSidebarOpen(true); }}>
                      View All
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {draft.comments?.slice(0, 3).map((comment) => (
                      <div key={comment.id} className={cn("p-2 rounded-md border text-xs", comment.status === "resolved" && "opacity-60")}>
                        <div className="flex items-center gap-1 mb-1">
                          <span className="font-medium">{comment.author?.fullName}</span>
                          {comment.status === "resolved" && <Check className="h-3 w-3 text-green-500" />}
                        </div>
                        <p className="text-muted-foreground line-clamp-2">{comment.content}</p>
                      </div>
                    ))}
                    {(!draft.comments || draft.comments.length === 0) && (
                      <p className="text-xs text-muted-foreground">No comments yet</p>
                    )}
                  </div>
                </div>
              </ScrollArea>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-2 flex items-center justify-between text-sm text-muted-foreground bg-background print:hidden">
          <div className="flex items-center gap-4">
            <span>Version {currentVersion?.versionNumber || 1}</span>
            <span>{currentVersion?.wordCount || 0} words</span>
            <span>Zoom: {zoom}%</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => { setActiveTab("history"); setSidebarOpen(true); }}>
              <History className="h-4 w-4 mr-1" />
              History ({draft.versions?.length || 0})
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setActiveTab("comments"); setSidebarOpen(true); }}>
              <MessageSquare className="h-4 w-4 mr-1" />
              Comments ({draft.comments?.filter(c => c.status === "active").length || 0})
            </Button>
            {!showCollabPanel && (
              <Button variant="ghost" size="sm" onClick={() => setShowCollabPanel(true)}>
                <Users className="h-4 w-4 mr-1" />
                Show Team
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Sheet for History & Comments */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent className="w-[400px] sm:w-[500px]">
          <SheetHeader>
            <SheetTitle>Document Details</SheetTitle>
          </SheetHeader>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="mt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="history">Version History</TabsTrigger>
              <TabsTrigger value="comments">Comments</TabsTrigger>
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
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{formatDate(version.createdAt)}</span>
                            {version.id !== draft.currentVersionId && canEdit && (
                              <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => restoreVersion(version)}>
                                <RotateCcw className="h-3 w-3 mr-1" />
                                Restore
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{version.wordCount} words</p>
                        {version.changeNotes && (
                          <p className="text-sm mt-2 text-muted-foreground italic">"{version.changeNotes}"</p>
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
                            {comment.status === "active" && (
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
                className="text-2xl h-20 text-center"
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

      {/* Link Dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert Link</DialogTitle>
            <DialogDescription>
              Enter the URL for the link.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="https://example.com"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkDialogOpen(false)}>Cancel</Button>
            <Button onClick={insertLink} disabled={!linkUrl}>
              Insert Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite Collaborator Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Invite Collaborator</DialogTitle>
            <DialogDescription>
              Select a user to add as a collaborator and assign their permissions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select User</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger data-testid="select-collaborator-user">
                  <SelectValue placeholder="Choose a user..." />
                </SelectTrigger>
                <SelectContent>
                  {usersData?.filter(u => 
                    u.id !== draft?.createdBy && 
                    !draft?.collaborators?.some(c => c.userId === u.id)
                  ).map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.fullName} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-3">
              <Label>Permissions</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="canEdit" 
                    checked={collabCanEdit} 
                    onCheckedChange={(c) => setCollabCanEdit(!!c)}
                    data-testid="checkbox-can-edit"
                  />
                  <label htmlFor="canEdit" className="text-sm flex items-center gap-2">
                    <Edit3 className="h-3 w-3" /> Can Edit
                    <span className="text-muted-foreground text-xs">- Can modify document content</span>
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="canApprove" 
                    checked={collabCanApprove} 
                    onCheckedChange={(c) => setCollabCanApprove(!!c)}
                    data-testid="checkbox-can-approve"
                  />
                  <label htmlFor="canApprove" className="text-sm flex items-center gap-2">
                    <UserCheck className="h-3 w-3" /> Can Approve
                    <span className="text-muted-foreground text-xs">- Can approve/reject document</span>
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="canSign" 
                    checked={collabCanSign} 
                    onCheckedChange={(c) => setCollabCanSign(!!c)}
                    data-testid="checkbox-can-sign"
                  />
                  <label htmlFor="canSign" className="text-sm flex items-center gap-2">
                    <PenLine className="h-3 w-3" /> Can Sign
                    <span className="text-muted-foreground text-xs">- Can sign the document</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={() => addCollaboratorMutation.mutate({
                userIds: [selectedUserId],
                canComment: true,
                canEdit: collabCanEdit,
                canApprove: collabCanApprove,
                canSign: collabCanSign,
              })} 
              disabled={!selectedUserId || addCollaboratorMutation.isPending}
              data-testid="button-add-collaborator"
            >
              {addCollaboratorMutation.isPending ? "Adding..." : "Add Collaborator"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Signatory Dialog */}
      <Dialog open={signatoryDialogOpen} onOpenChange={setSignatoryDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Signatory</DialogTitle>
            <DialogDescription>
              Add a signatory to this document. Internal users will sign within the system. 
              External signatories will receive an email request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <RadioGroup 
              value={signatoryType} 
              onValueChange={(v) => setSignatoryType(v as "internal" | "external")}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="internal" id="internal" />
                <Label htmlFor="internal">System User</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="external" id="external" />
                <Label htmlFor="external">External (via Email)</Label>
              </div>
            </RadioGroup>
            
            {signatoryType === "internal" ? (
              <div className="space-y-2">
                <Label>Select User</Label>
                <Select value={selectedSignatoryId} onValueChange={setSelectedSignatoryId}>
                  <SelectTrigger data-testid="select-signatory-user">
                    <SelectValue placeholder="Choose a user..." />
                  </SelectTrigger>
                  <SelectContent>
                    {usersData?.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.fullName} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input 
                    placeholder="John Smith"
                    value={externalSignatoryName}
                    onChange={(e) => setExternalSignatoryName(e.target.value)}
                    data-testid="input-external-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input 
                    type="email"
                    placeholder="john.smith@example.com"
                    value={externalSignatoryEmail}
                    onChange={(e) => setExternalSignatoryEmail(e.target.value)}
                    data-testid="input-external-email"
                  />
                  <p className="text-xs text-muted-foreground">
                    An email will be sent to this address with a link to sign the document.
                  </p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSignatoryDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={() => {
                if (signatoryType === "internal") {
                  addSignatoryMutation.mutate({ userId: selectedSignatoryId });
                } else {
                  addSignatoryMutation.mutate({ 
                    externalName: externalSignatoryName, 
                    externalEmail: externalSignatoryEmail 
                  });
                }
              }} 
              disabled={
                addSignatoryMutation.isPending || 
                (signatoryType === "internal" ? !selectedSignatoryId : (!externalSignatoryName || !externalSignatoryEmail))
              }
              data-testid="button-add-signatory"
            >
              {addSignatoryMutation.isPending ? "Adding..." : "Add Signatory"}
            </Button>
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
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
              <Skeleton key={i} className="h-8 w-8" />
            ))}
          </div>
        </div>
        <div className="flex-1 flex">
          <div className="flex-1 p-6">
            <Skeleton className="max-w-4xl mx-auto h-full rounded-lg" />
          </div>
          <div className="w-72 border-l p-4">
            <Skeleton className="h-6 w-32 mb-4" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
