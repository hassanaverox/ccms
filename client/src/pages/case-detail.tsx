import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useAuth, formatPKRWithVisibility } from "@/lib/use-permissions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/status-badge";
import { HearingCard } from "@/components/hearing-card";
import { DocumentCard } from "@/components/document-card";
import { ObjectUploader } from "@/components/ObjectUploader";
import { CaseTimeline } from "@/components/case-timeline";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Edit,
  Calendar,
  Upload,
  FileText,
  User,
  Gavel,
  Building2,
  MapPin,
  Clock,
  Banknote,
  MessageSquare,
  Plus,
  MoreVertical,
  Loader2,
  UserPlus,
  History,
} from "lucide-react";
import { formatPKR, formatDate, getCourtTierLabel, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CaseWithDetails, Lawyer } from "@shared/schema";

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const [noteContent, setNoteContent] = useState("");
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
  const [isDocumentDialogOpen, setIsDocumentDialogOpen] = useState(false);
  const [isHearingDialogOpen, setIsHearingDialogOpen] = useState(false);
  const [deleteDocumentId, setDeleteDocumentId] = useState<string | null>(null);
  const [documentForm, setDocumentForm] = useState({
    title: "",
    category: "pleading",
    fileName: "",
    fileSize: 0,
    fileType: "",
    filePath: "",
  });
  const [hearingForm, setHearingForm] = useState({
    hearingDate: "",
    courtRoom: "",
    judgeName: "",
    purpose: "",
  });
  const [editHearingId, setEditHearingId] = useState<string | null>(null);
  const [isEditHearingDialogOpen, setIsEditHearingDialogOpen] = useState(false);
  const [editHearingForm, setEditHearingForm] = useState({
    hearingDate: "",
    courtRoom: "",
    judgeName: "",
    purpose: "",
    outcome: "",
    isCompleted: false,
  });
  const [hearingNotesId, setHearingNotesId] = useState<string | null>(null);
  const [isHearingNotesDialogOpen, setIsHearingNotesDialogOpen] = useState(false);
  const [hearingNotesContent, setHearingNotesContent] = useState("");
  const [isReassignDialogOpen, setIsReassignDialogOpen] = useState(false);
  const [reassignForm, setReassignForm] = useState({
    toLawyerId: "",
    reason: "",
    notes: "",
  });
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    description: "",
    amount: "",
    category: "legal_fees",
    expenseDate: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [isRecoveryDialogOpen, setIsRecoveryDialogOpen] = useState(false);
  const [recoveryForm, setRecoveryForm] = useState({
    recoveryType: "partial",
    amount: "",
    recoveryDate: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [isCollateralDialogOpen, setIsCollateralDialogOpen] = useState(false);
  const [collateralForm, setCollateralForm] = useState({
    type: "immovable_property",
    description: "",
    estimatedValue: "",
    currentValue: "",
    valuationDate: new Date().toISOString().split("T")[0],
    location: "",
    notes: "",
  });
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);
  const { toast } = useToast();
  const { getFieldVisibility } = useAuth();

  const { data: caseData, isLoading, refetch } = useQuery<CaseWithDetails>({
    queryKey: ["/api/cases", params.id],
  });

  const { data: lawyers = [] } = useQuery<Lawyer[]>({
    queryKey: ["/api/lawyers"],
  });

  const addNoteMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest("POST", `/api/cases/${params.id}/notes`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      toast({
        title: "Note added",
        description: "The note has been successfully added.",
      });
      setIsNoteDialogOpen(false);
      setNoteContent("");
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createDocumentMutation = useMutation({
    mutationFn: async (data: { title: string; category: string; fileName: string; fileSize?: number; fileType?: string; filePath?: string }) => {
      return apiRequest("POST", "/api/documents", {
        ...data,
        caseId: params.id,
        fileSize: data.fileSize || 0,
        fileType: data.fileType || "application/octet-stream",
        filePath: data.filePath || null,
        version: 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({
        title: "Document uploaded",
        description: "The document has been successfully added.",
      });
      setIsDocumentDialogOpen(false);
      setDocumentForm({ title: "", category: "pleading", fileName: "", fileSize: 0, fileType: "", filePath: "" });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload document. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: string) => {
      return apiRequest("DELETE", `/api/documents/${documentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({
        title: "Document deleted",
        description: "The document has been successfully removed.",
      });
      setDeleteDocumentId(null);
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete document. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createHearingMutation = useMutation({
    mutationFn: async (data: { hearingDate: string; courtRoom: string; judgeName: string; purpose: string }) => {
      return apiRequest("POST", "/api/hearings", {
        ...data,
        caseId: params.id,
        isCompleted: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/hearings"] });
      toast({
        title: "Hearing scheduled",
        description: "The hearing has been successfully added.",
      });
      setIsHearingDialogOpen(false);
      setHearingForm({ hearingDate: "", courtRoom: "", judgeName: "", purpose: "" });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to schedule hearing. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateHearingMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { hearingDate?: string; courtRoom?: string; judgeName?: string; purpose?: string; outcome?: string; isCompleted?: boolean } }) => {
      return apiRequest("PATCH", `/api/hearings/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/hearings"] });
      toast({
        title: "Hearing updated",
        description: "The hearing has been successfully updated.",
      });
      setIsEditHearingDialogOpen(false);
      setEditHearingId(null);
      setEditHearingForm({ hearingDate: "", courtRoom: "", judgeName: "", purpose: "", outcome: "", isCompleted: false });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update hearing. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateHearingNotesMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      return apiRequest("PATCH", `/api/hearings/${id}`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/hearings"] });
      toast({
        title: "Notes saved",
        description: "The hearing notes have been saved.",
      });
      setIsHearingNotesDialogOpen(false);
      setHearingNotesId(null);
      setHearingNotesContent("");
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save notes. Please try again.",
        variant: "destructive",
      });
    },
  });

  const reassignCaseMutation = useMutation({
    mutationFn: async (data: { toLawyerId: string; reason: string; notes?: string }) => {
      return apiRequest("POST", `/api/cases/${params.id}/reassign`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/lawyers"] });
      toast({
        title: "Case reassigned",
        description: "The case has been successfully reassigned to the new lawyer.",
      });
      setIsReassignDialogOpen(false);
      setReassignForm({ toLawyerId: "", reason: "", notes: "" });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reassign case. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createExpenseMutation = useMutation({
    mutationFn: async (data: { description: string; amount: string; category: string; expenseDate: string; notes?: string }) => {
      return apiRequest("POST", "/api/expenses", {
        ...data,
        caseId: params.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      toast({
        title: "Expense added",
        description: "The expense has been successfully recorded.",
      });
      setIsExpenseDialogOpen(false);
      setExpenseForm({ description: "", amount: "", category: "legal_fees", expenseDate: new Date().toISOString().split("T")[0], notes: "" });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createRecoveryMutation = useMutation({
    mutationFn: async (data: { recoveryType: string; amount: string; recoveryDate: string; notes?: string }) => {
      return apiRequest("POST", "/api/recoveries", {
        ...data,
        caseId: params.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      toast({
        title: "Recovery recorded",
        description: "The recovery has been successfully recorded.",
      });
      setIsRecoveryDialogOpen(false);
      setRecoveryForm({ recoveryType: "partial", amount: "", recoveryDate: new Date().toISOString().split("T")[0], notes: "" });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record recovery. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createCollateralMutation = useMutation({
    mutationFn: async (data: { type: string; description: string; estimatedValue: string; currentValue?: string; valuationDate: string; location?: string; notes?: string }) => {
      return apiRequest("POST", "/api/collaterals", {
        ...data,
        caseId: params.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      toast({
        title: "Collateral added",
        description: "The collateral has been successfully recorded.",
      });
      setIsCollateralDialogOpen(false);
      setCollateralForm({ type: "immovable_property", description: "", estimatedValue: "", currentValue: "", valuationDate: new Date().toISOString().split("T")[0], location: "", notes: "" });
      refetch();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add collateral. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleReassignCase = () => {
    if (!reassignForm.toLawyerId || !reassignForm.reason.trim()) {
      toast({
        title: "Error",
        description: "Please select a lawyer and provide a reason for reassignment.",
        variant: "destructive",
      });
      return;
    }
    reassignCaseMutation.mutate(reassignForm);
  };

  const handleAddNote = () => {
    if (!noteContent.trim()) {
      toast({
        title: "Error",
        description: "Note content is required.",
        variant: "destructive",
      });
      return;
    }
    addNoteMutation.mutate(noteContent);
  };

  const handleUploadDocument = () => {
    if (!documentForm.title.trim()) {
      toast({
        title: "Error",
        description: "Document title is required.",
        variant: "destructive",
      });
      return;
    }
    if (!documentForm.fileName) {
      toast({
        title: "Error",
        description: "Please upload a file first.",
        variant: "destructive",
      });
      return;
    }
    createDocumentMutation.mutate(documentForm);
  };

  const handleCreateHearing = () => {
    if (!hearingForm.hearingDate || !hearingForm.purpose.trim()) {
      toast({
        title: "Error",
        description: "Hearing date and purpose are required.",
        variant: "destructive",
      });
      return;
    }
    createHearingMutation.mutate(hearingForm);
  };

  const handleOpenEditHearing = (hearing: any) => {
    setEditHearingId(hearing.id);
    const dateStr = new Date(hearing.hearingDate).toISOString().slice(0, 16);
    setEditHearingForm({
      hearingDate: dateStr,
      courtRoom: hearing.courtRoom || "",
      judgeName: hearing.judgeName || "",
      purpose: hearing.purpose || "",
      outcome: hearing.outcome || "",
      isCompleted: hearing.isCompleted || false,
    });
    setIsEditHearingDialogOpen(true);
  };

  const handleUpdateHearing = () => {
    if (!editHearingId) return;
    updateHearingMutation.mutate({
      id: editHearingId,
      data: editHearingForm,
    });
  };

  const handleOpenHearingNotes = (hearing: any) => {
    setHearingNotesId(hearing.id);
    setHearingNotesContent(hearing.notes || "");
    setIsHearingNotesDialogOpen(true);
  };

  const handleSaveHearingNotes = () => {
    if (!hearingNotesId) return;
    updateHearingNotesMutation.mutate({
      id: hearingNotesId,
      notes: hearingNotesContent,
    });
  };

  const handleAddExpense = () => {
    if (!expenseForm.description.trim() || !expenseForm.amount) {
      toast({
        title: "Error",
        description: "Description and amount are required.",
        variant: "destructive",
      });
      return;
    }
    createExpenseMutation.mutate(expenseForm);
  };

  const handleAddRecovery = () => {
    if (!recoveryForm.amount) {
      toast({
        title: "Error",
        description: "Recovery amount is required.",
        variant: "destructive",
      });
      return;
    }
    createRecoveryMutation.mutate(recoveryForm);
  };

  const handleAddCollateral = () => {
    if (!collateralForm.description || !collateralForm.estimatedValue) {
      toast({
        title: "Error",
        description: "Description and estimated value are required.",
        variant: "destructive",
      });
      return;
    }
    createCollateralMutation.mutate(collateralForm);
  };

  const handleViewDocument = (doc: any) => {
    if (doc.filePath) {
      window.open(doc.filePath, "_blank");
    } else {
      toast({
        title: "Document Preview",
        description: `No file uploaded for "${doc.title}". Please upload a file first.`,
      });
    }
  };

  const handleDownloadDocument = (doc: any) => {
    if (doc.filePath) {
      const link = document.createElement("a");
      link.href = doc.filePath;
      link.download = doc.fileName || "document";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      toast({
        title: "Download",
        description: `No file uploaded for "${doc.title}". Please upload a file first.`,
      });
    }
  };

  if (isLoading || !caseData) {
    return <CaseDetailSkeleton />;
  }

  const currentCase = caseData;

  const timelineEvents = [
    ...(currentCase.hearings?.map(h => ({
      id: h.id,
      type: "hearing" as const,
      title: h.purpose || "Hearing",
      description: h.outcome || undefined,
      date: h.hearingDate,
    })) || []),
    ...(currentCase.documents?.map(d => ({
      id: d.id,
      type: "document" as const,
      title: `${d.title} uploaded`,
      description: d.category,
      date: d.uploadedAt || new Date(),
    })) || []),
    ...(currentCase.notes?.map(n => ({
      id: n.id,
      type: "note" as const,
      title: "Note added",
      description: n.content,
      date: n.createdAt || new Date(),
    })) || []),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const feePercentage = currentCase.lawyerFee && currentCase.lawyerFeePaid 
    ? (parseFloat(currentCase.lawyerFeePaid as string) / parseFloat(currentCase.lawyerFee as string)) * 100 
    : 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4 flex-wrap">
        <Link href="/cases">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm text-muted-foreground">
              {currentCase.caseNumber}
            </span>
            <StatusBadge status={currentCase.status} />
            <StatusBadge status={currentCase.priority || "medium"} type="priority" />
            <StatusBadge status={currentCase.litigationStatus} type="litigation" />
          </div>
          <h1 className="text-2xl font-semibold mt-1">{currentCase.title}</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/cases/${params.id}/edit`}>
            <Button variant="outline" data-testid="button-edit-case">
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
          <Button variant="outline" onClick={() => setIsReassignDialogOpen(true)} data-testid="button-reassign-case">
            <UserPlus className="h-4 w-4 mr-2" />
            Reassign
          </Button>
          <Button data-testid="button-schedule-hearing">
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Hearing
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="overview">
            <TabsList className="w-full justify-start flex-wrap gap-1">
              <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
              <TabsTrigger value="hearings" data-testid="tab-hearings">Hearings</TabsTrigger>
              <TabsTrigger value="documents" data-testid="tab-documents">Documents</TabsTrigger>
              <TabsTrigger value="collateral" data-testid="tab-collateral">Collateral</TabsTrigger>
              <TabsTrigger value="financials" data-testid="tab-financials">Financials</TabsTrigger>
              <TabsTrigger value="history" data-testid="tab-history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Case Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {currentCase.description || "No description provided."}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                  <CardTitle className="text-lg">Parties Involved</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {currentCase.parties?.map((party) => (
                    <div key={party.id} className="flex items-start gap-3 p-3 rounded-md bg-muted/50" data-testid={`party-${party.id}`}>
                      <div className="p-2 rounded-md bg-background">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium">{party.name}</p>
                          <Badge variant="outline" className="text-xs capitalize">
                            {party.role}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground mt-1 space-y-0.5">
                          {party.cnic && <p>CNIC: {party.cnic}</p>}
                          {party.phone && <p>Phone: {party.phone}</p>}
                          {party.address && <p className="truncate">{party.address}</p>}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                  <CardTitle className="text-lg">Case Notes</CardTitle>
                  <Dialog open={isNoteDialogOpen} onOpenChange={setIsNoteDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" data-testid="button-add-note">
                        <Plus className="h-4 w-4 mr-1" />
                        Add Note
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Case Note</DialogTitle>
                        <DialogDescription>
                          Add a note or observation for this case
                        </DialogDescription>
                      </DialogHeader>
                      <Textarea
                        placeholder="Enter your note..."
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        className="min-h-32"
                        data-testid="input-note-content"
                      />
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsNoteDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleAddNote} 
                          disabled={addNoteMutation.isPending}
                          data-testid="button-save-note"
                        >
                          {addNoteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                          Save Note
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentCase.notes?.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No notes yet
                    </p>
                  ) : (
                    currentCase.notes?.map((note) => (
                      <div key={note.id} className="p-3 rounded-md bg-muted/50" data-testid={`note-${note.id}`}>
                        <p className="text-sm">{note.content}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatDate(note.createdAt)}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="hearings" className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Hearing Schedule</h3>
                <Dialog open={isHearingDialogOpen} onOpenChange={setIsHearingDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-hearing">
                      <Plus className="h-4 w-4 mr-1" />
                      Add Hearing
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Schedule Hearing</DialogTitle>
                      <DialogDescription>
                        Add a new hearing to this case
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="hearing-date">Hearing Date *</Label>
                        <Input
                          id="hearing-date"
                          type="datetime-local"
                          value={hearingForm.hearingDate}
                          onChange={(e) => setHearingForm({ ...hearingForm, hearingDate: e.target.value })}
                          data-testid="input-hearing-date"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="hearing-purpose">Purpose *</Label>
                        <Input
                          id="hearing-purpose"
                          placeholder="e.g., Arguments on interim relief"
                          value={hearingForm.purpose}
                          onChange={(e) => setHearingForm({ ...hearingForm, purpose: e.target.value })}
                          data-testid="input-hearing-purpose"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="hearing-courtroom">Court Room</Label>
                          <Input
                            id="hearing-courtroom"
                            placeholder="e.g., Court Room 5"
                            value={hearingForm.courtRoom}
                            onChange={(e) => setHearingForm({ ...hearingForm, courtRoom: e.target.value })}
                            data-testid="input-hearing-courtroom"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="hearing-judge">Judge Name</Label>
                          <Input
                            id="hearing-judge"
                            placeholder="e.g., Justice Rashid Ahmed"
                            value={hearingForm.judgeName}
                            onChange={(e) => setHearingForm({ ...hearingForm, judgeName: e.target.value })}
                            data-testid="input-hearing-judge"
                          />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsHearingDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        onClick={handleCreateHearing}
                        disabled={createHearingMutation.isPending}
                        data-testid="button-save-hearing"
                      >
                        {createHearingMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Schedule
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="space-y-3">
                {currentCase.hearings?.map((hearing) => (
                  <HearingCard
                    key={hearing.id}
                    hearing={{ ...hearing, case: currentCase }}
                    onEdit={() => handleOpenEditHearing(hearing)}
                    onAddNotes={() => handleOpenHearingNotes(hearing)}
                  />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="documents" className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Case Documents</h3>
                <Dialog open={isDocumentDialogOpen} onOpenChange={setIsDocumentDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-upload-document">
                      <Upload className="h-4 w-4 mr-1" />
                      Upload
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Upload Document</DialogTitle>
                      <DialogDescription>
                        Add a new document to this case
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="doc-title">Document Title *</Label>
                        <Input
                          id="doc-title"
                          placeholder="e.g., Written Statement"
                          value={documentForm.title}
                          onChange={(e) => setDocumentForm({ ...documentForm, title: e.target.value })}
                          data-testid="input-document-title"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Upload File</Label>
                        <ObjectUploader
                          maxNumberOfFiles={1}
                          maxFileSize={20971520}
                          onGetUploadParameters={async (file) => {
                            const res = await fetch("/api/object-storage/presigned-upload", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                name: file.name,
                                size: file.size,
                                contentType: file.type,
                              }),
                            });
                            const data = await res.json();
                            return { method: "PUT" as const, url: data.uploadURL };
                          }}
                          onComplete={(result) => {
                            if (result.successful && result.successful.length > 0) {
                              const uploadedFile = result.successful[0];
                              const meta = uploadedFile.response?.body as any;
                              setDocumentForm(prev => ({
                                ...prev,
                                fileName: uploadedFile.name || "",
                                fileSize: uploadedFile.size || 0,
                                fileType: uploadedFile.type || "application/octet-stream",
                                filePath: meta?.objectPath || `/documents/${uploadedFile.name}`,
                              }));
                              toast({
                                title: "File uploaded",
                                description: `"${uploadedFile.name}" uploaded successfully.`,
                              });
                            }
                          }}
                          buttonClassName="w-full"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          {documentForm.fileName ? documentForm.fileName : "Select File to Upload"}
                        </ObjectUploader>
                        {documentForm.fileName && (
                          <p className="text-sm text-muted-foreground">
                            Selected: {documentForm.fileName} ({(documentForm.fileSize / 1024).toFixed(1)} KB)
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="doc-category">Category</Label>
                        <Select
                          value={documentForm.category}
                          onValueChange={(value) => setDocumentForm({ ...documentForm, category: value })}
                        >
                          <SelectTrigger data-testid="select-document-category">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pleading">Pleading</SelectItem>
                            <SelectItem value="evidence">Evidence</SelectItem>
                            <SelectItem value="order">Order</SelectItem>
                            <SelectItem value="judgment">Judgment</SelectItem>
                            <SelectItem value="correspondence">Correspondence</SelectItem>
                            <SelectItem value="miscellaneous">Miscellaneous</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsDocumentDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        onClick={handleUploadDocument}
                        disabled={createDocumentMutation.isPending}
                        data-testid="button-save-document"
                      >
                        {createDocumentMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Upload
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentCase.documents?.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    onView={() => handleViewDocument(doc)}
                    onDownload={() => handleDownloadDocument(doc)}
                    onDelete={() => setDeleteDocumentId(doc.id)}
                  />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="collateral" className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Securities & Collateral</h3>
                <Button size="sm" variant="outline" onClick={() => setIsCollateralDialogOpen(true)} data-testid="button-add-collateral">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Collateral
                </Button>
              </div>
              {currentCase.collaterals && currentCase.collaterals.length > 0 ? (
                <div className="space-y-3">
                  {currentCase.collaterals.map((collateral) => (
                    <Card key={collateral.id} data-testid={`collateral-${collateral.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">{collateral.description}</p>
                            <Badge variant="outline" className="mt-1">
                              {collateral.type?.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-primary">{formatPKR(collateral.currentValue || collateral.estimatedValue)}</p>
                            {collateral.valuationDate && (
                              <p className="text-xs text-muted-foreground">
                                Valued: {formatDate(collateral.valuationDate)}
                              </p>
                            )}
                          </div>
                        </div>
                        {collateral.location && (
                          <p className="text-sm text-muted-foreground mt-2 flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {collateral.location}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <p className="text-muted-foreground">No collateral records yet</p>
                    <p className="text-sm text-muted-foreground mt-1">Add securities and collateral associated with this case</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="financials" className="mt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {getFieldVisibility("cases", "claimAmount") !== "hidden" && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-muted-foreground">Claim Amount</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-semibold">
                        {formatPKRWithVisibility(
                          parseFloat(currentCase.claimAmount as string) || 0,
                          getFieldVisibility("cases", "claimAmount")
                        )}
                      </p>
                    </CardContent>
                  </Card>
                )}
                {getFieldVisibility("cases", "outstandingPrincipal") !== "hidden" && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-muted-foreground">Outstanding Principal</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-2xl font-semibold">
                        {formatPKRWithVisibility(
                          parseFloat((currentCase.outstandingPrincipal || currentCase.claimAmount) as string) || 0,
                          getFieldVisibility("cases", "outstandingPrincipal")
                        )}
                      </p>
                    </CardContent>
                  </Card>
                )}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Accrued Markup</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">{formatPKR(currentCase.accruedMarkup || "0")}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Recovered</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold text-green-600">{formatPKR(currentCase.recoveredAmount || "0")}</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {getFieldVisibility("cases", "lawyerFee") !== "hidden" && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Gavel className="h-5 w-5" />
                        Lawyer Fees
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-3xl font-semibold">
                        {formatPKRWithVisibility(
                          parseFloat(currentCase.lawyerFee as string) || 0,
                          getFieldVisibility("cases", "lawyerFee")
                        )}
                      </p>
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Paid</span>
                          <span>
                            {formatPKRWithVisibility(
                              parseFloat(currentCase.lawyerFeePaid as string) || 0,
                              getFieldVisibility("cases", "lawyerFeePaid")
                            )}
                          </span>
                        </div>
                        {getFieldVisibility("cases", "lawyerFee") === "visible" && (
                          <>
                            <div className="h-2 bg-muted rounded-full mt-2 overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${feePercentage}%` }}
                              />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {feePercentage.toFixed(0)}% paid
                            </p>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Banknote className="h-5 w-5" />
                      Litigation Budget
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold">{formatPKR(currentCase.litigationBudget || "0")}</p>
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Spent</span>
                        <span>{formatPKR(currentCase.totalExpenses || "0")}</span>
                      </div>
                      {parseFloat(currentCase.litigationBudget as string || "0") > 0 && (
                        <>
                          <div className="h-2 bg-muted rounded-full mt-2 overflow-hidden">
                            <div 
                              className="h-full bg-orange-500 rounded-full transition-all"
                              style={{ width: `${Math.min(100, (parseFloat(currentCase.totalExpenses as string || "0") / parseFloat(currentCase.litigationBudget as string || "1")) * 100)}%` }}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {((parseFloat(currentCase.totalExpenses as string || "0") / parseFloat(currentCase.litigationBudget as string || "1")) * 100).toFixed(0)}% utilized
                          </p>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">Expenses</CardTitle>
                  <Button size="sm" variant="outline" onClick={() => setIsExpenseDialogOpen(true)} data-testid="button-add-expense">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Expense
                  </Button>
                </CardHeader>
                <CardContent>
                  {currentCase.expenses && currentCase.expenses.length > 0 ? (
                    <div className="space-y-2">
                      {currentCase.expenses.map((expense) => (
                        <div key={expense.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50" data-testid={`expense-${expense.id}`}>
                          <div>
                            <p className="font-medium">{expense.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {expense.category?.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                              </Badge>
                              <span className="text-xs text-muted-foreground">{formatDate(expense.expenseDate)}</span>
                            </div>
                          </div>
                          <p className="font-semibold">{formatPKR(expense.amount)}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">No expenses recorded yet</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">Recoveries</CardTitle>
                  <Button size="sm" variant="outline" onClick={() => setIsRecoveryDialogOpen(true)} data-testid="button-add-recovery">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Recovery
                  </Button>
                </CardHeader>
                <CardContent>
                  {currentCase.recoveries && currentCase.recoveries.length > 0 ? (
                    <div className="space-y-2">
                      {currentCase.recoveries.map((recovery) => (
                        <div key={recovery.id} className="flex items-center justify-between p-3 rounded-md bg-green-50 dark:bg-green-950/20" data-testid={`recovery-${recovery.id}`}>
                          <div>
                            <p className="font-medium">{recovery.recoveryType}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(recovery.recoveryDate)}</p>
                          </div>
                          <p className="font-semibold text-green-600">+{formatPKR(recovery.amount)}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">No recoveries recorded yet</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Case Timeline</CardTitle>
                  <CardDescription>Complete history of case activities</CardDescription>
                </CardHeader>
                <CardContent>
                  <CaseTimeline events={timelineEvents} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Court Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Court</p>
                <p className="font-medium">
                  {getCourtTierLabel(currentCase.court?.tier || "")}
                  {currentCase.court?.city && `, ${currentCase.court.city}`}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Presiding Judge</p>
                <p className="font-medium">{currentCase.judgeName || "-"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground">Filing Date</p>
                <p className="font-medium">{formatDate(currentCase.filingDate)}</p>
              </div>
              {currentCase.nextHearingDate && (
                <div>
                  <p className="text-sm text-muted-foreground">Next Hearing</p>
                  <p className="font-medium text-primary">{formatDate(currentCase.nextHearingDate)}</p>
                  {currentCase.hearings && currentCase.hearings.length > 0 && currentCase.hearings[0]?.courtRoom && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Court Room: {currentCase.hearings[0].courtRoom}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Gavel className="h-5 w-5" />
                Counsel Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Advocate</p>
                <p className="font-medium">{currentCase.lawyer?.name}</p>
              </div>
              {currentCase.lawyer?.firm && (
                <div>
                  <p className="text-sm text-muted-foreground">Firm</p>
                  <p className="font-medium">{currentCase.lawyer.firm}</p>
                </div>
              )}
              {currentCase.lawyer?.phone && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{currentCase.lawyer.phone}</p>
                </div>
              )}
              {currentCase.lawyer?.email && (
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium text-sm">{currentCase.lawyer.email}</p>
                </div>
              )}
              {currentCase.lawyer?.barCouncilId && (
                <div>
                  <p className="text-sm text-muted-foreground">Bar Council ID</p>
                  <p className="font-mono text-sm">{currentCase.lawyer.barCouncilId}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Hearings</span>
                <span className="font-medium">{currentCase.hearings?.length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Documents</span>
                <span className="font-medium">{currentCase.documents?.length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Case Age</span>
                <span className="font-medium">
                  {currentCase.filingDate 
                    ? Math.floor((Date.now() - new Date(currentCase.filingDate).getTime()) / (1000 * 60 * 60 * 24)) + " days"
                    : "-"
                  }
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={!!deleteDocumentId} onOpenChange={(open) => !open && setDeleteDocumentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this document? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDocumentId && deleteDocumentMutation.mutate(deleteDocumentId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteDocumentMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Hearing Dialog */}
      <Dialog open={isEditHearingDialogOpen} onOpenChange={setIsEditHearingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Hearing</DialogTitle>
            <DialogDescription>
              Update hearing details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-hearing-date">Date & Time</Label>
              <Input
                id="edit-hearing-date"
                type="datetime-local"
                value={editHearingForm.hearingDate}
                onChange={(e) => setEditHearingForm({ ...editHearingForm, hearingDate: e.target.value })}
                data-testid="input-edit-hearing-date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-hearing-purpose">Purpose</Label>
              <Input
                id="edit-hearing-purpose"
                placeholder="e.g., Arguments on preliminary objections"
                value={editHearingForm.purpose}
                onChange={(e) => setEditHearingForm({ ...editHearingForm, purpose: e.target.value })}
                data-testid="input-edit-hearing-purpose"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-hearing-courtroom">Court Room</Label>
                <Input
                  id="edit-hearing-courtroom"
                  placeholder="e.g., Court Room 5"
                  value={editHearingForm.courtRoom}
                  onChange={(e) => setEditHearingForm({ ...editHearingForm, courtRoom: e.target.value })}
                  data-testid="input-edit-hearing-courtroom"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-hearing-judge">Judge Name</Label>
                <Input
                  id="edit-hearing-judge"
                  placeholder="e.g., Justice Rashid Ahmed"
                  value={editHearingForm.judgeName}
                  onChange={(e) => setEditHearingForm({ ...editHearingForm, judgeName: e.target.value })}
                  data-testid="input-edit-hearing-judge"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-hearing-outcome">Outcome</Label>
              <Textarea
                id="edit-hearing-outcome"
                placeholder="Enter hearing outcome..."
                value={editHearingForm.outcome}
                onChange={(e) => setEditHearingForm({ ...editHearingForm, outcome: e.target.value })}
                data-testid="input-edit-hearing-outcome"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="edit-hearing-completed"
                checked={editHearingForm.isCompleted}
                onChange={(e) => setEditHearingForm({ ...editHearingForm, isCompleted: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300"
                data-testid="checkbox-hearing-completed"
              />
              <Label htmlFor="edit-hearing-completed">Mark as Completed</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditHearingDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleUpdateHearing}
              disabled={updateHearingMutation.isPending}
              data-testid="button-update-hearing"
            >
              {updateHearingMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hearing Notes Dialog */}
      <Dialog open={isHearingNotesDialogOpen} onOpenChange={setIsHearingNotesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hearing Notes</DialogTitle>
            <DialogDescription>
              Add or edit notes for this hearing
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="hearing-notes">Notes</Label>
              <Textarea
                id="hearing-notes"
                placeholder="Enter hearing notes, observations, or action items..."
                value={hearingNotesContent}
                onChange={(e) => setHearingNotesContent(e.target.value)}
                className="min-h-[150px]"
                data-testid="input-hearing-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsHearingNotesDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveHearingNotes}
              disabled={updateHearingNotesMutation.isPending}
              data-testid="button-save-hearing-notes"
            >
              {updateHearingNotesMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Notes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Case Reassignment Dialog */}
      <Dialog open={isReassignDialogOpen} onOpenChange={setIsReassignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reassign Case</DialogTitle>
            <DialogDescription>
              Transfer this case to a different lawyer. The current assignment and reason will be recorded in the case history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {currentCase?.lawyer && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">Currently assigned to:</p>
                <p className="font-medium">{currentCase.lawyer.name}</p>
                {currentCase.lawyer.firm && (
                  <p className="text-sm text-muted-foreground">{currentCase.lawyer.firm}</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="reassign-lawyer">Assign to New Lawyer *</Label>
              <Select
                value={reassignForm.toLawyerId}
                onValueChange={(value) => setReassignForm({ ...reassignForm, toLawyerId: value })}
              >
                <SelectTrigger data-testid="select-reassign-lawyer">
                  <SelectValue placeholder="Select a lawyer" />
                </SelectTrigger>
                <SelectContent>
                  {lawyers
                    .filter((l) => l.id !== currentCase?.lawyerId)
                    .map((lawyer) => (
                      <SelectItem key={lawyer.id} value={lawyer.id}>
                        {lawyer.name} {lawyer.firm ? `(${lawyer.firm})` : ""}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reassign-reason">Reason for Reassignment *</Label>
              <Select
                value={reassignForm.reason}
                onValueChange={(value) => setReassignForm({ ...reassignForm, reason: value })}
              >
                <SelectTrigger data-testid="select-reassign-reason">
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="workload_balancing">Workload Balancing</SelectItem>
                  <SelectItem value="specialization">Specialization Required</SelectItem>
                  <SelectItem value="conflict_of_interest">Conflict of Interest</SelectItem>
                  <SelectItem value="lawyer_unavailable">Lawyer Unavailable</SelectItem>
                  <SelectItem value="client_request">Client Request</SelectItem>
                  <SelectItem value="performance_issue">Performance Issue</SelectItem>
                  <SelectItem value="case_escalation">Case Escalation</SelectItem>
                  <SelectItem value="geographic_convenience">Geographic Convenience</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reassign-notes">Additional Notes</Label>
              <Textarea
                id="reassign-notes"
                placeholder="Enter any additional details about this reassignment..."
                value={reassignForm.notes}
                onChange={(e) => setReassignForm({ ...reassignForm, notes: e.target.value })}
                className="min-h-[80px]"
                data-testid="input-reassign-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReassignDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReassignCase}
              disabled={reassignCaseMutation.isPending}
              data-testid="button-confirm-reassign"
            >
              {reassignCaseMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Reassign Case
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Expense Dialog */}
      <Dialog open={isExpenseDialogOpen} onOpenChange={setIsExpenseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
            <DialogDescription>Record an expense for this case</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="expense-description">Description *</Label>
              <Input
                id="expense-description"
                placeholder="e.g., Court filing fees"
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                data-testid="input-expense-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="expense-amount">Amount (PKR) *</Label>
                <Input
                  id="expense-amount"
                  type="number"
                  placeholder="0"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  data-testid="input-expense-amount"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expense-date">Date</Label>
                <Input
                  id="expense-date"
                  type="date"
                  value={expenseForm.expenseDate}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                  data-testid="input-expense-date"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense-category">Category</Label>
              <Select
                value={expenseForm.category}
                onValueChange={(value) => setExpenseForm({ ...expenseForm, category: value })}
              >
                <SelectTrigger data-testid="select-expense-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="legal_fees">Legal Fees</SelectItem>
                  <SelectItem value="court_fees">Court Fees</SelectItem>
                  <SelectItem value="filing_fees">Filing Fees</SelectItem>
                  <SelectItem value="travel">Travel</SelectItem>
                  <SelectItem value="documentation">Documentation</SelectItem>
                  <SelectItem value="consultation">Consultation</SelectItem>
                  <SelectItem value="miscellaneous">Miscellaneous</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense-notes">Notes</Label>
              <Textarea
                id="expense-notes"
                placeholder="Additional details..."
                value={expenseForm.notes}
                onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                className="min-h-[60px]"
                data-testid="input-expense-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsExpenseDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddExpense}
              disabled={createExpenseMutation.isPending}
              data-testid="button-save-expense"
            >
              {createExpenseMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Expense
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Recovery Dialog */}
      <Dialog open={isRecoveryDialogOpen} onOpenChange={setIsRecoveryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Recovery</DialogTitle>
            <DialogDescription>Record a recovery amount for this case</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="recovery-type">Recovery Type</Label>
              <Select
                value={recoveryForm.recoveryType}
                onValueChange={(value) => setRecoveryForm({ ...recoveryForm, recoveryType: value })}
              >
                <SelectTrigger data-testid="select-recovery-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="partial">Partial Recovery</SelectItem>
                  <SelectItem value="full">Full Recovery</SelectItem>
                  <SelectItem value="settlement">Settlement</SelectItem>
                  <SelectItem value="execution">Execution</SelectItem>
                  <SelectItem value="collateral_sale">Collateral Sale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="recovery-amount">Amount (PKR) *</Label>
                <Input
                  id="recovery-amount"
                  type="number"
                  placeholder="0"
                  value={recoveryForm.amount}
                  onChange={(e) => setRecoveryForm({ ...recoveryForm, amount: e.target.value })}
                  data-testid="input-recovery-amount"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recovery-date">Date</Label>
                <Input
                  id="recovery-date"
                  type="date"
                  value={recoveryForm.recoveryDate}
                  onChange={(e) => setRecoveryForm({ ...recoveryForm, recoveryDate: e.target.value })}
                  data-testid="input-recovery-date"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="recovery-notes">Notes</Label>
              <Textarea
                id="recovery-notes"
                placeholder="Additional details..."
                value={recoveryForm.notes}
                onChange={(e) => setRecoveryForm({ ...recoveryForm, notes: e.target.value })}
                className="min-h-[60px]"
                data-testid="input-recovery-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRecoveryDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddRecovery}
              disabled={createRecoveryMutation.isPending}
              data-testid="button-save-recovery"
            >
              {createRecoveryMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Recovery
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Collateral Dialog */}
      <Dialog open={isCollateralDialogOpen} onOpenChange={setIsCollateralDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Collateral</DialogTitle>
            <DialogDescription>Record collateral or security for this case</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="collateral-type">Collateral Type *</Label>
              <Select
                value={collateralForm.type}
                onValueChange={(value) => setCollateralForm({ ...collateralForm, type: value })}
              >
                <SelectTrigger id="collateral-type" data-testid="select-collateral-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immovable_property">Immovable Property</SelectItem>
                  <SelectItem value="vehicle">Vehicle</SelectItem>
                  <SelectItem value="machinery">Machinery</SelectItem>
                  <SelectItem value="stock">Stock/Inventory</SelectItem>
                  <SelectItem value="government_securities">Government Securities</SelectItem>
                  <SelectItem value="bank_guarantee">Bank Guarantee</SelectItem>
                  <SelectItem value="personal_guarantee">Personal Guarantee</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="collateral-description">Description *</Label>
              <Textarea
                id="collateral-description"
                placeholder="Describe the collateral..."
                value={collateralForm.description}
                onChange={(e) => setCollateralForm({ ...collateralForm, description: e.target.value })}
                data-testid="input-collateral-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="collateral-estimated-value">Estimated Value (PKR) *</Label>
                <Input
                  id="collateral-estimated-value"
                  type="number"
                  placeholder="0"
                  value={collateralForm.estimatedValue}
                  onChange={(e) => setCollateralForm({ ...collateralForm, estimatedValue: e.target.value })}
                  data-testid="input-collateral-estimated-value"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="collateral-current-value">Current Value (PKR)</Label>
                <Input
                  id="collateral-current-value"
                  type="number"
                  placeholder="0"
                  value={collateralForm.currentValue}
                  onChange={(e) => setCollateralForm({ ...collateralForm, currentValue: e.target.value })}
                  data-testid="input-collateral-current-value"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="collateral-valuation-date">Valuation Date</Label>
              <Input
                id="collateral-valuation-date"
                type="date"
                value={collateralForm.valuationDate}
                onChange={(e) => setCollateralForm({ ...collateralForm, valuationDate: e.target.value })}
                data-testid="input-collateral-valuation-date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="collateral-location">Location</Label>
              <Input
                id="collateral-location"
                placeholder="e.g., Plot 45-C, DHA Phase 5, Karachi"
                value={collateralForm.location}
                onChange={(e) => setCollateralForm({ ...collateralForm, location: e.target.value })}
                data-testid="input-collateral-location"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCollateralDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddCollateral}
              disabled={createCollateralMutation.isPending}
              data-testid="button-save-collateral"
            >
              {createCollateralMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Collateral
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CaseDetailSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10" />
        <div className="flex-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-64 mt-2" />
        </div>
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-36" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-10 w-full" />
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
