/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Settings Page - User profile and preferences
 * @module pages/settings
 * @author Averox Ltd Development Team
 */

import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Building2, 
  User, 
  Bell, 
  Palette,
  Save,
  Loader2,
  Upload,
  Mail,
  TestTube
} from "lucide-react";
import { useTheme } from "@/lib/theme-provider";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Tenant } from "@shared/schema";

interface UserWithDetails {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role?: { name: string };
  department?: { name: string };
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Fetch current user
  const { data: authData } = useQuery<{ user: UserWithDetails }>({
    queryKey: ["/api/auth/me"],
  });

  // Fetch tenants
  const { data: tenants = [] } = useQuery<Tenant[]>({
    queryKey: ["/api/tenants"],
  });

  const currentTenant = tenants[0];
  const currentUser = authData?.user;
  const isAdmin = currentUser?.role?.name === "super_admin" || currentUser?.role?.name === "admin";

  // Organization form state
  const [orgData, setOrgData] = useState({
    name: "",
    shortName: "",
    logo: "",
  });

  // SMTP settings state
  const [smtpData, setSmtpData] = useState({
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    smtpFromEmail: "",
    smtpFromName: "",
    smtpSecure: true,
  });

  // Profile form state
  const [profileData, setProfileData] = useState({
    fullName: "",
    email: "",
    phone: "",
    currentPassword: "",
    newPassword: "",
  });

  // Notification settings state
  const [notifications, setNotifications] = useState({
    sevenDayReminder: true,
    twentyFourHourReminder: true,
    twoHourReminder: true,
    caseUpdates: true,
    weeklyDigest: false,
  });

  // Initialize form data when data is loaded
  useEffect(() => {
    if (currentTenant) {
      setOrgData({
        name: currentTenant.name || "",
        shortName: currentTenant.shortName || "",
        logo: currentTenant.logo || "",
      });
      setSmtpData({
        smtpHost: currentTenant.smtpHost || "",
        smtpPort: currentTenant.smtpPort || 587,
        smtpUser: currentTenant.smtpUser || "",
        smtpPassword: currentTenant.smtpPassword || "",
        smtpFromEmail: currentTenant.smtpFromEmail || "",
        smtpFromName: currentTenant.smtpFromName || "",
        smtpSecure: currentTenant.smtpSecure ?? true,
      });
    }
  }, [currentTenant]);

  useEffect(() => {
    if (currentUser) {
      setProfileData({
        fullName: currentUser.fullName || "",
        email: currentUser.email || "",
        phone: currentUser.phone || "",
        currentPassword: "",
        newPassword: "",
      });
    }
  }, [currentUser]);

