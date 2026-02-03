/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Application Sidebar Component
 * 
 * Main navigation sidebar with:
 * - Dashboard, Cases, Calendar, Documents sections
 * - Lawyers and Alerts navigation
 * - Admin settings access (for authorized users)
 * - User profile display
 * 
 * @module components/app-sidebar
 * @author Averox Ltd Development Team
 */

import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Briefcase,
  Calendar,
  FileText,
  Bell,
  Settings,
  Scale,
  Shield,
  ClipboardCheck,
  GraduationCap,
  PenLine,
} from "lucide-react";
import averoxLogo from "@assets/averox_logo_origingal_file_1768895505113.png";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/use-permissions";

interface UserInfo {
  id?: string;
  fullName?: string;
  email?: string;
  profilePhoto?: string | null;
}

const mainNavItems = [
  { title: "Dashboard", icon: LayoutDashboard, href: "/" },
  { title: "Cases", icon: Briefcase, href: "/cases" },
  { title: "Calendar", icon: Calendar, href: "/calendar" },
  { title: "Documents", icon: FileText, href: "/documents" },
  { title: "Drafts", icon: PenLine, href: "/drafts" },
  { title: "Alerts", icon: Bell, href: "/alerts" },
];

const baseManagementItems = [
  { title: "Lawyers", icon: Scale, href: "/lawyers" },
  { title: "Settings", icon: Settings, href: "/settings" },
  { title: "Admin Settings", icon: Shield, href: "/admin-settings" },
];

interface AppSidebarProps {
  user?: UserInfo | null;
}

export function AppSidebar({ user }: AppSidebarProps) {
  const [location] = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { hasPermission, permissions } = useAuth();

  // Fetch pending approvals count for the current user
  const { data: pendingApprovals = [] } = useQuery<any[]>({
    queryKey: ["/api/users", user?.id, "pending-approvals"],
    queryFn: async () => {
      if (!user?.id) return [];
      const res = await fetch(`/api/users/${user.id}/pending-approvals`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!user?.id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const pendingApprovalsCount = pendingApprovals.length;
  
  // Check if user has admin permissions - must be able to CREATE/UPDATE users (not just read)
  // hierarchyLevel >= 80 corresponds to admin/super_admin roles
  const isSuperAdmin = permissions?.roleName === "super_admin";
  const isAdmin = isSuperAdmin || (permissions?.hierarchyLevel && permissions.hierarchyLevel >= 80);
  const canManageLawyers = isSuperAdmin || hasPermission("lawyers", "read");
  
  // Build management items based on permissions
  const managementItems = [
    // Lawyers - only show if user can read lawyers
    ...(canManageLawyers ? [{ title: "Lawyers", icon: Scale, href: "/lawyers" }] : []),
    // Pending Approvals - only show if user has pending approvals
    ...(pendingApprovalsCount > 0 ? [{ title: "Pending Approvals", icon: ClipboardCheck, href: "/pending-approvals", badge: pendingApprovalsCount }] : []),
    // Settings - show to all authenticated users (their own settings)
    { title: "Settings", icon: Settings, href: "/settings" },
    // Training Guide - show to all authenticated users
    { title: "Training Guide", icon: GraduationCap, href: "/training" },
    // Admin Settings - only show to admins (hierarchyLevel >= 80)
    ...(isAdmin ? [{ title: "Admin Settings", icon: Shield, href: "/admin-settings" }] : []),
  ];

  const userInitials = user?.fullName
    ? user.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className={cn("p-2", isCollapsed && "p-1")}>
          {!isCollapsed && (
            <div className="flex flex-col items-center gap-1 px-2">
              <img 
                src={averoxLogo} 
                alt="Averox" 
                className="h-8 object-contain"
              />
              <p className="text-xs text-muted-foreground">Court Management</p>
            </div>
          )}
          {isCollapsed && (
            <div className="flex justify-center">
              <img 
                src={averoxLogo} 
                alt="Averox" 
                className="h-6 w-6 object-contain"
              />
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => {
                const isActive = location === item.href || 
                  (item.href !== "/" && location.startsWith(item.href));
                
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <Link href={item.href} data-testid={`nav-${item.title.toLowerCase()}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {managementItems.map((item) => {
                const isActive = location === item.href || 
                  (item.href !== "/" && location.startsWith(item.href));
                const itemBadge = 'badge' in item ? (item as any).badge : undefined;
                
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <Link href={item.href} data-testid={`nav-${item.title.toLowerCase().replace(' ', '-')}`}>
                        <item.icon className="h-4 w-4" />
                        <span className="flex-1">{item.title}</span>
                        {itemBadge && (
                          <Badge variant="destructive" className="ml-auto h-5 min-w-[20px] px-1.5 text-xs">
                            {itemBadge}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-auto py-2" data-testid="sidebar-user-profile">
              <Avatar className="h-7 w-7">
                {user?.profilePhoto && <AvatarImage src={user.profilePhoto} alt={user.fullName || "User"} />}
                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium truncate">{user?.fullName || "User"}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email || ""}</p>
                </div>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
