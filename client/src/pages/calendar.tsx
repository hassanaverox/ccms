import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { ChevronLeft, ChevronRight, Plus, CalendarDays, List } from "lucide-react";
import { format, addMonths, subMonths, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from "date-fns";
import { cn, formatDate, getDaysUntil } from "@/lib/utils";
import type { HearingWithCase } from "@shared/schema";
import { Link } from "wouter";

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");

  const { data: hearings, isLoading } = useQuery<HearingWithCase[]>({
    queryKey: ["/api/hearings"],
  });

  const mockHearings: HearingWithCase[] = hearings || [
    {
      id: "h1",
      caseId: "1",
      hearingDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      courtRoom: "Court Room 5",
      judgeName: "Justice Rashid Ahmed",
      purpose: "Arguments on interim relief application",
      isCompleted: false,
      case: { id: "1", tenantId: "1", caseNumber: "BC-2024-0145", title: "HBL vs Muhammad Aslam Khan", caseType: "recovery", status: "in_progress", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
      court: { id: "c1", name: "Banking Court Karachi", tier: "banking_court", city: "Karachi" },
    },
    {
      id: "h2",
      caseId: "2",
      hearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      courtRoom: "Court Room 2",
      judgeName: "Justice Syed Hassan Shah",
      purpose: "Cross examination of witness",
      isCompleted: false,
      case: { id: "2", tenantId: "1", caseNumber: "HC-2024-0089", title: "MCB Bank vs Allied Industries Ltd", caseType: "mortgage", status: "adjourned", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
      court: { id: "c2", name: "Lahore High Court", tier: "high_court", city: "Lahore" },
    },
    {
      id: "h3",
      caseId: "3",
      hearingDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      courtRoom: "Court Room 8",
      judgeName: "Justice Amina Bibi",
      purpose: "Final arguments",
      isCompleted: false,
      case: { id: "3", tenantId: "1", caseNumber: "BC-2024-0167", title: "UBL vs Karachi Traders Association", caseType: "guarantee", status: "filed", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
      court: { id: "c3", name: "Banking Court Lahore", tier: "banking_court", city: "Lahore" },
    },
    {
      id: "h4",
      caseId: "4",
      hearingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      courtRoom: "Court Room 1",
      judgeName: "Justice Qazi Faez Isa",
      purpose: "Judgment reserved - pronouncement",
      isCompleted: false,
      case: { id: "4", tenantId: "1", caseNumber: "SC-2024-0012", title: "NBP vs Pakistan Steel Mills", caseType: "recovery", status: "reserved", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
      court: { id: "c4", name: "Supreme Court of Pakistan", tier: "supreme_court", city: "Islamabad" },
    },
    {
      id: "h5",
      caseId: "1",
      hearingDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      courtRoom: "Court Room 5",
      judgeName: "Justice Rashid Ahmed",
      purpose: "Evidence recording",
      isCompleted: false,
      case: { id: "1", tenantId: "1", caseNumber: "BC-2024-0145", title: "HBL vs Muhammad Aslam Khan", caseType: "recovery", status: "in_progress", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
      court: { id: "c1", name: "Banking Court Karachi", tier: "banking_court", city: "Karachi" },
    },
  ];

  const selectedDateHearings = selectedDate
    ? mockHearings.filter((h) => isSameDay(new Date(h.hearingDate), selectedDate))
    : [];

  const thisWeekHearings = mockHearings.filter((h) => {
    const days = getDaysUntil(h.hearingDate);
    return days >= 0 && days <= 7;
  });

  const getHearingsForDate = (date: Date) => {
    return mockHearings.filter((h) => isSameDay(new Date(h.hearingDate), date));
  };

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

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
          <Button data-testid="button-schedule-hearing">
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
                      onViewCase={() => {}}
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
            {mockHearings
              .filter(h => !h.isCompleted)
              .sort((a, b) => new Date(a.hearingDate).getTime() - new Date(b.hearingDate).getTime())
              .map((hearing) => (
                <HearingCard
                  key={hearing.id}
                  hearing={hearing}
                  onViewCase={() => {}}
                  onEdit={() => {}}
                  onAddNotes={() => {}}
                />
              ))
            }
          </CardContent>
        </Card>
      )}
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