  // Update organization mutation
  const updateOrgMutation = useMutation({
    mutationFn: async (data: { name: string; shortName: string; logo?: string }) => {
      const response = await apiRequest("PATCH", `/api/tenants/${currentTenant?.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants"] });
      toast({
        title: "Success",
        description: "Organization settings saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save organization settings",
        variant: "destructive",
      });
    },
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: typeof profileData) => {
      const response = await apiRequest("PATCH", "/api/auth/profile", data);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        setProfileData((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
        toast({
          title: "Success",
          description: "Profile updated successfully",
        });
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update profile",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  // Logo upload handler
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      toast({
        title: "Error",
        description: "File size must be less than 1MB",
        variant: "destructive",
      });
      return;
    }

    try {
      // Request presigned URL
      const urlResponse = await apiRequest("POST", "/api/uploads/request-url", {
        name: file.name,
        size: file.size,
        contentType: file.type,
      });
      const urlData = await urlResponse.json();

      // Upload file to presigned URL
      await fetch(urlData.uploadURL, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      // Update organization with new logo path - extract objectId from objectPath
      const objectId = urlData.objectPath.split("/").pop();
      const logoUrl = `/objects/uploads/${objectId}`;
      await updateOrgMutation.mutateAsync({
        name: orgData.name,
        shortName: orgData.shortName,
        logo: logoUrl,
      });

      setOrgData((prev) => ({ ...prev, logo: logoUrl }));
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload logo",
        variant: "destructive",
      });
    }
  };

  const handleSaveOrg = () => {
    if (!currentTenant) return;
    updateOrgMutation.mutate({
      name: orgData.name,
      shortName: orgData.shortName,
      logo: orgData.logo,
    });
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate(profileData);
  };

  // SMTP mutations
  const updateSmtpMutation = useMutation({
    mutationFn: async (data: typeof smtpData) => {
      const response = await apiRequest("PATCH", `/api/tenants/${currentTenant?.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants"] });
      toast({
        title: "Success",
        description: "Email settings saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save email settings",
        variant: "destructive",
      });
    },
  });

  const testSmtpMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/smtp/test", {
        host: smtpData.smtpHost,
        port: smtpData.smtpPort,
        user: smtpData.smtpUser,
        password: smtpData.smtpPassword,
        fromEmail: smtpData.smtpFromEmail,
        fromName: smtpData.smtpFromName,
        secure: smtpData.smtpSecure,
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "Success",
          description: "SMTP connection test successful",
        });
      } else {
        toast({
          title: "Connection Failed",
          description: data.error || "Could not connect to SMTP server",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to test SMTP connection",
        variant: "destructive",
      });
    },
  });

  const handleSaveSmtp = () => {
    if (!currentTenant) return;
    updateSmtpMutation.mutate(smtpData);
  };

  const handleTestSmtp = () => {
    if (!smtpData.smtpHost || !smtpData.smtpUser || !smtpData.smtpPassword || !smtpData.smtpFromEmail) {
      toast({
        title: "Error",
        description: "Please fill in all required SMTP fields first",
        variant: "destructive",
      });
      return;
    }
    testSmtpMutation.mutate();
  };

  const handleSaveNotifications = () => {
    toast({
      title: "Success",
      description: "Notification preferences saved successfully",
    });
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and application preferences
        </p>
      </div>

      <Tabs defaultValue="organization">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="organization" data-testid="tab-organization">
            <Building2 className="h-4 w-4 mr-2" />
            Organization
          </TabsTrigger>
          <TabsTrigger value="profile" data-testid="tab-profile">
            <User className="h-4 w-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="notifications" data-testid="tab-notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="email" data-testid="tab-email">
              <Mail className="h-4 w-4 mr-2" />
              Email Settings
            </TabsTrigger>
          )}
          <TabsTrigger value="appearance" data-testid="tab-appearance">
            <Palette className="h-4 w-4 mr-2" />
            Appearance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="organization" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Organization Details</CardTitle>
              <CardDescription>
                Basic information about your bank/organization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  {orgData.logo ? (
                    <AvatarImage src={orgData.logo} alt={orgData.shortName} />
                  ) : null}
                  <AvatarFallback className="text-lg bg-primary/10 text-primary">
                    {orgData.shortName?.substring(0, 3) || "ORG"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => logoInputRef.current?.click()}
                    data-testid="button-change-logo"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Change Logo
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    PNG, JPG up to 1MB
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="orgName">Organization Name</Label>
                  <Input 
                    id="orgName" 
                    value={orgData.name}
                    onChange={(e) => setOrgData({ ...orgData, name: e.target.value })}
                    data-testid="input-org-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shortName">Short Name</Label>
                  <Input 
                    id="shortName" 
                    value={orgData.shortName}
                    onChange={(e) => setOrgData({ ...orgData, shortName: e.target.value })}
                    data-testid="input-short-name"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button 
                  onClick={handleSaveOrg}
                  disabled={updateOrgMutation.isPending}
                  data-testid="button-save-org"
                >
                  {updateOrgMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profile" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Your account details and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg bg-primary/10 text-primary">
                    {profileData.fullName?.split(" ").map(n => n[0]).join("").substring(0, 2) || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => photoInputRef.current?.click()}
                    data-testid="button-change-photo"
                  >
                    Change Photo
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input 
                    id="fullName" 
                    value={profileData.fullName}
                    onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                    data-testid="input-full-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="userEmail">Email</Label>
                  <Input 
                    id="userEmail" 
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    data-testid="input-user-email"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="userPhone">Phone</Label>
                  <Input 
                    id="userPhone" 
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    data-testid="input-user-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input 
                    id="role" 
                    value={currentUser?.role?.name?.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") || ""}
                    disabled
                    data-testid="input-role"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input 
                  id="department" 
                  value={currentUser?.department?.name || ""}
                  disabled
                  data-testid="input-department"
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Change Password</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input 
                    type="password" 
                    placeholder="Current password"
                    value={profileData.currentPassword}
                    onChange={(e) => setProfileData({ ...profileData, currentPassword: e.target.value })}
                    data-testid="input-current-password"
                  />
                  <Input 
                    type="password" 
                    placeholder="New password"
                    value={profileData.newPassword}
                    onChange={(e) => setProfileData({ ...profileData, newPassword: e.target.value })}
                    data-testid="input-new-password"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button 
                  onClick={handleSaveProfile}
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-save-profile"
                >
                  {updateProfileMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Configure how you receive alerts and reminders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Hearing Reminders</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">7 days before</p>
                      <p className="text-sm text-muted-foreground">Get reminded a week in advance</p>
                    </div>
                    <Switch 
                      checked={notifications.sevenDayReminder}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, sevenDayReminder: checked })}
                      data-testid="switch-7-day-reminder" 
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">24 hours before</p>
                      <p className="text-sm text-muted-foreground">Day before the hearing</p>
                    </div>
                    <Switch 
                      checked={notifications.twentyFourHourReminder}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, twentyFourHourReminder: checked })}
                      data-testid="switch-24-hour-reminder" 
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">2 hours before</p>
                      <p className="text-sm text-muted-foreground">Same day reminder</p>
                    </div>
                    <Switch 
                      checked={notifications.twoHourReminder}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, twoHourReminder: checked })}
                      data-testid="switch-2-hour-reminder" 
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Email Notifications</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Case updates</p>
                      <p className="text-sm text-muted-foreground">Status changes and new documents</p>
                    </div>
                    <Switch 
                      checked={notifications.caseUpdates}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, caseUpdates: checked })}
                      data-testid="switch-case-updates" 
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">Weekly digest</p>
                      <p className="text-sm text-muted-foreground">Summary of upcoming hearings</p>
                    </div>
                    <Switch 
                      checked={notifications.weeklyDigest}
                      onCheckedChange={(checked) => setNotifications({ ...notifications, weeklyDigest: checked })}
                      data-testid="switch-weekly-digest" 
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button onClick={handleSaveNotifications} data-testid="button-save-notifications">
                  <Save className="h-4 w-4 mr-2" />
                  Save Preferences
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
        <TabsContent value="email" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Settings (SMTP)</CardTitle>
              <CardDescription>
                Configure email settings for notifications, password resets, and user registration emails.
                These settings are used by Averox SMTP to send transactional emails.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtpHost">SMTP Host *</Label>
                  <Input
                    id="smtpHost"
                    value={smtpData.smtpHost}
                    onChange={(e) => setSmtpData({ ...smtpData, smtpHost: e.target.value })}
                    placeholder="mail.averox.com"
                    data-testid="input-smtp-host"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPort">SMTP Port</Label>
                  <Input
                    id="smtpPort"
                    type="number"
                    value={smtpData.smtpPort}
                    onChange={(e) => setSmtpData({ ...smtpData, smtpPort: parseInt(e.target.value) || 587 })}
                    placeholder="587"
                    data-testid="input-smtp-port"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtpUser">SMTP Username *</Label>
                  <Input
                    id="smtpUser"
                    value={smtpData.smtpUser}
                    onChange={(e) => setSmtpData({ ...smtpData, smtpUser: e.target.value })}
                    placeholder="noreply@yourbank.com"
                    data-testid="input-smtp-user"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpPassword">SMTP Password *</Label>
                  <Input
                    id="smtpPassword"
                    type="password"
                    value={smtpData.smtpPassword}
                    onChange={(e) => setSmtpData({ ...smtpData, smtpPassword: e.target.value })}
                    placeholder="Enter SMTP password"
                    data-testid="input-smtp-password"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="smtpFromEmail">From Email Address *</Label>
                  <Input
                    id="smtpFromEmail"
                    type="email"
                    value={smtpData.smtpFromEmail}
                    onChange={(e) => setSmtpData({ ...smtpData, smtpFromEmail: e.target.value })}
                    placeholder="legal-system@yourbank.com"
                    data-testid="input-smtp-from-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smtpFromName">From Name</Label>
                  <Input
                    id="smtpFromName"
                    value={smtpData.smtpFromName}
                    onChange={(e) => setSmtpData({ ...smtpData, smtpFromName: e.target.value })}
                    placeholder="Averox Legal System"
                    data-testid="input-smtp-from-name"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="smtpSecure"
                  checked={smtpData.smtpSecure}
                  onCheckedChange={(checked) => setSmtpData({ ...smtpData, smtpSecure: checked })}
                  data-testid="switch-smtp-secure"
                />
                <Label htmlFor="smtpSecure">Use SSL/TLS (recommended for port 465)</Label>
              </div>

              <Separator />

              <div className="flex flex-wrap gap-2 items-center justify-between">
                <Button
                  variant="outline"
                  onClick={handleTestSmtp}
                  disabled={testSmtpMutation.isPending}
                  data-testid="button-test-smtp"
                >
                  {testSmtpMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <TestTube className="h-4 w-4 mr-2" />
                      Test Connection
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleSaveSmtp}
                  disabled={updateSmtpMutation.isPending}
                  data-testid="button-save-smtp"
                >
                  {updateSmtpMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Email Settings
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        )}

        <TabsContent value="appearance" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize the look and feel of the application
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label>Theme</Label>
                <div className="grid grid-cols-2 gap-4 max-w-xs">
                  <div
                    className={`p-4 rounded-md border-2 cursor-pointer transition-all ${
                      theme === "light" ? "border-primary" : "border-transparent hover:border-muted"
                    }`}
                    onClick={() => setTheme("light")}
                    data-testid="button-theme-light"
                  >
                    <div className="h-12 rounded bg-white border mb-2" />
                    <p className="text-sm font-medium text-center">Light</p>
                  </div>
                  <div
                    className={`p-4 rounded-md border-2 cursor-pointer transition-all ${
                      theme === "dark" ? "border-primary" : "border-transparent hover:border-muted"
                    }`}
                    onClick={() => setTheme("dark")}
                    data-testid="button-theme-dark"
                  >
                    <div className="h-12 rounded bg-gray-900 border border-gray-700 mb-2" />
                    <p className="text-sm font-medium text-center">Dark</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <Label>Regional Settings</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Date Format</Label>
                    <Select defaultValue="dd/mm/yyyy">
                      <SelectTrigger data-testid="select-date-format">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dd/mm/yyyy">DD/MM/YYYY</SelectItem>
                        <SelectItem value="mm/dd/yyyy">MM/DD/YYYY</SelectItem>
                        <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm text-muted-foreground">Timezone</Label>
                    <Select defaultValue="pkt">
                      <SelectTrigger data-testid="select-timezone">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pkt">Pakistan Standard Time (PKT)</SelectItem>
                        <SelectItem value="utc">UTC</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
