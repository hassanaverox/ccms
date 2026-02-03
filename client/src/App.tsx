/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Main Application Entry Point
 * 
 * This is the root React component for the Averox Legal frontend.
 * It sets up routing, authentication, theming, and the main layout.
 * 
 * @module App
 * @author Averox Ltd Development Team
 */

import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider, useQuery, useMutation } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { AuthProvider, useAuth } from "@/lib/use-permissions";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { GlobalSearch } from "@/components/global-search";
import { NotificationCenter } from "@/components/notification-center";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, LogOut } from "lucide-react";
import { Link } from "wouter";
import type { Tenant, AlertWithDetails } from "@shared/schema";

import Dashboard from "@/pages/dashboard";
import CasesPage from "@/pages/cases";
import CaseDetailPage from "@/pages/case-detail";
import CaseFormPage from "@/pages/case-form";
import CalendarPage from "@/pages/calendar";
import DocumentsPage from "@/pages/documents";
import AlertsPage from "@/pages/alerts";
import LawyersPage from "@/pages/lawyers";
import PendingApprovalsPage from "@/pages/pending-approvals";
import SettingsPage from "@/pages/settings";
import AdminSettingsPage from "@/pages/admin-settings";
import TrainingPage from "@/pages/training";
import DraftsPage from "@/pages/drafts";
import DraftEditorPage from "@/pages/draft-editor";
import LoginPage from "@/pages/login";
import ResetPasswordPage from "@/pages/reset-password";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/cases" component={CasesPage} />
      <Route path="/cases/new" component={CaseFormPage} />
      <Route path="/cases/:id" component={CaseDetailPage} />
      <Route path="/cases/:id/edit" component={CaseFormPage} />
      <Route path="/calendar" component={CalendarPage} />
      <Route path="/documents" component={DocumentsPage} />
      <Route path="/drafts" component={DraftsPage} />
      <Route path="/drafts/:id" component={DraftEditorPage} />
      <Route path="/alerts" component={AlertsPage} />
      <Route path="/lawyers" component={LawyersPage} />
      <Route path="/pending-approvals" component={PendingApprovalsPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/admin-settings" component={AdminSettingsPage} />
      <Route path="/training" component={TrainingPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppLayout() {
  const { isAuthenticated, isLoading: authLoading, logout, user } = useAuth();
  const [, setLocation] = useLocation();
  const [forceShowLogin, setForceShowLogin] = useState(false);

  const { data: tenants = [], isLoading: tenantsLoading } = useQuery<Tenant[]>({
    queryKey: ["/api/tenants"],
    enabled: isAuthenticated,
  });

  const { data: alerts = [], refetch: refetchAlerts } = useQuery<AlertWithDetails[]>({
    queryKey: ["/api/alerts"],
    refetchInterval: 30000,
    enabled: isAuthenticated,
  });

  const [currentTenantId, setCurrentTenantId] = useState<string | null>(null);
  const currentTenant = tenants.find(t => t.id === currentTenantId) || tenants[0] || null;

  useEffect(() => {
    if (tenants.length > 0 && !currentTenantId) {
      setCurrentTenantId(tenants[0].id);
    }
  }, [tenants, currentTenantId]);

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("PATCH", `/api/alerts/${id}/read`, {});
    },
    onSuccess: () => {
      refetchAlerts();
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("PATCH", `/api/alerts/${id}/dismiss`, {});
    },
    onSuccess: () => {
      refetchAlerts();
    },
  });

  const handleMarkRead = (id: string) => {
    markReadMutation.mutate(id);
  };

  const handleDismiss = (id: string) => {
    dismissMutation.mutate(id);
  };

  const handleMarkAllRead = async () => {
    const unreadAlerts = alerts.filter((a) => !a.isRead && !a.isDismissed);
    for (const alert of unreadAlerts) {
      await apiRequest("PATCH", `/api/alerts/${alert.id}/read`, {});
    }
    refetchAlerts();
  };

  const handleLogout = async () => {
    await logout();
    setForceShowLogin(true);
  };

  const handleLoginSuccess = () => {
    setForceShowLogin(false);
    queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    setLocation("/");
  };

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  if (authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="space-y-4 text-center">
          <Skeleton className="h-10 w-10 rounded-full mx-auto" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  // Check for reset password token in URL
  const urlParams = new URLSearchParams(window.location.search);
  const resetToken = urlParams.get("token");

  if (resetToken && window.location.pathname === "/reset-password") {
    return (
      <ResetPasswordPage 
        token={resetToken} 
        onSuccess={() => {
          window.history.replaceState({}, "", "/");
          setForceShowLogin(true);
        }}
      />
    );
  }

  if (!isAuthenticated || forceShowLogin) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (tenantsLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="space-y-4 text-center">
          <Skeleton className="h-10 w-10 rounded-full mx-auto" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full overflow-hidden">
        <AppSidebar user={user} />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 px-4 py-2 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
            <div className="flex items-center gap-3">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <GlobalSearch />
            </div>
            <div className="flex items-center gap-3">
              <Link href="/cases/new">
                <Button size="sm" className="hidden sm:flex" data-testid="button-quick-add-case">
                  <Plus className="h-4 w-4 mr-1" />
                  New Case
                </Button>
              </Link>
              <NotificationCenter
                alerts={alerts}
                onMarkRead={handleMarkRead}
                onDismiss={handleDismiss}
                onMarkAllRead={handleMarkAllRead}
              />
              <ThemeToggle />
              {currentTenant && (
                <div className="flex items-center gap-2 pl-2 border-l" data-testid="header-org-logo">
                  <Avatar className="h-7 w-7">
                    {currentTenant.logo && <AvatarImage src={currentTenant.logo} alt={currentTenant.shortName || currentTenant.name} />}
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {currentTenant.shortName?.slice(0, 2) || currentTenant.name?.slice(0, 2) || "ORG"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium hidden md:block">{currentTenant.shortName || currentTenant.name}</span>
                </div>
              )}
              <Button
                size="icon"
                variant="ghost"
                onClick={handleLogout}
                title={`Logout ${user?.fullName || ''}`}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>
          <main className="flex-1 overflow-auto bg-background">
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <AppLayout />
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
