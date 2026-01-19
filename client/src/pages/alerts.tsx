import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Bell, 
  Calendar, 
  AlertCircle, 
  FileText, 
  Check, 
  X, 
  Clock,
  Filter,
  CheckCheck
} from "lucide-react";
import { formatDateTime, formatDate, getDaysUntil, cn } from "@/lib/utils";
import { Link } from "wouter";
import type { AlertWithDetails } from "@shared/schema";

const alertTypeIcons = {
  hearing_reminder: Calendar,
  deadline: AlertCircle,
  custom: FileText,
};

const alertTypeLabels = {
  hearing_reminder: "Hearing Reminder",
  deadline: "Deadline",
  custom: "Custom Alert",
};

export default function AlertsPage() {
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);

  const { data: alerts, isLoading } = useQuery<AlertWithDetails[]>({
    queryKey: ["/api/alerts"],
  });

  const mockAlerts: AlertWithDetails[] = alerts || [
    {
      id: "a1",
      tenantId: "1",
      caseId: "1",
      hearingId: "h1",
      title: "Upcoming Hearing Tomorrow",
      message: "HBL vs Muhammad Aslam Khan - Arguments on interim relief at Banking Court Karachi, Court Room 5",
      alertType: "hearing_reminder",
      alertDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      isRead: false,
      isDismissed: false,
      createdAt: new Date(),
      case: { id: "1", tenantId: "1", caseNumber: "BC-2024-0145", title: "HBL vs Muhammad Aslam Khan", caseType: "recovery", status: "in_progress", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
    },
    {
      id: "a2",
      tenantId: "1",
      caseId: "2",
      hearingId: "h2",
      title: "Hearing in 2 Days",
      message: "MCB Bank vs Allied Industries - Cross examination at Lahore High Court",
      alertType: "hearing_reminder",
      alertDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      isRead: false,
      isDismissed: false,
      createdAt: new Date(),
      case: { id: "2", tenantId: "1", caseNumber: "HC-2024-0089", title: "MCB Bank vs Allied Industries Ltd", caseType: "mortgage", status: "adjourned", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
    },
    {
      id: "a3",
      tenantId: "1",
      caseId: "1",
      title: "Document Submission Deadline",
      message: "Submit rejoinder affidavit for BC-2024-0145 by this Friday",
      alertType: "deadline",
      alertDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      isRead: false,
      isDismissed: false,
      createdAt: new Date(),
      case: { id: "1", tenantId: "1", caseNumber: "BC-2024-0145", title: "HBL vs Muhammad Aslam Khan", caseType: "recovery", status: "in_progress", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
    },
    {
      id: "a4",
      tenantId: "1",
      caseId: "4",
      hearingId: "h4",
      title: "Supreme Court Hearing Next Week",
      message: "NBP vs Pakistan Steel Mills - Judgment pronouncement at Supreme Court",
      alertType: "hearing_reminder",
      alertDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      isRead: true,
      isDismissed: false,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      case: { id: "4", tenantId: "1", caseNumber: "SC-2024-0012", title: "NBP vs Pakistan Steel Mills", caseType: "recovery", status: "reserved", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
    },
    {
      id: "a5",
      tenantId: "1",
      caseId: "3",
      title: "Lawyer Fee Payment Due",
      message: "Payment of PKR 100,000 due for Adv. Zafar Ali Khan in case BC-2024-0167",
      alertType: "custom",
      alertDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      isRead: true,
      isDismissed: false,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      case: { id: "3", tenantId: "1", caseNumber: "BC-2024-0167", title: "UBL vs Karachi Traders Association", caseType: "guarantee", status: "filed", litigationStatus: "active", createdAt: new Date(), updatedAt: new Date() },
    },
  ];

  const filteredAlerts = mockAlerts.filter((alert) => {
    if (alert.isDismissed) return false;
    
    const matchesReadFilter = 
      filter === "all" || 
      (filter === "unread" && !alert.isRead) ||
      (filter === "read" && alert.isRead);
    
    const matchesTypeFilter = 
      typeFilter === "all" || 
      alert.alertType === typeFilter;
    
    return matchesReadFilter && matchesTypeFilter;
  });

  const unreadCount = mockAlerts.filter(a => !a.isRead && !a.isDismissed).length;
  const urgentCount = mockAlerts.filter(a => !a.isDismissed && getDaysUntil(a.alertDate) <= 2).length;

  const toggleSelectAll = () => {
    if (selectedAlerts.length === filteredAlerts.length) {
      setSelectedAlerts([]);
    } else {
      setSelectedAlerts(filteredAlerts.map(a => a.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedAlerts(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  if (isLoading) {
    return <AlertsSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Alerts & Reminders</h1>
          <p className="text-muted-foreground">
            Stay on top of important dates and deadlines
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="text-sm">
            {unreadCount} unread
          </Badge>
          {urgentCount > 0 && (
            <Badge variant="destructive" className="text-sm">
              {urgentCount} urgent
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className={cn("cursor-pointer hover-elevate", filter === "all" && "ring-2 ring-primary")} onClick={() => setFilter("all")}>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-md bg-primary/10">
              <Bell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{mockAlerts.filter(a => !a.isDismissed).length}</p>
              <p className="text-sm text-muted-foreground">Total Alerts</p>
            </div>
          </CardContent>
        </Card>

        <Card className={cn("cursor-pointer hover-elevate", filter === "unread" && "ring-2 ring-primary")} onClick={() => setFilter("unread")}>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-md bg-amber-100 dark:bg-amber-900/30">
              <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{unreadCount}</p>
              <p className="text-sm text-muted-foreground">Unread</p>
            </div>
          </CardContent>
        </Card>

        <Card className={cn("cursor-pointer hover-elevate")} onClick={() => setFilter("all")}>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-md bg-red-100 dark:bg-red-900/30">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{urgentCount}</p>
              <p className="text-sm text-muted-foreground">Due Soon (48hrs)</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={selectedAlerts.length === filteredAlerts.length && filteredAlerts.length > 0}
                onCheckedChange={toggleSelectAll}
                data-testid="checkbox-select-all"
              />
              <span className="text-sm text-muted-foreground">
                {selectedAlerts.length > 0 ? `${selectedAlerts.length} selected` : "Select all"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {selectedAlerts.length > 0 && (
                <>
                  <Button variant="outline" size="sm" data-testid="button-mark-read">
                    <Check className="h-4 w-4 mr-1" />
                    Mark Read
                  </Button>
                  <Button variant="outline" size="sm" data-testid="button-dismiss">
                    <X className="h-4 w-4 mr-1" />
                    Dismiss
                  </Button>
                </>
              )}
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-44" data-testid="select-type-filter">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="hearing_reminder">Hearing Reminders</SelectItem>
                  <SelectItem value="deadline">Deadlines</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="divide-y">
          {filteredAlerts.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No alerts</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {filter === "unread" ? "All caught up!" : "No alerts to display"}
              </p>
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const Icon = alertTypeIcons[alert.alertType as keyof typeof alertTypeIcons] || Bell;
              const daysUntil = getDaysUntil(alert.alertDate);
              const isUrgent = daysUntil >= 0 && daysUntil <= 2;
              
              return (
                <div
                  key={alert.id}
                  className={cn(
                    "flex items-start gap-4 py-4 px-2 -mx-2 rounded-md transition-colors",
                    !alert.isRead && "bg-primary/5",
                    isUrgent && "border-l-4 border-l-amber-500 pl-4"
                  )}
                  data-testid={`alert-${alert.id}`}
                >
                  <Checkbox
                    checked={selectedAlerts.includes(alert.id)}
                    onCheckedChange={() => toggleSelect(alert.id)}
                    className="mt-1"
                    data-testid={`checkbox-alert-${alert.id}`}
                  />
                  
                  <div className={cn(
                    "p-2 rounded-md flex-shrink-0",
                    alert.alertType === "hearing_reminder" && "bg-blue-100 dark:bg-blue-900/30",
                    alert.alertType === "deadline" && "bg-amber-100 dark:bg-amber-900/30",
                    alert.alertType === "custom" && "bg-gray-100 dark:bg-gray-800"
                  )}>
                    <Icon className={cn(
                      "h-4 w-4",
                      alert.alertType === "hearing_reminder" && "text-blue-600 dark:text-blue-400",
                      alert.alertType === "deadline" && "text-amber-600 dark:text-amber-400",
                      alert.alertType === "custom" && "text-muted-foreground"
                    )} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={cn("font-medium", !alert.isRead && "font-semibold")}>
                        {alert.title}
                      </p>
                      <Badge variant="outline" className="text-xs">
                        {alertTypeLabels[alert.alertType as keyof typeof alertTypeLabels]}
                      </Badge>
                      {isUrgent && (
                        <Badge variant="destructive" className="text-xs">
                          Urgent
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {alert.message}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(alert.alertDate)}
                      </span>
                      {alert.case && (
                        <Link href={`/cases/${alert.case.id}`}>
                          <span className="hover:underline cursor-pointer">
                            {alert.case.caseNumber}
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-mark-read-${alert.id}`}>
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-dismiss-${alert.id}`}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AlertsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-16 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-start gap-4 py-4 border-b last:border-0">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-10 w-10 rounded-md" />
              <div className="flex-1">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-3 w-32 mt-2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
