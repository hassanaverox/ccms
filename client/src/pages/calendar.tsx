/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Calendar Page - Hearing schedule and court date management
 * @module pages/calendar
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { HearingCard } from "@/components/hearing-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, List } from "lucide-react";
import { format, addMonths, subMonths, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from "date-fns";
import { cn, formatDate, getDaysUntil } from "@/lib/utils";
import type { HearingWithCase, Case } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [, navigate] = useLocation();
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: hearings = [], isLoading } = useQuery<HearingWithCase[]>({
    queryKey: ["/api/hearings"],
  });

  const { data: cases = [] } = useQuery<Case[]>({
    queryKey: ["/api/cases"],
  });

  const createHearingMutation = useMutation({
    mutationFn: async (data: {
      caseId: string;
      hearingDate: string;
      purpose: string;
      judgeName: string;
      notes?: string;
    }) => {
      return apiRequest("POST", "/api/hearings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hearings"] });
      setScheduleDialogOpen(false);
      toast({
        title: "Hearing Scheduled",
        description: "The hearing has been added to the calendar.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to schedule hearing. Please try again.",
        variant: "destructive",
      });
    },
  });

  const selectedDateHearings = selectedDate
    ? hearings.filter((h) => isSameDay(new Date(h.hearingDate), selectedDate))
    : [];

  const thisWeekHearings = hearings.filter((h) => {
    const days = getDaysUntil(h.hearingDate);
    return days >= 0 && days <= 7;
  });

  const getHearingsForDate = (date: Date) => {
    return hearings.filter((h) => isSameDay(new Date(h.hearingDate), date));
  };

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const handleScheduleHearing = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const caseId = formData.get("caseId") as string;
    const hearingDate = formData.get("hearingDate") as string;
    const purpose = formData.get("purpose") as string;
    const judgeName = formData.get("judgeName") as string;
    const notes = formData.get("notes") as string;

    if (!caseId || !hearingDate || !purpose) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    createHearingMutation.mutate({
      caseId,
      hearingDate,
      purpose,
      judgeName: judgeName || "",
      notes: notes || undefined,
    });
  };

  if (isLoading) {
    return <CalendarSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Calendar</h1>
          <p className="text-muted-foreground">
            Manage hearing schedules and court dates
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border p-1">
            <Button
              variant={viewMode === "calendar" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("calendar")}
              data-testid="button-view-calendar"
            >
              <CalendarDays className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
              data-testid="button-view-list"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
          <Button 
            onClick={() => setScheduleDialogOpen(true)}
            data-testid="button-schedule-hearing"
          >
            <Plus className="h-4 w-4 mr-2" />
            Schedule Hearing
          </Button>
        </div>
      </div>

      {viewMode === "calendar" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  data-testid="button-prev-month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h2 className="text-lg font-semibold w-40 text-center">
                  {format(currentMonth, "MMMM yyyy")}
                </h2>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  data-testid="button-next-month"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCurrentMonth(new Date());
                  setSelectedDate(new Date());
                }}
                data-testid="button-today"
              >
                Today
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1 mb-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-20" />
                ))}
                {daysInMonth.map((day) => {
                  const dayHearings = getHearingsForDate(day);
                  const isSelected = selectedDate && isSameDay(day, selectedDate);
                  
                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedDate(day)}
                      className={cn(
                        "h-20 p-1 rounded-md text-left transition-colors hover-elevate",
                        isToday(day) && "bg-primary/10",
                        isSelected && "ring-2 ring-primary",
                        "border border-transparent hover:border-border"
                      )}
                      data-testid={`calendar-day-${format(day, "yyyy-MM-dd")}`}
                    >
                      <div className={cn(
                        "text-sm font-medium mb-1",
                        isToday(day) && "text-primary"
                      )}>
                        {format(day, "d")}
                      </div>
                      <div className="space-y-0.5">
                        {dayHearings.slice(0, 2).map((h) => (
                          <div
                            key={h.id}
                            className="text-xs px-1 py-0.5 rounded bg-primary/20 text-primary truncate"
                          >
                            {h.case?.caseNumber}
                          </div>
                        ))}
                        {dayHearings.length > 2 && (
                          <div className="text-xs text-muted-foreground px-1">
                            +{dayHearings.length - 2} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">
                  {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Select a date"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedDateHearings.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No hearings scheduled
                  </p>
                ) : (
                  selectedDateHearings.map((hearing) => (
                    <HearingCard 
                      key={hearing.id} 
                      hearing={hearing} 
                      compact
                      onViewCase={() => navigate(`/cases/${hearing.caseId}`)}
                    />
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">This Week</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {thisWeekHearings.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No hearings this week
                    </p>
                  ) : (
                    thisWeekHearings.map((hearing) => (
                      <div 
                        key={hearing.id}
                        className="flex items-center gap-3 p-2 rounded-md hover-elevate cursor-pointer"
                        onClick={() => setSelectedDate(new Date(hearing.hearingDate))}
                        data-testid={`week-hearing-${hearing.id}`}
                      >
                        <div className="text-center">
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(hearing.hearingDate), "EEE")}
                          </div>
                          <div className="text-lg font-semibold">
                            {format(new Date(hearing.hearingDate), "d")}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {hearing.case?.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {hearing.court?.name}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Hearings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {hearings
              .filter(h => !h.isCompleted)
              .sort((a, b) => new Date(a.hearingDate).getTime() - new Date(b.hearingDate).getTime())
              .map((hearing) => (
                <HearingCard
                  key={hearing.id}
                  hearing={hearing}
                  onViewCase={() => navigate(`/cases/${hearing.caseId}`)}
                />
              ))
            }
          </CardContent>
        </Card>
      )}

      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule New Hearing</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleScheduleHearing} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="caseId">Case *</Label>
              <Select name="caseId" required>
                <SelectTrigger data-testid="select-case">
                  <SelectValue placeholder="Select a case" />
                </SelectTrigger>
                <SelectContent>
                  {cases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.caseNumber} - {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hearingDate">Hearing Date *</Label>
              <Input
                type="date"
                name="hearingDate"
                required
                defaultValue={selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""}
                data-testid="input-hearing-date"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose *</Label>
              <Select name="purpose" required>
                <SelectTrigger data-testid="select-purpose">
                  <SelectValue placeholder="Select purpose" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Initial Hearing">Initial Hearing</SelectItem>
                  <SelectItem value="Arguments">Arguments</SelectItem>
                  <SelectItem value="Evidence">Evidence</SelectItem>
                  <SelectItem value="Witness Examination">Witness Examination</SelectItem>
                  <SelectItem value="Final Arguments">Final Arguments</SelectItem>
                  <SelectItem value="Judgment">Judgment</SelectItem>
                  <SelectItem value="Order">Order</SelectItem>
                  <SelectItem value="Miscellaneous">Miscellaneous</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="judgeName">Judge Name</Label>
              <Input
                type="text"
                name="judgeName"
                placeholder="e.g., Justice Ahmed Khan"
                data-testid="input-judge-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                name="notes"
                placeholder="Additional notes about this hearing..."
                rows={3}
                data-testid="input-notes"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setScheduleDialogOpen(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createHearingMutation.isPending}
                data-testid="button-submit-hearing"
              >
                {createHearingMutation.isPending ? "Scheduling..." : "Schedule Hearing"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <Skeleton className="h-96 w-full" />
          </CardContent>
        </Card>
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
