import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  Loader2
} from "lucide-react";
import { formatPKR, cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Lawyer } from "@shared/schema";

interface LawyerWithStats extends Lawyer {
  activeCases?: number;
  totalFees?: number;
  pendingFees?: number;
}

interface LawyerFormData {
  name: string;
  firm: string;
  phone: string;
  email: string;
  specialization: string;
  barCouncilId: string;
}

const emptyFormData: LawyerFormData = {
  name: "",
  firm: "",
  phone: "",
  email: "",
  specialization: "",
  barCouncilId: "",
};

export default function LawyersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedLawyer, setSelectedLawyer] = useState<LawyerWithStats | null>(null);
  const [formData, setFormData] = useState<LawyerFormData>(emptyFormData);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: lawyers = [], isLoading } = useQuery<LawyerWithStats[]>({
    queryKey: ["/api/lawyers"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: LawyerFormData) => {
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
    createMutation.mutate(formData);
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

  const handleViewLawyer = (lawyer: LawyerWithStats) => {
    setSelectedLawyer(lawyer);
    setIsViewOpen(true);
  };

  const handleEditLawyer = (lawyer: LawyerWithStats) => {
    setSelectedLawyer(lawyer);
    setFormData({
      name: lawyer.name,
      firm: lawyer.firm || "",
      phone: lawyer.phone || "",
      email: lawyer.email || "",
      specialization: lawyer.specialization || "",
      barCouncilId: lawyer.barCouncilId || "",
    });
    setIsEditOpen(true);
  };

  const filteredLawyers = lawyers.filter((lawyer) => {
    return searchQuery === "" ||
      lawyer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lawyer.firm?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lawyer.specialization?.toLowerCase().includes(searchQuery.toLowerCase());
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
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Lawyer</DialogTitle>
              <DialogDescription>
                Add a lawyer to your panel
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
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
              <div className="space-y-2">
                <Label htmlFor="specialization">Specialization</Label>
                <Input 
                  id="specialization" 
                  placeholder="e.g., Banking & Finance Law" 
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  data-testid="input-lawyer-specialization" 
                />
              </div>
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
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={createMutation.isPending}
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
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, firm, or specialization..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-lawyers"
            />
          </div>
        </CardContent>
      </Card>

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
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="mt-4 space-y-2">
                  {lawyer.specialization && (
                    <Badge variant="secondary" className="text-xs">
                      {lawyer.specialization}
                    </Badge>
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
                    {lawyer.barCouncilId && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Building2 className="h-3 w-3" />
                        <span>{lawyer.barCouncilId}</span>
                      </div>
                    )}
                  </div>
                </div>

                {(lawyer.activeCases !== undefined || lawyer.totalFees !== undefined) && (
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
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* View Lawyer Dialog */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Lawyer Details</DialogTitle>
          </DialogHeader>
          {selectedLawyer && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-primary/10 text-primary text-xl font-medium">
                    {getInitials(selectedLawyer.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-semibold">{selectedLawyer.name}</h3>
                  {selectedLawyer.firm && (
                    <p className="text-muted-foreground">{selectedLawyer.firm}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-3">
                {selectedLawyer.specialization && (
                  <div>
                    <p className="text-sm text-muted-foreground">Specialization</p>
                    <Badge variant="secondary">{selectedLawyer.specialization}</Badge>
                  </div>
                )}

                {selectedLawyer.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Phone</p>
                      <p>{selectedLawyer.phone}</p>
                    </div>
                  </div>
                )}

                {selectedLawyer.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p>{selectedLawyer.email}</p>
                    </div>
                  </div>
                )}

                {selectedLawyer.barCouncilId && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Bar Council ID</p>
                      <p>{selectedLawyer.barCouncilId}</p>
                    </div>
                  </div>
                )}

                {(selectedLawyer.activeCases !== undefined || selectedLawyer.totalFees !== undefined) && (
                  <div className="pt-4 border-t grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Active Cases</p>
                      <p className="text-lg font-semibold">{selectedLawyer.activeCases || 0}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Fees</p>
                      <p className="text-lg font-semibold">{formatPKR(selectedLawyer.totalFees || 0)}</p>
                    </div>
                  </div>
                )}
              </div>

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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Lawyer</DialogTitle>
            <DialogDescription>
              Update the lawyer's profile information.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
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
            <div className="space-y-2">
              <Label htmlFor="edit-specialization">Specialization</Label>
              <Input 
                id="edit-specialization" 
                placeholder="e.g., Banking & Finance Law" 
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                data-testid="input-edit-lawyer-specialization" 
              />
            </div>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdate} 
              disabled={updateMutation.isPending}
              data-testid="button-update-lawyer"
            >
              {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Update Lawyer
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
