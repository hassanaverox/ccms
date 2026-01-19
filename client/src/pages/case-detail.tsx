import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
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
} from "lucide-react";
import { formatPKR, formatDate, getCourtTierLabel, cn } from "@/lib/utils";
import type { CaseWithDetails, Hearing, Document, CaseNote, CaseParty } from "@shared/schema";

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const [noteContent, setNoteContent] = useState("");
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);

  const { data: caseData, isLoading } = useQuery<CaseWithDetails>({
    queryKey: ["/api/cases", params.id],
  });

  const mockCase: CaseWithDetails = caseData || {
    id: params.id || "1",
    tenantId: "1",
    caseNumber: "BC-2024-0145",
    title: "HBL vs Muhammad Aslam Khan",
    caseType: "recovery",
    status: "in_progress",
    litigationStatus: "active",
    priority: "high",
    courtId: "c1",
    judgeName: "Justice Rashid Ahmed",
    lawyerId: "l1",
    lawyerFee: "500000",
    lawyerFeePaid: "200000",
    claimAmount: "15000000",
    filingDate: new Date("2024-01-15"),
    nextHearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    description: "Recovery suit filed against the defendant for outstanding loan amount of PKR 15,000,000. The defendant had availed a business loan facility which has defaulted. Multiple notices were issued but no response received. The bank is seeking recovery of principal along with markup and legal costs.",
    createdAt: new Date("2024-01-15"),
    updatedAt: new Date(),
    court: { id: "c1", name: "Banking Court Karachi", tier: "banking_court", city: "Karachi", address: "City Courts Complex, Karachi" },
    lawyer: { id: "l1", name: "Adv. Zafar Ali Khan", tenantId: "1", firm: "Khan & Associates", phone: "0321-1234567", email: "zafar@khanlaw.pk", specialization: "Banking & Finance Law", barCouncilId: "KBC-2015-1234" },
    parties: [
      { id: "p1", caseId: "1", name: "Habib Bank Limited", role: "plaintiff", phone: "021-111-422-422" },
      { id: "p2", caseId: "1", name: "Muhammad Aslam Khan", role: "defendant", cnic: "42101-1234567-8", phone: "0300-1234567", address: "House 123, Block F, North Nazimabad, Karachi" },
      { id: "p3", caseId: "1", name: "Fatima Begum", role: "guarantor", cnic: "42101-8765432-1", phone: "0312-9876543" },
    ],
    hearings: [
      { id: "h1", caseId: "1", hearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 5", judgeName: "Justice Rashid Ahmed", purpose: "Arguments on interim relief application", isCompleted: false },
      { id: "h2", caseId: "1", hearingDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 5", judgeName: "Justice Rashid Ahmed", purpose: "Filing of written statement", outcome: "Defendant's counsel sought time for filing written statement. Adjourned.", isCompleted: true },
      { id: "h3", caseId: "1", hearingDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 3", judgeName: "Justice Rashid Ahmed", purpose: "First hearing - Service of summons", outcome: "Summons served on defendant. Next date fixed for written statement.", isCompleted: true },
    ],
    documents: [
      { id: "d1", caseId: "1", title: "Plaint", category: "pleading", fileName: "plaint_bc_2024_0145.pdf", fileSize: 245000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-01-15") },
      { id: "d2", caseId: "1", title: "Loan Agreement", category: "evidence", fileName: "loan_agreement.pdf", fileSize: 1200000, fileType: "application/pdf", version: 1, tags: ["loan", "primary evidence"], uploadedAt: new Date("2024-01-15") },
      { id: "d3", caseId: "1", title: "Bank Statement", category: "evidence", fileName: "bank_statement_2023.pdf", fileSize: 890000, fileType: "application/pdf", version: 1, uploadedAt: new Date("2024-01-20") },
      { id: "d4", caseId: "1", title: "Notice to Defendant", category: "correspondence", fileName: "legal_notice.pdf", fileSize: 156000, fileType: "application/pdf", version: 2, uploadedAt: new Date("2023-12-01") },
    ],
    notes: [
      { id: "n1", caseId: "1", content: "Defendant's counsel mentioned they may seek out-of-court settlement. Need to discuss with legal head.", createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      { id: "n2", caseId: "1", content: "Filed interim relief application for attachment of defendant's property as security.", createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
    ],
  };

  const timelineEvents = [
    ...(mockCase.hearings?.map(h => ({
      id: h.id,
      type: "hearing" as const,
      title: h.purpose || "Hearing",
      description: h.outcome,
      date: h.hearingDate,
    })) || []),
    ...(mockCase.documents?.map(d => ({
      id: d.id,
      type: "document" as const,
      title: `${d.title} uploaded`,
      description: d.category,
      date: d.uploadedAt || new Date(),
    })) || []),
    ...(mockCase.notes?.map(n => ({
      id: n.id,
      type: "note" as const,
      title: "Note added",
      description: n.content,
      date: n.createdAt || new Date(),
    })) || []),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const feePercentage = mockCase.lawyerFee && mockCase.lawyerFeePaid 
    ? (parseFloat(mockCase.lawyerFeePaid as string) / parseFloat(mockCase.lawyerFee as string)) * 100 
    : 0;

  if (isLoading) {
    return <CaseDetailSkeleton />;
  }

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
              {mockCase.caseNumber}
            </span>
            <StatusBadge status={mockCase.status} />
            <StatusBadge status={mockCase.priority || "medium"} type="priority" />
            <StatusBadge status={mockCase.litigationStatus} type="litigation" />
          </div>
          <h1 className="text-2xl font-semibold mt-1">{mockCase.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/cases/${params.id}/edit`}>
            <Button variant="outline" data-testid="button-edit-case">
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
          <Button data-testid="button-schedule-hearing">
            <Calendar className="h-4 w-4 mr-2" />
            Schedule Hearing
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="overview">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
              <TabsTrigger value="hearings" data-testid="tab-hearings">Hearings</TabsTrigger>
              <TabsTrigger value="documents" data-testid="tab-documents">Documents</TabsTrigger>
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
                    {mockCase.description || "No description provided."}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                  <CardTitle className="text-lg">Parties Involved</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {mockCase.parties?.map((party) => (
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
                        <Button onClick={() => setIsNoteDialogOpen(false)} data-testid="button-save-note">
                          Save Note
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent className="space-y-3">
                  {mockCase.notes?.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No notes yet
                    </p>
                  ) : (
                    mockCase.notes?.map((note) => (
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
                <Button size="sm" data-testid="button-add-hearing">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Hearing
                </Button>
              </div>
              <div className="space-y-3">
                {mockCase.hearings?.map((hearing) => (
                  <HearingCard
                    key={hearing.id}
                    hearing={{ ...hearing, case: mockCase }}
                    onEdit={() => {}}
                    onAddNotes={() => {}}
                  />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="documents" className="mt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Case Documents</h3>
                <Button size="sm" data-testid="button-upload-document">
                  <Upload className="h-4 w-4 mr-1" />
                  Upload
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mockCase.documents?.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    onView={() => {}}
                    onDownload={() => {}}
                    onDelete={() => {}}
                  />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="financials" className="mt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Banknote className="h-5 w-5" />
                      Claim Amount
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold">{formatPKR(mockCase.claimAmount)}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Principal amount claimed in suit
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Gavel className="h-5 w-5" />
                      Lawyer Fees
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold">{formatPKR(mockCase.lawyerFee)}</p>
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Paid</span>
                        <span>{formatPKR(mockCase.lawyerFeePaid)}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full mt-2 overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${feePercentage}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {feePercentage.toFixed(0)}% paid
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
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
                <p className="font-medium">{mockCase.court?.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Court Type</p>
                <p className="font-medium">{getCourtTierLabel(mockCase.court?.tier || "")}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">City</p>
                <p className="font-medium">{mockCase.court?.city}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Presiding Judge</p>
                <p className="font-medium">{mockCase.judgeName || "-"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground">Filing Date</p>
                <p className="font-medium">{formatDate(mockCase.filingDate)}</p>
              </div>
              {mockCase.nextHearingDate && (
                <div>
                  <p className="text-sm text-muted-foreground">Next Hearing</p>
                  <p className="font-medium text-primary">{formatDate(mockCase.nextHearingDate)}</p>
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
                <p className="font-medium">{mockCase.lawyer?.name}</p>
              </div>
              {mockCase.lawyer?.firm && (
                <div>
                  <p className="text-sm text-muted-foreground">Firm</p>
                  <p className="font-medium">{mockCase.lawyer.firm}</p>
                </div>
              )}
              {mockCase.lawyer?.phone && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{mockCase.lawyer.phone}</p>
                </div>
              )}
              {mockCase.lawyer?.email && (
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium text-sm">{mockCase.lawyer.email}</p>
                </div>
              )}
              {mockCase.lawyer?.barCouncilId && (
                <div>
                  <p className="text-sm text-muted-foreground">Bar Council ID</p>
                  <p className="font-mono text-sm">{mockCase.lawyer.barCouncilId}</p>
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
                <span className="font-medium">{mockCase.hearings?.length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Documents</span>
                <span className="font-medium">{mockCase.documents?.length || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Case Age</span>
                <span className="font-medium">
                  {mockCase.filingDate 
                    ? Math.floor((Date.now() - new Date(mockCase.filingDate).getTime()) / (1000 * 60 * 60 * 24)) + " days"
                    : "-"
                  }
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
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
