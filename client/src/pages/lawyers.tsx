import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Briefcase
} from "lucide-react";
import { formatPKR, cn } from "@/lib/utils";
import type { Lawyer } from "@shared/schema";

interface LawyerWithStats extends Lawyer {
  activeCases?: number;
  totalFees?: number;
  pendingFees?: number;
}

export default function LawyersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { data: lawyers, isLoading } = useQuery<LawyerWithStats[]>({
    queryKey: ["/api/lawyers"],
  });

  const mockLawyers: LawyerWithStats[] = lawyers || [
    {
      id: "l1",
      tenantId: "1",
      name: "Adv. Zafar Ali Khan",
      firm: "Khan & Associates",
      phone: "0321-1234567",
      email: "zafar@khanlaw.pk",
      specialization: "Banking & Finance Law",
      barCouncilId: "KBC-2015-1234",
      activeCases: 8,
      totalFees: 2500000,
      pendingFees: 800000,
    },
    {
      id: "l2",
      tenantId: "1",
      name: "Adv. Fatima Zahra",
      firm: "Zahra Legal Consultants",
      phone: "0333-9876543",
      email: "fatima@zahralegal.pk",
      specialization: "Corporate Litigation",
      barCouncilId: "LBC-2012-5678",
      activeCases: 5,
      totalFees: 1800000,
      pendingFees: 400000,
    },
    {
      id: "l3",
      tenantId: "1",
      name: "Adv. Hamid Khan",
      firm: "Supreme Law Chambers",
      phone: "0300-5551234",
      email: "hamid@slc.pk",
      specialization: "Constitutional & Supreme Court Practice",
      barCouncilId: "SCBA-2005-0123",
      activeCases: 3,
      totalFees: 5000000,
      pendingFees: 1500000,
    },
    {
      id: "l4",
      tenantId: "1",
      name: "Adv. Ayesha Siddiqui",
      firm: "Siddiqui & Partners",
      phone: "0312-7778889",
      email: "ayesha@siddiquilaw.pk",
      specialization: "Banking Recovery",
      barCouncilId: "SBC-2018-4567",
      activeCases: 12,
      totalFees: 1200000,
      pendingFees: 300000,
    },
    {
      id: "l5",
      tenantId: "1",
      name: "Adv. Imran Ahmed",
      firm: "Ahmed & Co. Advocates",
      phone: "0345-1112223",
      email: "imran@ahmedco.pk",
      specialization: "Civil Litigation",
      barCouncilId: "IBC-2010-8901",
      activeCases: 6,
      totalFees: 900000,
      pendingFees: 250000,
    },
  ];

  const filteredLawyers = mockLawyers.filter((lawyer) => {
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
      .slice(0, 2);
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
                <Input id="name" placeholder="e.g., Adv. Ahmad Ali" data-testid="input-lawyer-name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="firm">Law Firm</Label>
                <Input id="firm" placeholder="e.g., Ali & Associates" data-testid="input-lawyer-firm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" placeholder="0300-1234567" data-testid="input-lawyer-phone" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="email@example.com" data-testid="input-lawyer-email" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="specialization">Specialization</Label>
                <Input id="specialization" placeholder="e.g., Banking & Finance Law" data-testid="input-lawyer-specialization" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="barId">Bar Council ID</Label>
                <Input id="barId" placeholder="e.g., KBC-2020-1234" data-testid="input-lawyer-barid" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsAddOpen(false)} data-testid="button-save-lawyer">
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
                      <DropdownMenuItem>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Briefcase className="h-4 w-4 mr-2" />
                        View Cases
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {lawyer.specialization && (
                  <Badge variant="secondary" className="mt-3">
                    {lawyer.specialization}
                  </Badge>
                )}

                <div className="mt-4 space-y-2 text-sm">
                  {lawyer.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{lawyer.phone}</span>
                    </div>
                  )}
                  {lawyer.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      <span className="truncate">{lawyer.email}</span>
                    </div>
                  )}
                  {lawyer.barCouncilId && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Scale className="h-3.5 w-3.5" />
                      <span className="font-mono text-xs">{lawyer.barCouncilId}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-semibold">{lawyer.activeCases || 0}</p>
                    <p className="text-xs text-muted-foreground">Cases</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">{formatPKR(lawyer.totalFees || 0).replace("PKR ", "")}</p>
                    <p className="text-xs text-muted-foreground">Total Fees</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-amber-600 dark:text-amber-400">
                      {formatPKR(lawyer.pendingFees || 0).replace("PKR ", "")}
                    </p>
                    <p className="text-xs text-muted-foreground">Pending</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="text-sm text-muted-foreground">
        Showing {filteredLawyers.length} of {mockLawyers.length} lawyers
      </div>
    </div>
  );
}

function LawyersSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>

      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-10 w-80" />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-24 mt-1" />
                </div>
              </div>
              <Skeleton className="h-6 w-40 mt-3" />
              <div className="mt-4 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-36" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
