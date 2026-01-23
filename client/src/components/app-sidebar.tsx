import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Briefcase,
  Calendar,
  FileText,
  Bell,
  Settings,
  Users,
  Scale,
  ChevronRight,
  Shield,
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
import { TenantSwitcher } from "@/components/tenant-switcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Tenant } from "@shared/schema";

const mainNavItems = [
  { title: "Dashboard", icon: LayoutDashboard, href: "/" },
  { title: "Cases", icon: Briefcase, href: "/cases" },
  { title: "Calendar", icon: Calendar, href: "/calendar" },
  { title: "Documents", icon: FileText, href: "/documents" },
  { title: "Alerts", icon: Bell, href: "/alerts" },
];

const managementItems = [
  { title: "Lawyers", icon: Scale, href: "/lawyers" },
  { title: "Settings", icon: Settings, href: "/settings" },
  { title: "Admin Settings", icon: Shield, href: "/admin-settings" },
];

interface AppSidebarProps {
  tenants: Tenant[];
  currentTenant: Tenant | null;
  onTenantChange: (tenant: Tenant) => void;
}

export function AppSidebar({ tenants, currentTenant, onTenantChange }: AppSidebarProps) {
  const [location] = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className={cn("p-2", isCollapsed && "p-1")}>
          {!isCollapsed && (
            <div className="flex flex-col items-center gap-1 px-2 mb-3">
              <img 
                src={averoxLogo} 
                alt="Averox" 
                className="h-8 object-contain"
              />
              <p className="text-xs text-muted-foreground">Court Management</p>
            </div>
          )}
          {isCollapsed && (
            <div className="flex justify-center mb-2">
              <img 
                src={averoxLogo} 
                alt="Averox" 
                className="h-6 w-6 object-contain"
              />
            </div>
          )}
          <TenantSwitcher
            tenants={tenants}
            currentTenant={currentTenant}
            onSelect={onTenantChange}
            collapsed={isCollapsed}
          />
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
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-auto py-2">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                  AU
                </AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium truncate">Admin User</p>
                  <p className="text-xs text-muted-foreground truncate">admin@averox.pk</p>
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
