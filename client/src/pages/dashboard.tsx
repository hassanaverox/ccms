import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { HearingCard } from "@/components/hearing-card";
import { 
  Briefcase, 
  Gavel, 
  Calendar, 
  AlertTriangle, 
  TrendingUp, 
  Plus,
  ArrowRight,
  Clock
} from "lucide-react";
import { formatPKR, formatDate, getDaysUntil } from "@/lib/utils";
import { Link } from "wouter";
import type { DashboardMetrics, HearingWithCase, CaseWithDetails } from "@shared/schema";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export default function Dashboard() {
  const { data: metrics, isLoading } = useQuery<DashboardMetrics>({
    queryKey: ["/api/dashboard/metrics"],
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const mockMetrics: DashboardMetrics = metrics || {
    totalCases: 156,
    activeCases: 89,
    pendingHearings: 23,
    upcomingThisWeek: 8,
    criticalAlerts: 3,
    totalClaimAmount: 245000000,
    recoveredAmount: 78500000,
    casesByStatus: [
      { status: "Filed", count: 28 },
      { status: "In Progress", count: 45 },
      { status: "Adjourned", count: 16 },
      { status: "Decided", count: 42 },
      { status: "Appeal", count: 12 },
      { status: "Closed", count: 13 },
    ],
    casesByType: [
      { type: "Recovery", count: 68 },
      { type: "Mortgage", count: 34 },
      { type: "Guarantee", count: 22 },
      { type: "Writ", count: 18 },
      { type: "Execution", count: 14 },
    ],
    recentCases: [
      {
        id: "1",
        tenantId: "1",
        caseNumber: "BC-2024-0145",
        title: "HBL vs Muhammad Aslam Khan",
        caseType: "recovery",
        status: "in_progress",
        litigationStatus: "active",
        priority: "high",
        judgeName: "Justice Rashid Ahmed",
        claimAmount: "15000000",
        nextHearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "2",
        tenantId: "1",
        caseNumber: "HC-2024-0089",
        title: "MCB Bank vs Allied Industries Ltd",
        caseType: "mortgage",
        status: "adjourned",
        litigationStatus: "active",
        priority: "medium",
        judgeName: "Justice Syed Hassan Shah",
        claimAmount: "45000000",
        nextHearingDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "3",
        tenantId: "1",
        caseNumber: "BC-2024-0167",
        title: "UBL vs Karachi Traders Association",
        caseType: "guarantee",
        status: "filed",
        litigationStatus: "active",
        priority: "low",
        judgeName: "Justice Amina Bibi",
        claimAmount: "8500000",
        nextHearingDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as CaseWithDetails[],
    upcomingHearings: [
      {
        id: "h1",
        caseId: "1",
        hearingDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        courtRoom: "Court Room 5",
        judgeName: "Justice Rashid Ahmed",
        purpose: "Arguments on interim relief",
        isCompleted: false,
        case: {
          id: "1",
          tenantId: "1",
          caseNumber: "BC-2024-0145",
          title: "HBL vs Muhammad Aslam Khan",
          caseType: "recovery",
          status: "in_progress",
          litigationStatus: "active",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      {
        id: "h2",
        caseId: "2",
        hearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        courtRoom: "Court Room 2",
        judgeName: "Justice Syed Hassan Shah",
        purpose: "Cross examination of witness",
        isCompleted: false,
        case: {
          id: "2",
          tenantId: "1",
          caseNumber: "HC-2024-0089",
          title: "MCB Bank vs Allied Industries Ltd",
          caseType: "mortgage",
          status: "adjourned",
          litigationStatus: "active",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      {
        id: "h3",
        caseId: "3",
        hearingDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        courtRoom: "Court Room 8",
        judgeName: "Justice Amina Bibi",
        purpose: "Final arguments",
        isCompleted: false,
        case: {
          id: "3",
          tenantId: "1",
          caseNumber: "BC-2024-0167",
          title: "UBL vs Karachi Traders Association",
          caseType: "guarantee",
          status: "filed",
          litigationStatus: "active",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
    ] as HearingWithCase[],
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your litigation portfolio</p>
        </div>
        <Link href="/cases/new">
          <Button data-testid="button-new-case">
            <Plus className="h-4 w-4 mr-2" />
            New Case
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Cases"
          value={mockMetrics.totalCases}
          subtitle={`${mockMetrics.activeCases} active`}
          icon={Briefcase}
          trend={{ value: 12, isPositive: true }}
        />
        <MetricCard
          title="Pending Hearings"
          value={mockMetrics.pendingHearings}
          subtitle={`${mockMetrics.upcomingThisWeek} this week`}
          icon={Gavel}
        />
        <MetricCard
          title="Total Claims"
          value={formatPKR(mockMetrics.totalClaimAmount)}
          subtitle={`${formatPKR(mockMetrics.recoveredAmount)} recovered`}
          icon={TrendingUp}
        />
        <MetricCard
          title="Critical Alerts"
          value={mockMetrics.criticalAlerts}
          subtitle="Requires attention"
          icon={AlertTriangle}
          iconClassName="bg-destructive/10"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
            <div>
              <CardTitle className="text-lg font-semibold">Cases by Status</CardTitle>
              <CardDescription>Distribution across all courts</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mockMetrics.casesByStatus} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="status" 
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <YAxis 
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold">Cases by Type</CardTitle>
            <CardDescription>Category breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mockMetrics.casesByType}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {mockMetrics.casesByType.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
            <div>
              <CardTitle className="text-lg font-semibold">Recent Cases</CardTitle>
              <CardDescription>Latest case filings and updates</CardDescription>
            </div>
            <Link href="/cases">
              <Button variant="ghost" size="sm" data-testid="button-view-all-cases">
                View All
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {mockMetrics.recentCases.map((caseItem) => (
              <Link key={caseItem.id} href={`/cases/${caseItem.id}`}>
                <div 
                  className="flex items-start justify-between gap-4 p-3 rounded-md hover-elevate cursor-pointer border"
                  data-testid={`case-item-${caseItem.id}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm text-muted-foreground">
                        {caseItem.caseNumber}
                      </span>
                      <StatusBadge status={caseItem.status} />
                      <StatusBadge status={caseItem.priority || "medium"} type="priority" />
                    </div>
                    <p className="font-medium mt-1 truncate">{caseItem.title}</p>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span>{formatPKR(caseItem.claimAmount)}</span>
                      {caseItem.nextHearingDate && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(caseItem.nextHearingDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
            <div>
              <CardTitle className="text-lg font-semibold">Upcoming Hearings</CardTitle>
              <CardDescription>Next 7 days schedule</CardDescription>
            </div>
            <Link href="/calendar">
              <Button variant="ghost" size="sm" data-testid="button-view-calendar">
                View Calendar
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {mockMetrics.upcomingHearings.map((hearing) => (
              <HearingCard 
                key={hearing.id} 
                hearing={hearing} 
                compact 
                onViewCase={() => {}}
              />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-10 w-28" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16 mt-2" />
              <Skeleton className="h-4 w-32 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
