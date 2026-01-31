/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Cases List Page
 * 
 * Displays all court cases with filtering and search:
 * - Case listing with pagination
 * - Status and court type filtering
 * - Quick search by case number/title
 * - Export functionality
 * 
 * @module pages/cases
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Eye, 
  Edit, 
  FileText,
  Calendar,
  SlidersHorizontal,
  X
} from "lucide-react";
import { formatPKR, formatDate, getCourtTierLabel, cn } from "@/lib/utils";
import type { CaseWithDetails, Court, Lawyer } from "@shared/schema";
import { caseStatuses, caseTypes, courtTiers, pakistaniCities, priorities } from "@shared/schema";

export default function CasesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [courtFilter, setCourtFilter] = useState<string>("all");
  const [lawyerFilter, setLawyerFilter] = useState<string>("all");
  const [cityFilter, setCityFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  const { data: cases = [], isLoading } = useQuery<CaseWithDetails[]>({
    queryKey: ["/api/cases"],
  });

  const { data: lawyers = [] } = useQuery<Lawyer[]>({
    queryKey: ["/api/lawyers"],
  });

  // Get unique cities from cases for the city filter
  const availableCities = Array.from(new Set(cases.map(c => c.court?.city).filter(Boolean))) as string[];

  const filteredCases = cases.filter((c) => {
    const matchesSearch = searchQuery === "" || 
      c.caseNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.judgeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.lawyer?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.accountNumber?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesType = typeFilter === "all" || c.caseType === typeFilter;
    const matchesCourt = courtFilter === "all" || c.court?.tier === courtFilter;
    const matchesLawyer = lawyerFilter === "all" || c.lawyerId === lawyerFilter;
    const matchesCity = cityFilter === "all" || c.court?.city === cityFilter;
    const matchesPriority = priorityFilter === "all" || c.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesType && matchesCourt && matchesLawyer && matchesCity && matchesPriority;
  });

  const activeFiltersCount = [statusFilter, typeFilter, courtFilter, lawyerFilter, cityFilter, priorityFilter].filter(f => f !== "all").length;

  const clearFilters = () => {
    setStatusFilter("all");
    setTypeFilter("all");
    setLawyerFilter("all");
    setCityFilter("all");
    setPriorityFilter("all");
    setCourtFilter("all");
    setSearchQuery("");
  };

  if (isLoading) {
    return <CasesPageSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Cases</h1>
          <p className="text-muted-foreground">
            Manage and track all litigation cases
          </p>
        </div>
        <Link href="/cases/new">
          <Button data-testid="button-new-case">
            <Plus className="h-4 w-4 mr-2" />
            New Case
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by case number, title, or judge..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-cases"
                />
              </div>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className={cn(showFilters && "bg-accent")}
                data-testid="button-toggle-filters"
              >
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                Filters
                {activeFiltersCount > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {activeFiltersCount}
                  </Badge>
                )}
              </Button>
            </div>

            {showFilters && (
              <div className="flex items-center gap-3 flex-wrap p-3 bg-muted/50 rounded-md">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40" data-testid="select-status-filter">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {caseStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-40" data-testid="select-type-filter">
                    <SelectValue placeholder="Case Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {caseTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={courtFilter} onValueChange={setCourtFilter}>
                  <SelectTrigger className="w-44" data-testid="select-court-filter">
                    <SelectValue placeholder="Court Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Courts</SelectItem>
                    {courtTiers.map((tier) => (
                      <SelectItem key={tier} value={tier}>
                        {getCourtTierLabel(tier)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={lawyerFilter} onValueChange={setLawyerFilter}>
                  <SelectTrigger className="w-48" data-testid="select-lawyer-filter">
                    <SelectValue placeholder="Assigned Lawyer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Lawyers</SelectItem>
                    {lawyers.map((lawyer) => (
                      <SelectItem key={lawyer.id} value={lawyer.id}>
                        {lawyer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger className="w-40" data-testid="select-city-filter">
                    <SelectValue placeholder="City" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cities</SelectItem>
                    {availableCities.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="w-36" data-testid="select-priority-filter">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    {priorities.map((priority) => (
                      <SelectItem key={priority} value={priority}>
                        {priority.charAt(0).toUpperCase() + priority.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    data-testid="button-clear-filters"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Case No.</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Court</TableHead>
                <TableHead>Judge</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Next Hearing</TableHead>
                <TableHead className="text-right">Claim (PKR)</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCases.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No cases found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                filteredCases.map((caseItem) => (
                  <TableRow key={caseItem.id} data-testid={`case-row-${caseItem.id}`}>
                    <TableCell className="font-mono text-sm">
                      {caseItem.caseNumber}
                    </TableCell>
                    <TableCell>
                      <Link href={`/cases/${caseItem.id}`}>
                        <span className="font-medium hover:underline cursor-pointer">
                          {caseItem.title}
                        </span>
                      </Link>
                      <p className="text-xs text-muted-foreground capitalize mt-0.5">
                        {caseItem.caseType}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{caseItem.court?.tier ? getCourtTierLabel(caseItem.court.tier) : "-"}</p>
                      <p className="text-xs text-muted-foreground">
                        {caseItem.court?.city}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {caseItem.judgeName || "-"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={caseItem.status} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={caseItem.priority || "medium"} type="priority" />
                    </TableCell>
                    <TableCell className="text-sm">
                      {caseItem.nextHearingDate ? formatDate(caseItem.nextHearingDate) : "-"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {formatPKR(caseItem.claimAmount)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-case-menu-${caseItem.id}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <Link href={`/cases/${caseItem.id}`}>
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                          </Link>
                          <Link href={`/cases/${caseItem.id}/edit`}>
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Case
                            </DropdownMenuItem>
                          </Link>
                          <Link href={`/cases/${caseItem.id}?tab=documents`}>
                            <DropdownMenuItem>
                              <FileText className="h-4 w-4 mr-2" />
                              Documents
                            </DropdownMenuItem>
                          </Link>
                          <Link href={`/cases/${caseItem.id}?tab=hearings`}>
                            <DropdownMenuItem>
                              <Calendar className="h-4 w-4 mr-2" />
                              Hearings
                            </DropdownMenuItem>
                          </Link>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p>Showing {filteredCases.length} of {cases.length} cases</p>
      </div>
    </div>
  );
}

function CasesPageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-28" />
      </div>

      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>

      <Card>
        <div className="p-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 py-4 border-b last:border-0">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-48 flex-1" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
