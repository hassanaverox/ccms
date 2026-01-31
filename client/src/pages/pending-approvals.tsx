/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Pending Approvals Page - Lawyer approval workflow
 * @module pages/pending-approvals
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  User,
  Building2,
  MapPin,
  Loader2,
  AlertCircle,
  Scale
} from "lucide-react";
import { formatDate, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/use-permissions";
import type { LawyerApproval, Lawyer } from "@shared/schema";

interface PendingApprovalWithLawyer extends LawyerApproval {
  lawyer: Lawyer;
}

export default function PendingApprovalsPage() {
  const { toast } = useToast();
  const { user, isLoading: authLoading } = useAuth();
  const [selectedApproval, setSelectedApproval] = useState<PendingApprovalWithLawyer | null>(null);
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [actionType, setActionType] = useState<"approved" | "rejected">("approved");

  const currentUserId = user?.id;

  const { data: pendingApprovals = [], isLoading } = useQuery<PendingApprovalWithLawyer[]>({
    queryKey: ["/api/users", currentUserId, "pending-approvals"],
    queryFn: async () => {
      if (!currentUserId) return [];
      const res = await fetch(`/api/users/${currentUserId}/pending-approvals`);
      if (!res.ok) throw new Error("Failed to fetch pending approvals");
      return res.json();
    },
    enabled: !!currentUserId,
  });

  const approvalMutation = useMutation({
    mutationFn: async ({ lawyerId, approvalId, status, remarks }: { 
      lawyerId: string; 
      approvalId: string; 
      status: 'approved' | 'rejected';
      remarks?: string;
    }) => {
      return apiRequest("POST", `/api/lawyers/${lawyerId}/approvals`, {
        approvalId,
        status,
        remarks,
        approverName: user?.fullName || "Current User",
      });
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/users", currentUserId, "pending-approvals"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/lawyers"] });
      toast({
        title: variables.status === 'approved' ? "Approved" : "Rejected",
        description: `Lawyer has been ${variables.status}.`,
      });
      setIsApprovalDialogOpen(false);
      setSelectedApproval(null);
      setRemarks("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit approval decision.",
        variant: "destructive",
      });
    },
  });

  const handleApprovalAction = (approval: PendingApprovalWithLawyer, action: "approved" | "rejected") => {
    setSelectedApproval(approval);
    setActionType(action);
    setIsApprovalDialogOpen(true);
  };

  const confirmApproval = () => {
    if (!selectedApproval) return;
    approvalMutation.mutate({
      lawyerId: selectedApproval.lawyerId,
      approvalId: selectedApproval.id,
      status: actionType,
      remarks: remarks || undefined,
    });
  };

  if (authLoading || isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My Pending Approvals</h1>
        <p className="text-muted-foreground">
          Lawyer onboarding requests waiting for your approval
        </p>
      </div>

      {pendingApprovals.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Pending Approvals</h3>
            <p className="text-sm text-muted-foreground">
              You're all caught up! There are no approvals waiting for you.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {pendingApprovals.map((approval) => (
            <Card key={approval.id} data-testid={`approval-card-${approval.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {approval.lawyer.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{approval.lawyer.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {approval.lawyer.firm || "Independent"}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Step {approval.stepOrder}: {approval.approverAuthority}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Region</p>
                    <p className="text-sm font-medium capitalize">{approval.lawyer.region || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">City</p>
                    <p className="text-sm font-medium">{approval.lawyer.city || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Specialization</p>
                    <p className="text-sm font-medium">{approval.lawyer.specialization || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Bar Council ID</p>
                    <p className="text-sm font-medium font-mono">{approval.lawyer.barCouncilId || "—"}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t">
                  <p className="text-xs text-muted-foreground">
                    Submitted on {formatDate(approval.createdAt)}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive border-destructive hover:bg-destructive/10"
                      onClick={() => handleApprovalAction(approval, "rejected")}
                      data-testid={`button-reject-${approval.id}`}
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleApprovalAction(approval, "approved")}
                      data-testid={`button-approve-${approval.id}`}
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "approved" ? "Approve" : "Reject"} Lawyer
            </DialogTitle>
            <DialogDescription>
              {actionType === "approved" 
                ? "Confirm your approval for this lawyer onboarding request." 
                : "Please provide a reason for rejecting this lawyer onboarding request."}
            </DialogDescription>
          </DialogHeader>
          {selectedApproval && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Scale className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedApproval.lawyer.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedApproval.lawyer.firm || "Independent Advocate"}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Remarks (optional)</Label>
                <Textarea
                  placeholder="Add any comments or notes..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  data-testid="input-approval-remarks"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApprovalDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant={actionType === "approved" ? "default" : "destructive"}
              onClick={confirmApproval}
              disabled={approvalMutation.isPending}
              data-testid="button-confirm-approval"
            >
              {approvalMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {actionType === "approved" ? "Confirm Approval" : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
