/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Lawyers Page - Panel lawyer management and onboarding
 * @module pages/lawyers
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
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
  Search, 
  Plus, 
  Phone, 
  Mail, 
  Building2, 
  Scale, 
  MoreVertical,
  Edit,
  Eye,
  Briefcase,
  Loader2,
  MapPin,
  UserCheck,
  UserX,
  Clock,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  User
} from "lucide-react";
import { formatPKR, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { LawyerWithDetails, LawyerApproval, User as UserType } from "@shared/schema";
import { Trash2 } from "lucide-react";

interface ApprovalChainStep {
  stepOrder: number;
  approverUserId: string;
  stepLabel: string;
}

const lawyerRegions = [
  { value: "central", label: "Central" },
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "head_office", label: "Head Office" },
];

const expertiseOptions = [
  { value: "banking_recovery", label: "Banking Recovery" },
  { value: "civil_litigation", label: "Civil Litigation" },
  { value: "corporate_law", label: "Corporate Law" },
  { value: "criminal_law", label: "Criminal Law" },
  { value: "property_disputes", label: "Property Disputes" },
  { value: "contract_law", label: "Contract Law" },
  { value: "employment_law", label: "Employment Law" },
  { value: "tax_law", label: "Tax Law" },
  { value: "constitutional_law", label: "Constitutional Law" },
];

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: any }> = {
  pending: { label: "Pending Approval", variant: "outline", icon: Clock },
  active: { label: "Active", variant: "default", icon: UserCheck },
  inactive: { label: "Inactive", variant: "secondary", icon: AlertCircle },
  delisted: { label: "Delisted", variant: "destructive", icon: UserX },
};

interface LawyerFormData {
  name: string;
  firm: string;
  phone: string;
  email: string;
  cnic: string;
  barCouncilId: string;
  referenceName: string;
  referenceContact: string;
  expertise: string;
  specialization: string;
  region: string;
  city: string;
  address: string;
}

const emptyFormData: LawyerFormData = {
  name: "",
  firm: "",
  phone: "",
  email: "",
  cnic: "",
  barCouncilId: "",
  referenceName: "",
  referenceContact: "",
  expertise: "",
  specialization: "",
  region: "central",
  city: "",
  address: "",
};

export default function LawyersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDelistOpen, setIsDelistOpen] = useState(false);
  const [selectedLawyer, setSelectedLawyer] = useState<LawyerWithDetails | null>(null);
  const [formData, setFormData] = useState<LawyerFormData>(emptyFormData);
  const [delistReason, setDelistReason] = useState("");
  const [delistRemarks, setDelistRemarks] = useState("");
  const [approvalChain, setApprovalChain] = useState<ApprovalChainStep[]>([
    { stepOrder: 1, approverUserId: "", stepLabel: "Regional Head" },
    { stepOrder: 2, approverUserId: "", stepLabel: "Legal Head" },
    { stepOrder: 3, approverUserId: "", stepLabel: "Compliance Head" },
  ]);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: lawyers = [], isLoading } = useQuery<LawyerWithDetails[]>({
    queryKey: ["/api/lawyers"],
  });

  const { data: users = [] } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: LawyerFormData & { approvalChain: ApprovalChainStep[] }) => {
      return apiRequest("POST", "/api/lawyers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lawyers"] });
      toast({
        title: "Lawyer added",
        description: "The lawyer has been successfully added to your panel.",
      });
      setIsAddOpen(false);
      setFormData(emptyFormData);
      // Reset approval chain with default structure
      setApprovalChain([
        { stepOrder: 1, approverUserId: "", stepLabel: "Regional Head" },
        { stepOrder: 2, approverUserId: "", stepLabel: "Legal Head" },
        { stepOrder: 3, approverUserId: "", stepLabel: "Compliance Head" },
      ]);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add lawyer. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: LawyerFormData }) => {
      return apiRequest("PATCH", `/api/lawyers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lawyers"] });
      toast({
        title: "Lawyer updated",
        description: "The lawyer profile has been successfully updated.",
      });
      setIsEditOpen(false);
      setSelectedLawyer(null);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update lawyer. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Lawyer name is required.",
        variant: "destructive",
      });
      return;
    }
    
    // Validate that all approval steps have assigned users
    const validApprovalChain = approvalChain.filter(step => step.approverUserId);
    if (validApprovalChain.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one approver for the approval workflow.",
        variant: "destructive",
      });
      return;
    }
    
    createMutation.mutate({
      ...formData,
      approvalChain: validApprovalChain,
    });
  };

  const handleUpdate = () => {
    if (!formData.name.trim() || !selectedLawyer) {
      toast({
        title: "Error",
        description: "Lawyer name is required.",
        variant: "destructive",
      });
      return;
    }
    updateMutation.mutate({ id: selectedLawyer.id, data: formData });
  };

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
        approverName: "Current User",
      });
    },
    onSuccess: async (_, variables) => {
      // Invalidate and refetch lawyers data
      await queryClient.invalidateQueries({ queryKey: ["/api/lawyers"] });
      // Refetch fresh data
      const result = await queryClient.fetchQuery<LawyerWithDetails[]>({ 
        queryKey: ["/api/lawyers"],
        staleTime: 0 
      });
      // Update selectedLawyer with fresh data using the lawyerId from the mutation
      if (result) {
        const updatedLawyer = result.find(l => l.id === variables.lawyerId);
        if (updatedLawyer) {
          setSelectedLawyer(updatedLawyer);
        }
      }
      toast({
        title: variables.status === 'approved' ? "Approved" : "Rejected",
        description: `Lawyer has been ${variables.status}.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit approval decision.",
        variant: "destructive",
      });
    },
  });

  const delistMutation = useMutation({
    mutationFn: async ({ id, reason, remarks }: { id: string; reason: string; remarks: string }) => {
      return apiRequest("POST", `/api/lawyers/${id}/delist`, { 
        delistingReason: reason, 
        delistingRemarks: remarks 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lawyers"] });
      toast({
        title: "Lawyer delisted",
        description: "The lawyer has been delisted from the panel.",
      });
      setIsDelistOpen(false);
      setSelectedLawyer(null);
      setDelistReason("");
      setDelistRemarks("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delist lawyer. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleViewLawyer = (lawyer: LawyerWithDetails) => {
    setSelectedLawyer(lawyer);
    setIsViewOpen(true);
  };

  const handleEditLawyer = (lawyer: LawyerWithDetails) => {
    setSelectedLawyer(lawyer);
    setFormData({
      name: lawyer.name,
      firm: lawyer.firm || "",
      phone: lawyer.phone || "",
      email: lawyer.email || "",
      cnic: lawyer.cnic || "",
      barCouncilId: lawyer.barCouncilId || "",
      referenceName: lawyer.referenceName || "",
      referenceContact: lawyer.referenceContact || "",
      expertise: lawyer.expertise || "",
      specialization: lawyer.specialization || "",
      region: lawyer.region || "central",
      city: lawyer.city || "",
      address: lawyer.address || "",
    });
    setIsEditOpen(true);
  };

  const handleDelistLawyer = (lawyer: LawyerWithDetails) => {
    setSelectedLawyer(lawyer);
    setIsDelistOpen(true);
  };

  const submitDelist = () => {
    if (!selectedLawyer || !delistReason) return;
    delistMutation.mutate({ 
      id: selectedLawyer.id, 
      reason: delistReason, 
      remarks: delistRemarks 
    });
  };

  const filteredLawyers = lawyers.filter((lawyer) => {
    const matchesSearch = searchQuery === "" ||
      lawyer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lawyer.firm?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lawyer.specialization?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lawyer.city?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || lawyer.status === statusFilter;
    const matchesRegion = regionFilter === "all" || lawyer.region === regionFilter;
    return matchesSearch && matchesStatus && matchesRegion;
  });

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .filter((_, i) => i > 0)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || name.slice(0, 2).toUpperCase();
  };

  if (isLoading) {
    return <LawyersSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Lawyers</h1>
          <p className="text-muted-foreground">
            Manage panel lawyers and their assignments
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-lawyer">
              <Plus className="h-4 w-4 mr-2" />
              Add Lawyer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Add New Lawyer</DialogTitle>
              <DialogDescription>
                Add a lawyer to your panel. New lawyers will go through an approval workflow before becoming active.
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4 py-4 pr-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g., Adv. Ahmad Ali" 
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      data-testid="input-lawyer-name" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cnic">CNIC</Label>
                    <Input 
                      id="cnic" 
                      placeholder="e.g., 42101-1234567-1" 
                      value={formData.cnic}
                      onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                      data-testid="input-lawyer-cnic" 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="firm">Law Firm</Label>
                  <Input 
                    id="firm" 
                    placeholder="e.g., Ali & Associates" 
                    value={formData.firm}
                    onChange={(e) => setFormData({ ...formData, firm: e.target.value })}
                    data-testid="input-lawyer-firm" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input 
                      id="phone" 
                      placeholder="0300-1234567" 
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      data-testid="input-lawyer-phone" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="email@example.com" 
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      data-testid="input-lawyer-email" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="barId">Bar Council ID</Label>
                    <Input 
                      id="barId" 
                      placeholder="e.g., KBC-2020-1234" 
                      value={formData.barCouncilId}
                      onChange={(e) => setFormData({ ...formData, barCouncilId: e.target.value })}
                      data-testid="input-lawyer-barid" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="region">Region *</Label>
                    <Select 
                      value={formData.region} 
                      onValueChange={(v) => setFormData({ ...formData, region: v })}
                    >
                      <SelectTrigger data-testid="select-lawyer-region">
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                      <SelectContent>
                        {lawyerRegions.map(r => (
                          <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input 
                      id="city" 
                      placeholder="e.g., Karachi" 
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      data-testid="input-lawyer-city" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expertise">Expertise</Label>
                    <Select 
                      value={formData.expertise} 
                      onValueChange={(v) => setFormData({ ...formData, expertise: v })}
                    >
                      <SelectTrigger data-testid="select-lawyer-expertise">
                        <SelectValue placeholder="Select expertise" />
                      </SelectTrigger>
                      <SelectContent>
                        {expertiseOptions.map(e => (
                          <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specialization">Specialization Details</Label>
                  <Input 
                    id="specialization" 
                    placeholder="e.g., Banking & Finance Law, Recovery Suits" 
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    data-testid="input-lawyer-specialization" 
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea 
                    id="address" 
                    placeholder="Office address" 
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    rows={2}
                    data-testid="input-lawyer-address" 
                  />
                </div>

                <div className="border-t pt-4">
                  <p className="text-sm font-medium mb-3">Reference Information</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="referenceName">Reference Name</Label>
                      <Input 
                        id="referenceName" 
                        placeholder="Name of reference" 
                        value={formData.referenceName}
                        onChange={(e) => setFormData({ ...formData, referenceName: e.target.value })}
                        data-testid="input-lawyer-reference-name" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="referenceContact">Reference Contact</Label>
                      <Input 
                        id="referenceContact" 
                        placeholder="Phone or email" 
                        value={formData.referenceContact}
                        onChange={(e) => setFormData({ ...formData, referenceContact: e.target.value })}
                        data-testid="input-lawyer-reference-contact" 
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-medium">Approval Workflow</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setApprovalChain([
                        ...approvalChain,
                        { 
                          stepOrder: approvalChain.length + 1, 
                          approverUserId: "", 
                          stepLabel: `Approver ${approvalChain.length + 1}` 
                        }
                      ])}
                      data-testid="button-add-approval-step"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Step
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Configure who needs to approve this lawyer. Approvals will flow sequentially from top to bottom.
                  </p>
                  <div className="space-y-3">
                    {approvalChain.map((step, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-medium">
                          {step.stepOrder}
                        </div>
                        <Input
                          className="w-32"
                          placeholder="Step label"
                          value={step.stepLabel}
                          onChange={(e) => {
                            const updated = [...approvalChain];
                            updated[index].stepLabel = e.target.value;
                            setApprovalChain(updated);
                          }}
                          data-testid={`input-step-label-${index}`}
                        />
                        <Select
                          value={step.approverUserId}
                          onValueChange={(value) => {
                            const updated = [...approvalChain];
                            updated[index].approverUserId = value;
                            setApprovalChain(updated);
                          }}
                        >
                          <SelectTrigger className="flex-1" data-testid={`select-approver-${index}`}>
                            <SelectValue placeholder="Select approver" />
                          </SelectTrigger>
                          <SelectContent position="popper" sideOffset={4}>
                            {users.map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.fullName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {approvalChain.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              const updated = approvalChain
                                .filter((_, i) => i !== index)
                                .map((s, i) => ({ ...s, stepOrder: i + 1 }));
                              setApprovalChain(updated);
                            }}
                            data-testid={`button-remove-step-${index}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={createMutation.isPending || !formData.name || !formData.region}
                data-testid="button-save-lawyer"
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Add Lawyer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, firm, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-lawyers"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]" data-testid="filter-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="delisted">Delisted</SelectItem>
              </SelectContent>
            </Select>
            <Select value={regionFilter} onValueChange={setRegionFilter}>
              <SelectTrigger className="w-[160px]" data-testid="filter-region">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Regions</SelectItem>
                {lawyerRegions.map(r => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(statusFilter !== "all" || regionFilter !== "all") && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => { setStatusFilter("all"); setRegionFilter("all"); }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>{filteredLawyers.length} lawyer{filteredLawyers.length !== 1 ? 's' : ''}</span>
        {statusFilter !== "all" && (
          <Badge variant="secondary">{statusConfig[statusFilter]?.label}</Badge>
        )}
        {regionFilter !== "all" && (
          <Badge variant="secondary">{lawyerRegions.find(r => r.value === regionFilter)?.label}</Badge>
        )}
      </div>

      {filteredLawyers.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Scale className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No lawyers found</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery ? "Try adjusting your search" : "Add your first lawyer to get started"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLawyers.map((lawyer) => (
            <Card key={lawyer.id} className="hover-elevate" data-testid={`lawyer-card-${lawyer.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-primary/10 text-primary font-medium">
                        {getInitials(lawyer.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{lawyer.name}</p>
                      {lawyer.firm && (
                        <p className="text-sm text-muted-foreground">{lawyer.firm}</p>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" data-testid={`button-lawyer-menu-${lawyer.id}`}>
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewLawyer(lawyer)} data-testid={`menu-view-${lawyer.id}`}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleEditLawyer(lawyer)} data-testid={`menu-edit-${lawyer.id}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate(`/cases?lawyer=${lawyer.id}`)} data-testid={`menu-cases-${lawyer.id}`}>
                        <Briefcase className="h-4 w-4 mr-2" />
                        View Cases
                      </DropdownMenuItem>
                      {lawyer.status === 'active' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => handleDelistLawyer(lawyer)} 
                            className="text-destructive"
                            data-testid={`menu-delist-${lawyer.id}`}
                          >
                            <UserX className="h-4 w-4 mr-2" />
                            Delist Lawyer
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {lawyer.status && (
                    <Badge variant={statusConfig[lawyer.status]?.variant || "secondary"} className="text-xs">
                      {statusConfig[lawyer.status]?.label || lawyer.status}
                    </Badge>
                  )}
                  {lawyer.region && (
                    <Badge variant="outline" className="text-xs">
                      <MapPin className="h-3 w-3 mr-1" />
                      {lawyerRegions.find(r => r.value === lawyer.region)?.label || lawyer.region}
                    </Badge>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  {lawyer.specialization && (
                    <p className="text-sm font-medium">{lawyer.specialization}</p>
                  )}
                  
                  <div className="space-y-1 text-sm">
                    {lawyer.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        <span>{lawyer.phone}</span>
                      </div>
                    )}
                    {lawyer.email && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        <span>{lawyer.email}</span>
                      </div>
                    )}
                    {lawyer.city && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        <span>{lawyer.city}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground">Active Cases</p>
                    <p className="font-semibold">{lawyer.activeCases || 0}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Total Fees</p>
                    <p className="font-semibold">{formatPKR(lawyer.totalFees || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* View Lawyer Dialog */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Lawyer Profile</DialogTitle>
          </DialogHeader>
          {selectedLawyer && (
            <ScrollArea className="max-h-[70vh]">
              <div className="space-y-6 pr-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-primary/10 text-primary text-xl font-medium">
                      {getInitials(selectedLawyer.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold">{selectedLawyer.name}</h3>
                      {selectedLawyer.status && (
                        <Badge variant={statusConfig[selectedLawyer.status]?.variant || "secondary"}>
                          {statusConfig[selectedLawyer.status]?.label || selectedLawyer.status}
                        </Badge>
                      )}
                    </div>
                    {selectedLawyer.firm && (
                      <p className="text-muted-foreground">{selectedLawyer.firm}</p>
                    )}
                  </div>
                </div>

                <Tabs defaultValue="details">
                  <TabsList>
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="approvals">Approval Status</TabsTrigger>
                    <TabsTrigger value="documents">Documents</TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="space-y-4 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Region</p>
                        <p className="font-medium">{lawyerRegions.find(r => r.value === selectedLawyer.region)?.label || selectedLawyer.region || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">City</p>
                        <p className="font-medium">{selectedLawyer.city || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Phone</p>
                        <p className="font-medium">{selectedLawyer.phone || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium">{selectedLawyer.email || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">CNIC</p>
                        <p className="font-medium">{selectedLawyer.cnic || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Bar Council ID</p>
                        <p className="font-medium">{selectedLawyer.barCouncilId || 'N/A'}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-sm text-muted-foreground">Specialization</p>
                        <p className="font-medium">{selectedLawyer.specialization || 'N/A'}</p>
                      </div>
                      {selectedLawyer.referenceName && (
                        <>
                          <div>
                            <p className="text-sm text-muted-foreground">Reference Name</p>
                            <p className="font-medium">{selectedLawyer.referenceName}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Reference Contact</p>
                            <p className="font-medium">{selectedLawyer.referenceContact || 'N/A'}</p>
                          </div>
                        </>
                      )}
                    </div>
                    
                    <div className="pt-4 border-t grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Active Cases</p>
                        <p className="text-lg font-semibold">{selectedLawyer.activeCases || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Fees</p>
                        <p className="text-lg font-semibold">{formatPKR(selectedLawyer.totalFees || 0)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Pending Fees</p>
                        <p className="text-lg font-semibold">{formatPKR(selectedLawyer.pendingFees || 0)}</p>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="approvals" className="pt-4">
                    <div className="space-y-3">
                      {selectedLawyer.status === 'pending' && (
                        <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md mb-4">
                          <p className="text-sm text-yellow-800 dark:text-yellow-200">
                            This lawyer is pending approval. Complete the approval workflow below.
                          </p>
                        </div>
                      )}
                      {selectedLawyer.approvals && selectedLawyer.approvals.length > 0 ? (
                        selectedLawyer.approvals
                          .sort((a, b) => a.stepOrder - b.stepOrder)
                          .map((approval: LawyerApproval, index: number, allApprovals: LawyerApproval[]) => {
                            const previousApprovals = allApprovals.slice(0, index);
                            const allPreviousApproved = previousApprovals.every(a => a.status === 'approved');
                            const isCurrentStep = approval.status === 'pending' && allPreviousApproved;
                            const isWaitingForPrevious = approval.status === 'pending' && !allPreviousApproved;
                            
                            return (
                              <div key={approval.id} className={cn(
                                "flex items-center gap-3 p-3 border rounded-md",
                                isCurrentStep && "border-primary bg-primary/5",
                                isWaitingForPrevious && "opacity-60"
                              )}>
                                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-medium">
                                  {approval.stepOrder}
                                </div>
                                {approval.status === 'approved' && <CheckCircle className="h-5 w-5 text-green-600" />}
                                {approval.status === 'rejected' && <XCircle className="h-5 w-5 text-red-600" />}
                                {approval.status === 'pending' && <Clock className="h-5 w-5 text-yellow-600" />}
                                <div className="flex-1">
                                  <p className="font-medium capitalize">{approval.approverAuthority?.replace(/_/g, ' ')}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {approval.status === 'pending' 
                                      ? (isWaitingForPrevious 
                                          ? `Waiting for previous approval • Assigned to: ${approval.approverName || 'Pending assignment'}` 
                                          : `Ready for approval • Assigned to: ${approval.approverName || 'Pending assignment'}`
                                        )
                                      : `${approval.approverName || 'Unknown'} on ${approval.approvalDate ? new Date(approval.approvalDate).toLocaleDateString() : ''}`
                                    }
                                  </p>
                                  {approval.remarks && (
                                    <p className="text-sm text-muted-foreground italic">"{approval.remarks}"</p>
                                  )}
                                </div>
                                {approval.status === 'pending' && isCurrentStep ? (
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-green-600 border-green-600 hover:bg-green-50"
                                      onClick={() => approvalMutation.mutate({
                                        lawyerId: selectedLawyer.id,
                                        approvalId: approval.id,
                                        status: 'approved'
                                      })}
                                      disabled={approvalMutation.isPending}
                                      data-testid={`button-approve-${approval.approverAuthority}`}
                                    >
                                      {approvalMutation.isPending ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <CheckCircle className="h-4 w-4 mr-1" />
                                      )}
                                      Approve
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-red-600 border-red-600 hover:bg-red-50"
                                      onClick={() => approvalMutation.mutate({
                                        lawyerId: selectedLawyer.id,
                                        approvalId: approval.id,
                                        status: 'rejected',
                                        remarks: 'Rejected by approver'
                                      })}
                                      disabled={approvalMutation.isPending}
                                      data-testid={`button-reject-${approval.approverAuthority}`}
                                    >
                                      <XCircle className="h-4 w-4 mr-1" />
                                      Reject
                                    </Button>
                                  </div>
                                ) : approval.status === 'pending' && isWaitingForPrevious ? (
                                  <Badge variant="outline" className="text-muted-foreground">
                                    Waiting
                                  </Badge>
                                ) : (
                                  <Badge variant={
                                    approval.status === 'approved' ? 'default' :
                                    approval.status === 'rejected' ? 'destructive' : 'outline'
                                  }>
                                    {approval.status}
                                  </Badge>
                                )}
                              </div>
                            );
                          })
                      ) : (
                        <p className="text-muted-foreground text-center py-4">No approval workflow configured</p>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="documents" className="pt-4">
                    <div className="space-y-3">
                      {selectedLawyer.documents && selectedLawyer.documents.length > 0 ? (
                        selectedLawyer.documents.map((doc) => (
                          <div key={doc.id} className="flex items-center gap-3 p-3 border rounded-md">
                            <FileText className="h-5 w-5 text-muted-foreground" />
                            <div className="flex-1">
                              <p className="font-medium">{doc.fileName}</p>
                              <p className="text-sm text-muted-foreground capitalize">{doc.documentType?.replace(/_/g, ' ')}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted-foreground text-center py-4">No documents uploaded</p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsViewOpen(false)}>
                    Close
                  </Button>
                  <Button onClick={() => {
                    setIsViewOpen(false);
                    handleEditLawyer(selectedLawyer);
                  }} data-testid="button-edit-from-view">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </DialogFooter>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Lawyer Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => {
        setIsEditOpen(open);
        if (!open) {
          setSelectedLawyer(null);
          setFormData(emptyFormData);
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Edit Lawyer</DialogTitle>
            <DialogDescription>
              Update the lawyer's profile information.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 py-4 pr-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Name *</Label>
                  <Input 
                    id="edit-name" 
                    placeholder="e.g., Adv. Hassan Ali Khan" 
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    data-testid="input-edit-lawyer-name" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-cnic">CNIC</Label>
                  <Input 
                    id="edit-cnic" 
                    placeholder="e.g., 42101-1234567-1" 
                    value={formData.cnic}
                    onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                    data-testid="input-edit-lawyer-cnic" 
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-firm">Law Firm</Label>
                <Input 
                  id="edit-firm" 
                  placeholder="e.g., Khan & Associates" 
                  value={formData.firm}
                  onChange={(e) => setFormData({ ...formData, firm: e.target.value })}
                  data-testid="input-edit-lawyer-firm" 
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input 
                    id="edit-phone" 
                    placeholder="e.g., +92 300 1234567" 
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    data-testid="input-edit-lawyer-phone" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input 
                    id="edit-email" 
                    placeholder="e.g., lawyer@firm.com" 
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    data-testid="input-edit-lawyer-email" 
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-barId">Bar Council ID</Label>
                  <Input 
                    id="edit-barId" 
                    placeholder="e.g., KBC-2020-1234" 
                    value={formData.barCouncilId}
                    onChange={(e) => setFormData({ ...formData, barCouncilId: e.target.value })}
                    data-testid="input-edit-lawyer-barid" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-region">Region *</Label>
                  <Select 
                    value={formData.region} 
                    onValueChange={(v) => setFormData({ ...formData, region: v })}
                  >
                    <SelectTrigger data-testid="select-edit-lawyer-region">
                      <SelectValue placeholder="Select region" />
                    </SelectTrigger>
                    <SelectContent>
                      {lawyerRegions.map(r => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-city">City</Label>
                  <Input 
                    id="edit-city" 
                    placeholder="e.g., Karachi" 
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    data-testid="input-edit-lawyer-city" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-expertise">Expertise</Label>
                  <Select 
                    value={formData.expertise} 
                    onValueChange={(v) => setFormData({ ...formData, expertise: v })}
                  >
                    <SelectTrigger data-testid="select-edit-lawyer-expertise">
                      <SelectValue placeholder="Select expertise" />
                    </SelectTrigger>
                    <SelectContent>
                      {expertiseOptions.map(e => (
                        <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-specialization">Specialization Details</Label>
                <Input 
                  id="edit-specialization" 
                  placeholder="e.g., Banking & Finance Law, Recovery Suits" 
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  data-testid="input-edit-lawyer-specialization" 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit-address">Address</Label>
                <Textarea 
                  id="edit-address" 
                  placeholder="Office address" 
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  rows={2}
                  data-testid="input-edit-lawyer-address" 
                />
              </div>
              
              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-3">Reference Information</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-referenceName">Reference Name</Label>
                    <Input 
                      id="edit-referenceName" 
                      placeholder="Name of reference" 
                      value={formData.referenceName}
                      onChange={(e) => setFormData({ ...formData, referenceName: e.target.value })}
                      data-testid="input-edit-lawyer-reference-name" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-referenceContact">Reference Contact</Label>
                    <Input 
                      id="edit-referenceContact" 
                      placeholder="Phone or email" 
                      value={formData.referenceContact}
                      onChange={(e) => setFormData({ ...formData, referenceContact: e.target.value })}
                      data-testid="input-edit-lawyer-reference-contact" 
                    />
                  </div>
                </div>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdate} 
              disabled={updateMutation.isPending || !formData.name}
              data-testid="button-update-lawyer"
            >
              {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Update Lawyer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delist Lawyer Dialog */}
      <Dialog open={isDelistOpen} onOpenChange={setIsDelistOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delist Lawyer</DialogTitle>
            <DialogDescription>
              Remove {selectedLawyer?.name} from the active panel. This action will mark the lawyer as delisted.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="delist-reason">Reason for Delisting *</Label>
              <Select value={delistReason} onValueChange={setDelistReason}>
                <SelectTrigger data-testid="select-delist-reason">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="performance_issues">Performance Issues</SelectItem>
                  <SelectItem value="compliance_violation">Compliance Violation</SelectItem>
                  <SelectItem value="conflict_of_interest">Conflict of Interest</SelectItem>
                  <SelectItem value="fee_disputes">Fee Disputes</SelectItem>
                  <SelectItem value="unavailability">Unavailability</SelectItem>
                  <SelectItem value="misconduct">Misconduct</SelectItem>
                  <SelectItem value="client_request">Client Request</SelectItem>
                  <SelectItem value="voluntary_exit">Voluntary Exit</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="delist-remarks">Remarks</Label>
              <Textarea
                id="delist-remarks"
                placeholder="Additional details about the delisting..."
                value={delistRemarks}
                onChange={(e) => setDelistRemarks(e.target.value)}
                rows={3}
                data-testid="input-delist-remarks"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDelistOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={submitDelist}
              disabled={!delistReason || delistMutation.isPending}
              data-testid="button-confirm-delist"
            >
              {delistMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Confirm Delist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LawyersSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-10 w-full max-w-md" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
