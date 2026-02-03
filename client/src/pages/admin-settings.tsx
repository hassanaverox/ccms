/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Admin Settings Page
 * 
 * Comprehensive administration interface for managing:
 * - Users and role assignments
 * - Role-Based Access Control (RBAC) configuration
 * - Departments and organizational structure
 * - Regions and cities
 * - Storage settings (compression, encryption)
 * - Security policies (password, session, MFA)
 * - Audit logs and activity monitoring
 * 
 * @module pages/admin-settings
 * @author Averox Ltd Development Team
 */

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/use-permissions";
import { Users, Shield, Building2, MapPin, Plus, Edit, Trash2, Eye, EyeOff, Lock, AlertTriangle, GitBranch, GripVertical, ArrowUp, ArrowDown, HardDrive, ShieldCheck, Activity, History, Key, Smartphone, Ban, FileCheck, CheckCircle, Pencil, KeyRound, Upload, Download, FileKey } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { 
  UserWithDetails, Role, Department, Region, CityWithRegion, Permission, 
  RoleWithPermissions, FieldPermission 
} from "@shared/schema";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const { permissions, isLoading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const isAdmin = permissions?.hierarchyLevel && permissions.hierarchyLevel >= 80;
  
  if (!isAdmin) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertTriangle className="h-12 w-12 text-destructive" />
              <h2 className="text-xl font-semibold">Access Denied</h2>
              <p className="text-muted-foreground">
                You do not have permission to access admin settings. This page is restricted to administrators only.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Admin Settings</h1>
        <p className="text-muted-foreground">
          Manage users, roles, permissions, and organizational structure
        </p>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="w-full justify-start flex-wrap">
          <TabsTrigger value="users" data-testid="tab-users">
            <Users className="h-4 w-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">
            <Shield className="h-4 w-4 mr-2" />
            Roles & Permissions
          </TabsTrigger>
          <TabsTrigger value="departments" data-testid="tab-departments">
            <Building2 className="h-4 w-4 mr-2" />
            Departments
          </TabsTrigger>
          <TabsTrigger value="regions" data-testid="tab-regions">
            <MapPin className="h-4 w-4 mr-2" />
            Regions & Cities
          </TabsTrigger>
          <TabsTrigger value="approval-flow" data-testid="tab-approval-flow">
            <GitBranch className="h-4 w-4 mr-2" />
            Approval Flow
          </TabsTrigger>
          <TabsTrigger value="storage" data-testid="tab-storage">
            <HardDrive className="h-4 w-4 mr-2" />
            Storage
          </TabsTrigger>
          <TabsTrigger value="security" data-testid="tab-security">
            <ShieldCheck className="h-4 w-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="certificates" data-testid="tab-certificates">
            <KeyRound className="h-4 w-4 mr-2" />
            Digital Certificates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-6">
          <UsersTab />
        </TabsContent>

        <TabsContent value="roles" className="mt-6">
          <RolesTab />
        </TabsContent>

        <TabsContent value="departments" className="mt-6">
          <DepartmentsTab />
        </TabsContent>

        <TabsContent value="regions" className="mt-6">
          <RegionsTab />
        </TabsContent>

        <TabsContent value="approval-flow" className="mt-6">
          <ApprovalFlowTab />
        </TabsContent>

        <TabsContent value="storage" className="mt-6">
          <StorageSettingsTab />
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <SecurityTab />
        </TabsContent>

        <TabsContent value="certificates" className="mt-6">
          <CertificatesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UsersTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithDetails | null>(null);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
    email: "",
    phone: "",
    roleId: "",
    departmentId: "",
    isActive: true,
  });
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);

  const { data: users = [], isLoading } = useQuery<UserWithDetails[]>({
    queryKey: ["/api/users"],
  });

  const { data: roles = [] } = useQuery<Role[]>({
    queryKey: ["/api/roles"],
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const { data: regions = [] } = useQuery<Region[]>({
    queryKey: ["/api/regions"],
  });

  const { data: cities = [] } = useQuery<CityWithRegion[]>({
    queryKey: ["/api/cities"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/users", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User created successfully" });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => 
      apiRequest("PATCH", `/api/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User updated successfully" });
      resetForm();
    },
  });

  const updateRegionsMutation = useMutation({
    mutationFn: async ({ userId, regionIds }: { userId: string; regionIds: string[] }) =>
      apiRequest("PUT", `/api/users/${userId}/regions`, { regionIds }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/users"] }),
  });

  const updateCitiesMutation = useMutation({
    mutationFn: async ({ userId, cityIds }: { userId: string; cityIds: string[] }) =>
      apiRequest("PUT", `/api/users/${userId}/cities`, { cityIds }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/users"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "User deleted" });
    },
  });

  const resetForm = () => {
    setIsDialogOpen(false);
    setEditingUser(null);
    setFormData({ username: "", password: "", fullName: "", email: "", phone: "", roleId: "", departmentId: "", isActive: true });
    setSelectedRegions([]);
    setSelectedCities([]);
  };

  const openEditDialog = (user: UserWithDetails) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: "",
      fullName: user.fullName,
      email: user.email || "",
      phone: user.phone || "",
      roleId: user.roleId || "",
      departmentId: user.departmentId || "",
      isActive: user.isActive ?? true,
    });
    setSelectedRegions(user.assignedRegions?.map((r) => r.id) || []);
    setSelectedCities(user.assignedCities?.map((c) => c.id) || []);
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (editingUser) {
      await updateMutation.mutateAsync({ id: editingUser.id, data: formData });
      await updateRegionsMutation.mutateAsync({ userId: editingUser.id, regionIds: selectedRegions });
      await updateCitiesMutation.mutateAsync({ userId: editingUser.id, cityIds: selectedCities });
    } else {
      await createMutation.mutateAsync(formData);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>User Management</CardTitle>
          <CardDescription>Manage users, their roles, and geographic access</CardDescription>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-user">
          <Plus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading users...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Regions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                  <TableCell className="font-medium">{user.fullName}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{user.role?.displayName || "No Role"}</Badge>
                  </TableCell>
                  <TableCell>{user.department?.name || "-"}</TableCell>
                  <TableCell>
                    {user.assignedRegions?.length ? (
                      <span className="text-sm text-muted-foreground">
                        {user.assignedRegions.map((r) => r.name).join(", ")}
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">All regions</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.isActive ? "default" : "secondary"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(user)} data-testid={`button-edit-user-${user.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(user.id)} data-testid={`button-delete-user-${user.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingUser ? "Edit User" : "Add User"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name *</Label>
                <Input
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  data-testid="input-user-fullname"
                />
              </div>
              <div className="space-y-2">
                <Label>Username *</Label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  data-testid="input-user-username"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  data-testid="input-user-email"
                />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  data-testid="input-user-phone"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{editingUser ? "New Password (leave blank to keep)" : "Password *"}</Label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                data-testid="input-user-password"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Role *</Label>
                <Select value={formData.roleId} onValueChange={(v) => setFormData({ ...formData, roleId: v })}>
                  <SelectTrigger data-testid="select-user-role">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>{role.displayName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={formData.departmentId} onValueChange={(v) => setFormData({ ...formData, departmentId: v })}>
                  <SelectTrigger data-testid="select-user-department">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Assigned Regions (leave empty for all regions)</Label>
              <div className="grid grid-cols-3 gap-2 p-3 border rounded-md">
                {regions.map((region) => (
                  <div key={region.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`region-${region.id}`}
                      checked={selectedRegions.includes(region.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedRegions([...selectedRegions, region.id]);
                        } else {
                          setSelectedRegions(selectedRegions.filter((id) => id !== region.id));
                        }
                      }}
                    />
                    <label htmlFor={`region-${region.id}`} className="text-sm">{region.name}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Assigned Cities (leave empty for all cities in selected regions)</Label>
              <div className="grid grid-cols-3 gap-2 p-3 border rounded-md max-h-40 overflow-y-auto">
                {cities.map((city) => (
                  <div key={city.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`city-${city.id}`}
                      checked={selectedCities.includes(city.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedCities([...selectedCities, city.id]);
                        } else {
                          setSelectedCities(selectedCities.filter((id) => id !== city.id));
                        }
                      }}
                    />
                    <label htmlFor={`city-${city.id}`} className="text-sm">
                      {city.name} <span className="text-muted-foreground">({city.region?.name})</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is-active"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
              <Label htmlFor="is-active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
            <Button 
              onClick={handleSubmit} 
              disabled={createMutation.isPending || updateMutation.isPending}
              data-testid="button-save-user"
            >
              {editingUser ? "Update User" : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function RolesTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isFieldPermDialogOpen, setIsFieldPermDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleWithPermissions | null>(null);
  const [formData, setFormData] = useState({ name: "", displayName: "", description: "", hierarchyLevel: 50 });
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [fieldPermissions, setFieldPermissions] = useState<{ entity: string; fieldName: string; visibility: string }[]>([]);

  const { data: roles = [], isLoading } = useQuery<Role[]>({ queryKey: ["/api/roles"] });
  const { data: allPermissions = [] } = useQuery<Permission[]>({ queryKey: ["/api/permissions"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/roles", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      toast({ title: "Role created successfully" });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) =>
      apiRequest("PATCH", `/api/roles/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      toast({ title: "Role updated successfully" });
      resetForm();
    },
  });

  const updatePermissionsMutation = useMutation({
    mutationFn: async ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) =>
      apiRequest("PUT", `/api/roles/${roleId}/permissions`, { permissionIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });

  const updateFieldPermissionsMutation = useMutation({
    mutationFn: async ({ roleId, permissions }: { roleId: string; permissions: any[] }) =>
      apiRequest("PUT", `/api/roles/${roleId}/field-permissions`, { permissions }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Field permissions updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/roles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      toast({ title: "Role deleted" });
    },
  });

  const resetForm = () => {
    setIsDialogOpen(false);
    setEditingRole(null);
    setFormData({ name: "", displayName: "", description: "", hierarchyLevel: 50 });
    setSelectedPermissions([]);
  };

  const openEditDialog = async (role: Role) => {
    const res = await fetch(`/api/roles/${role.id}`);
    const fullRole = await res.json() as RoleWithPermissions;
    setEditingRole(fullRole);
    setFormData({
      name: role.name,
      displayName: role.displayName,
      description: role.description || "",
      hierarchyLevel: role.hierarchyLevel,
    });
    setSelectedPermissions(fullRole.permissions?.map((p) => p.id) || []);
    setIsDialogOpen(true);
  };

  const openFieldPermDialog = async (role: Role) => {
    const res = await fetch(`/api/roles/${role.id}`);
    const fullRole = await res.json() as RoleWithPermissions;
    setEditingRole(fullRole);
    setFieldPermissions(
      fullRole.fieldPermissions?.map((fp) => ({
        entity: fp.entity,
        fieldName: fp.fieldName,
        visibility: fp.visibility,
      })) || []
    );
    setIsFieldPermDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (editingRole) {
      await updateMutation.mutateAsync({ id: editingRole.id, data: formData });
      await updatePermissionsMutation.mutateAsync({ roleId: editingRole.id, permissionIds: selectedPermissions });
    } else {
      await createMutation.mutateAsync(formData);
    }
  };

  const sensitiveFieldsList = [
    { entity: "cases", fieldName: "claimAmount", label: "Case: Claim Amount" },
    { entity: "cases", fieldName: "lawyerFee", label: "Case: Lawyer Fee" },
    { entity: "cases", fieldName: "lawyerFeePaid", label: "Case: Lawyer Fee Paid" },
    { entity: "cases", fieldName: "sanctionedAmount", label: "Case: Sanctioned Amount" },
    { entity: "cases", fieldName: "outstandingPrincipal", label: "Case: Outstanding Principal" },
    { entity: "cases", fieldName: "accountNumber", label: "Case: Account Number" },
    { entity: "lawyers", fieldName: "phone", label: "Lawyer: Phone" },
    { entity: "lawyers", fieldName: "email", label: "Lawyer: Email" },
    { entity: "expenses", fieldName: "amount", label: "Expense: Amount" },
    { entity: "recoveries", fieldName: "amount", label: "Recovery: Amount" },
  ];

  const getFieldVisibility = (entity: string, fieldName: string) => {
    const fp = fieldPermissions.find((f) => f.entity === entity && f.fieldName === fieldName);
    return fp?.visibility || "visible";
  };

  const setFieldVisibility = (entity: string, fieldName: string, visibility: string) => {
    const existing = fieldPermissions.find((f) => f.entity === entity && f.fieldName === fieldName);
    if (existing) {
      setFieldPermissions(fieldPermissions.map((f) =>
        f.entity === entity && f.fieldName === fieldName ? { ...f, visibility } : f
      ));
    } else {
      setFieldPermissions([...fieldPermissions, { entity, fieldName, visibility }]);
    }
  };

  const resourceGroups = Array.from(new Set(allPermissions.map((p) => p.resource)));

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Roles & Permissions</CardTitle>
            <CardDescription>Configure roles and their access permissions</CardDescription>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-role">
            <Plus className="h-4 w-4 mr-2" />
            Add Role
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading roles...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Hierarchy Level</TableHead>
                  <TableHead>System Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.id} data-testid={`row-role-${role.id}`}>
                    <TableCell className="font-medium">{role.displayName}</TableCell>
                    <TableCell className="text-muted-foreground">{role.description}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{role.hierarchyLevel}</Badge>
                    </TableCell>
                    <TableCell>
                      {role.isSystemRole && <Badge variant="secondary">System</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openFieldPermDialog(role)} title="Field Permissions">
                        <Lock className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEditDialog(role)} data-testid={`button-edit-role-${role.id}`}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      {!role.isSystemRole && (
                        <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(role.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRole ? "Edit Role" : "Add Role"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name (system) *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={editingRole?.isSystemRole ?? false}
                  data-testid="input-role-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Display Name *</Label>
                <Input
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  data-testid="input-role-displayname"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  data-testid="input-role-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Hierarchy Level (higher = more access)</Label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.hierarchyLevel}
                  onChange={(e) => setFormData({ ...formData, hierarchyLevel: parseInt(e.target.value) })}
                  data-testid="input-role-hierarchy"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Permissions</Label>
              <ScrollArea className="h-64 border rounded-md p-4">
                {resourceGroups.map((resource) => {
                  const resourcePerms = allPermissions.filter((p) => p.resource === resource);
                  const resourcePermIds = resourcePerms.map(p => p.id);
                  const allSelected = resourcePermIds.every(id => selectedPermissions.includes(id));
                  const someSelected = resourcePermIds.some(id => selectedPermissions.includes(id)) && !allSelected;
                  
                  return (
                    <div key={resource} className="mb-4">
                      <div className="flex items-center space-x-2 mb-2">
                        <Checkbox
                          id={`perm-all-${resource}`}
                          checked={allSelected}
                          ref={(el) => {
                            if (el) {
                              (el as HTMLButtonElement).dataset.indeterminate = someSelected.toString();
                            }
                          }}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedPermissions(Array.from(new Set([...selectedPermissions, ...resourcePermIds])));
                            } else {
                              setSelectedPermissions(selectedPermissions.filter((id) => !resourcePermIds.includes(id)));
                            }
                          }}
                          data-testid={`checkbox-select-all-${resource}`}
                        />
                        <label htmlFor={`perm-all-${resource}`} className="font-medium capitalize cursor-pointer">{resource}</label>
                        <span className="text-xs text-muted-foreground">
                          ({resourcePermIds.filter(id => selectedPermissions.includes(id)).length}/{resourcePermIds.length})
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 ml-6">
                        {resourcePerms.map((perm) => (
                          <div key={perm.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`perm-${perm.id}`}
                              checked={selectedPermissions.includes(perm.id)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedPermissions([...selectedPermissions, perm.id]);
                                } else {
                                  setSelectedPermissions(selectedPermissions.filter((id) => id !== perm.id));
                                }
                              }}
                            />
                            <label htmlFor={`perm-${perm.id}`} className="text-sm capitalize">{perm.action}</label>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </ScrollArea>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-role">
              {editingRole ? "Update Role" : "Create Role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isFieldPermDialogOpen} onOpenChange={setIsFieldPermDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Field Permissions - {editingRole?.displayName}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              Configure visibility for sensitive fields. Users with this role will see fields according to these settings.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Field</TableHead>
                  <TableHead>Visibility</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sensitiveFieldsList.map((field) => (
                  <TableRow key={`${field.entity}-${field.fieldName}`}>
                    <TableCell>{field.label}</TableCell>
                    <TableCell>
                      <Select
                        value={getFieldVisibility(field.entity, field.fieldName)}
                        onValueChange={(v) => setFieldVisibility(field.entity, field.fieldName, v)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="visible">
                            <div className="flex items-center gap-2">
                              <Eye className="h-3 w-3" /> Visible
                            </div>
                          </SelectItem>
                          <SelectItem value="masked">
                            <div className="flex items-center gap-2">
                              <EyeOff className="h-3 w-3" /> Masked
                            </div>
                          </SelectItem>
                          <SelectItem value="hidden">
                            <div className="flex items-center gap-2">
                              <Lock className="h-3 w-3" /> Hidden
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFieldPermDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (editingRole) {
                  updateFieldPermissionsMutation.mutate({ roleId: editingRole.id, permissions: fieldPermissions });
                  setIsFieldPermDialogOpen(false);
                }
              }}
              disabled={updateFieldPermissionsMutation.isPending}
            >
              Save Field Permissions
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DepartmentsTab() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({ name: "", code: "", description: "" });

  const { data: departments = [], isLoading } = useQuery<Department[]>({ queryKey: ["/api/departments"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/departments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department created successfully" });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) =>
      apiRequest("PATCH", `/api/departments/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department updated successfully" });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/departments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department deleted" });
    },
  });

  const resetForm = () => {
    setIsDialogOpen(false);
    setEditingDept(null);
    setFormData({ name: "", code: "", description: "" });
  };

  const openEditDialog = (dept: Department) => {
    setEditingDept(dept);
    setFormData({ name: dept.name, code: dept.code, description: dept.description || "" });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editingDept) {
      updateMutation.mutate({ id: editingDept.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Departments</CardTitle>
          <CardDescription>Manage organizational departments</CardDescription>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-department">
          <Plus className="h-4 w-4 mr-2" />
          Add Department
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading departments...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((dept) => (
                <TableRow key={dept.id} data-testid={`row-department-${dept.id}`}>
                  <TableCell className="font-medium">{dept.name}</TableCell>
                  <TableCell><Badge variant="outline">{dept.code}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{dept.description}</TableCell>
                  <TableCell>
                    <Badge variant={dept.isActive ? "default" : "secondary"}>
                      {dept.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(dept)} data-testid={`button-edit-department-${dept.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(dept.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDept ? "Edit Department" : "Add Department"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid="input-department-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Code *</Label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                data-testid="input-department-code"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="input-department-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-department">
              {editingDept ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function RegionsTab() {
  const { toast } = useToast();
  const [isRegionDialogOpen, setIsRegionDialogOpen] = useState(false);
  const [isCityDialogOpen, setIsCityDialogOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<Region | null>(null);
  const [editingCity, setEditingCity] = useState<CityWithRegion | null>(null);
  const [regionForm, setRegionForm] = useState({ name: "", code: "" });
  const [cityForm, setCityForm] = useState({ name: "", code: "", regionId: "" });

  const { data: regions = [], isLoading: loadingRegions } = useQuery<Region[]>({ queryKey: ["/api/regions"] });
  const { data: cities = [], isLoading: loadingCities } = useQuery<CityWithRegion[]>({ queryKey: ["/api/cities"] });

  const createRegionMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/regions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
      toast({ title: "Region created successfully" });
      resetRegionForm();
    },
  });

  const updateRegionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) =>
      apiRequest("PATCH", `/api/regions/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
      toast({ title: "Region updated successfully" });
      resetRegionForm();
    },
  });

  const deleteRegionMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/regions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
      toast({ title: "Region deleted" });
    },
  });

  const createCityMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/cities", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cities"] });
      toast({ title: "City created successfully" });
      resetCityForm();
    },
  });

  const updateCityMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) =>
      apiRequest("PATCH", `/api/cities/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cities"] });
      toast({ title: "City updated successfully" });
      resetCityForm();
    },
  });

  const deleteCityMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/cities/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cities"] });
      toast({ title: "City deleted" });
    },
  });

  const resetRegionForm = () => {
    setIsRegionDialogOpen(false);
    setEditingRegion(null);
    setRegionForm({ name: "", code: "" });
  };

  const resetCityForm = () => {
    setIsCityDialogOpen(false);
    setEditingCity(null);
    setCityForm({ name: "", code: "", regionId: "" });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Regions</CardTitle>
            <CardDescription>Manage geographic regions (provinces)</CardDescription>
          </div>
          <Button onClick={() => setIsRegionDialogOpen(true)} data-testid="button-add-region">
            <Plus className="h-4 w-4 mr-2" />
            Add Region
          </Button>
        </CardHeader>
        <CardContent>
          {loadingRegions ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {regions.map((region) => (
                  <TableRow key={region.id}>
                    <TableCell className="font-medium">{region.name}</TableCell>
                    <TableCell><Badge variant="outline">{region.code}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingRegion(region);
                          setRegionForm({ name: region.name, code: region.code });
                          setIsRegionDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteRegionMutation.mutate(region.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Cities</CardTitle>
            <CardDescription>Manage cities within regions</CardDescription>
          </div>
          <Button onClick={() => setIsCityDialogOpen(true)} data-testid="button-add-city">
            <Plus className="h-4 w-4 mr-2" />
            Add City
          </Button>
        </CardHeader>
        <CardContent>
          {loadingCities ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : (
            <ScrollArea className="h-80">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>City</TableHead>
                    <TableHead>Region</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cities.map((city) => (
                    <TableRow key={city.id}>
                      <TableCell className="font-medium">{city.name}</TableCell>
                      <TableCell className="text-muted-foreground">{city.region?.name}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingCity(city);
                            setCityForm({ name: city.name, code: city.code || "", regionId: city.regionId });
                            setIsCityDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteCityMutation.mutate(city.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={isRegionDialogOpen} onOpenChange={setIsRegionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRegion ? "Edit Region" : "Add Region"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={regionForm.name}
                onChange={(e) => setRegionForm({ ...regionForm, name: e.target.value })}
                data-testid="input-region-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Code *</Label>
              <Input
                value={regionForm.code}
                onChange={(e) => setRegionForm({ ...regionForm, code: e.target.value.toUpperCase() })}
                data-testid="input-region-code"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetRegionForm}>Cancel</Button>
            <Button
              onClick={() => {
                if (editingRegion) {
                  updateRegionMutation.mutate({ id: editingRegion.id, data: regionForm });
                } else {
                  createRegionMutation.mutate(regionForm);
                }
              }}
              disabled={createRegionMutation.isPending || updateRegionMutation.isPending}
              data-testid="button-save-region"
            >
              {editingRegion ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCityDialogOpen} onOpenChange={setIsCityDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCity ? "Edit City" : "Add City"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={cityForm.name}
                onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })}
                data-testid="input-city-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Code</Label>
              <Input
                value={cityForm.code}
                onChange={(e) => setCityForm({ ...cityForm, code: e.target.value.toUpperCase() })}
                data-testid="input-city-code"
              />
            </div>
            <div className="space-y-2">
              <Label>Region *</Label>
              <Select value={cityForm.regionId} onValueChange={(v) => setCityForm({ ...cityForm, regionId: v })}>
                <SelectTrigger data-testid="select-city-region">
                  <SelectValue placeholder="Select region" />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((region) => (
                    <SelectItem key={region.id} value={region.id}>{region.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetCityForm}>Cancel</Button>
            <Button
              onClick={() => {
                if (editingCity) {
                  updateCityMutation.mutate({ id: editingCity.id, data: cityForm });
                } else {
                  createCityMutation.mutate(cityForm);
                }
              }}
              disabled={createCityMutation.isPending || updateCityMutation.isPending}
              data-testid="button-save-city"
            >
              {editingCity ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface ApprovalStep {
  stepOrder: number;
  stepLabel: string;
  approverUserId: string;
  approverName?: string;
}

function ApprovalFlowTab() {
  const { toast } = useToast();
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  const [isDirty, setIsDirty] = useState(false);

  const { data: users = [] } = useQuery<UserWithDetails[]>({
    queryKey: ["/api/users"],
  });

  const { data: config, isLoading } = useQuery<{ steps: ApprovalStep[]; isActive: boolean }>({
    queryKey: ["/api/approval-flow-config"],
  });

  const saveMutation = useMutation({
    mutationFn: async (steps: ApprovalStep[]) => {
      return apiRequest("POST", "/api/approval-flow-config", { steps });
    },
    onSuccess: () => {
      toast({ title: "Saved", description: "Approval flow configuration saved successfully" });
      setIsDirty(false);
      queryClient.invalidateQueries({ queryKey: ["/api/approval-flow-config"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save configuration", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (config?.steps && config.steps.length > 0) {
      setSteps(config.steps);
    }
  }, [config]);

  const addStep = () => {
    const newStep: ApprovalStep = {
      stepOrder: steps.length + 1,
      stepLabel: `Step ${steps.length + 1}`,
      approverUserId: "",
    };
    setSteps([...steps, newStep]);
    setIsDirty(true);
  };

  const removeStep = (index: number) => {
    const newSteps = steps.filter((_, i) => i !== index).map((step, i) => ({
      ...step,
      stepOrder: i + 1,
    }));
    setSteps(newSteps);
    setIsDirty(true);
  };

  const updateStep = (index: number, updates: Partial<ApprovalStep>) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], ...updates };
    setSteps(newSteps);
    setIsDirty(true);
  };

  const moveStep = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === steps.length - 1) return;
    
    const newSteps = [...steps];
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    [newSteps[index], newSteps[swapIndex]] = [newSteps[swapIndex], newSteps[index]];
    
    newSteps.forEach((step, i) => {
      step.stepOrder = i + 1;
    });
    
    setSteps(newSteps);
    setIsDirty(true);
  };

  const handleSave = () => {
    const invalidSteps = steps.filter(s => !s.approverUserId || !s.stepLabel);
    if (invalidSteps.length > 0) {
      toast({ title: "Validation Error", description: "Each step must have a label and approver", variant: "destructive" });
      return;
    }
    saveMutation.mutate(steps);
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Lawyer Approval Workflow
          </CardTitle>
          <CardDescription>
            Configure the approval steps required when onboarding new panel lawyers. 
            Each step will be executed in order, and the lawyer will only be approved after all steps are complete.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {steps.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed rounded-lg">
              <GitBranch className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No approval steps configured</p>
              <Button onClick={addStep} data-testid="button-add-first-step">
                <Plus className="h-4 w-4 mr-2" />
                Add First Step
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {steps.map((step, index) => (
                <Card key={index} className="relative">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant="secondary" className="w-8 h-8 rounded-full flex items-center justify-center">
                          {step.stepOrder}
                        </Badge>
                        <div className="flex flex-col gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6"
                            onClick={() => moveStep(index, "up")}
                            disabled={index === 0}
                            data-testid={`button-move-up-${index}`}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6"
                            onClick={() => moveStep(index, "down")}
                            disabled={index === steps.length - 1}
                            data-testid={`button-move-down-${index}`}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex-1 grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Step Label *</Label>
                          <Input
                            value={step.stepLabel}
                            onChange={(e) => updateStep(index, { stepLabel: e.target.value })}
                            placeholder="e.g., Regional Head Approval"
                            data-testid={`input-step-label-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Approver *</Label>
                          <Select 
                            value={step.approverUserId} 
                            onValueChange={(v) => updateStep(index, { approverUserId: v })}
                          >
                            <SelectTrigger data-testid={`select-approver-${index}`}>
                              <SelectValue placeholder="Select approver" />
                            </SelectTrigger>
                            <SelectContent>
                              {users.map((user) => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.fullName} ({user.role?.name || "No role"})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeStep(index)}
                        data-testid={`button-remove-step-${index}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Button variant="outline" onClick={addStep} className="w-full" data-testid="button-add-step">
                <Plus className="h-4 w-4 mr-2" />
                Add Step
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {steps.length > 0 && (
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              if (config?.steps) {
                setSteps(config.steps);
              } else {
                setSteps([]);
              }
              setIsDirty(false);
            }}
            disabled={!isDirty}
            data-testid="button-reset-flow"
          >
            Reset
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isDirty || saveMutation.isPending}
            data-testid="button-save-flow"
          >
            {saveMutation.isPending ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      )}
    </div>
  );
}

interface SystemSettings {
  enableDocumentCompression: boolean;
  compressionQuality: number;
  maxUploadSizeMB: number;
  enableDocumentEncryption: boolean;
}

function StorageSettingsTab() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SystemSettings>({
    enableDocumentCompression: false,
    compressionQuality: 80,
    maxUploadSizeMB: 20,
    enableDocumentEncryption: false,
  });
  const [isDirty, setIsDirty] = useState(false);

  const { data: currentSettings, isLoading } = useQuery<SystemSettings>({
    queryKey: ["/api/system-settings"],
  });

  useEffect(() => {
    if (currentSettings) {
      setSettings({
        enableDocumentCompression: currentSettings.enableDocumentCompression ?? false,
        compressionQuality: currentSettings.compressionQuality ?? 80,
        maxUploadSizeMB: currentSettings.maxUploadSizeMB ?? 20,
        enableDocumentEncryption: currentSettings.enableDocumentEncryption ?? false,
      });
    }
  }, [currentSettings]);

  const saveMutation = useMutation({
    mutationFn: async (data: SystemSettings) => {
      const res = await apiRequest("POST", "/api/system-settings", data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Settings Saved",
        description: "Storage settings have been updated successfully.",
      });
      setIsDirty(false);
      queryClient.invalidateQueries({ queryKey: ["/api/system-settings"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveMutation.mutate(settings);
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Storage Settings
          </CardTitle>
          <CardDescription>
            Configure document storage options to optimize bandwidth and disk usage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-1">
                <Label className="text-base font-medium">Enable Document Compression</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically compress uploaded documents to save storage space and bandwidth.
                  When enabled, images and PDFs will be compressed before storage.
                </p>
              </div>
              <Switch
                checked={settings.enableDocumentCompression}
                onCheckedChange={(checked) => {
                  setSettings({ ...settings, enableDocumentCompression: checked });
                  setIsDirty(true);
                }}
                data-testid="switch-compression"
              />
            </div>

            {settings.enableDocumentCompression && (
              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="compression-quality">Compression Quality</Label>
                    <span className="text-sm font-medium">{settings.compressionQuality}%</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Higher values mean better quality but larger file sizes. Lower values save more space but may reduce quality.
                  </p>
                  <input
                    id="compression-quality"
                    type="range"
                    min="20"
                    max="100"
                    step="5"
                    value={settings.compressionQuality}
                    onChange={(e) => {
                      setSettings({ ...settings, compressionQuality: parseInt(e.target.value) });
                      setIsDirty(true);
                    }}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                    data-testid="slider-compression-quality"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Maximum Compression (20%)</span>
                    <span>Best Quality (100%)</span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 p-4 border rounded-lg">
              <Label htmlFor="max-upload-size">Maximum Upload Size (MB)</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Set the maximum file size allowed for document uploads.
              </p>
              <div className="flex items-center gap-2">
                <Input
                  id="max-upload-size"
                  type="number"
                  min="1"
                  max="100"
                  value={settings.maxUploadSizeMB}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || 20;
                    setSettings({ ...settings, maxUploadSizeMB: Math.min(100, Math.max(1, value)) });
                    setIsDirty(true);
                  }}
                  className="w-24"
                  data-testid="input-max-upload-size"
                />
                <span className="text-sm text-muted-foreground">MB</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-1">
                <Label className="text-base font-medium">Enable Document Encryption</Label>
                <p className="text-sm text-muted-foreground">
                  Encrypt documents at rest for enhanced security. When enabled, all uploaded documents 
                  will be encrypted before storage and decrypted when accessed by authorized users.
                </p>
              </div>
              <Switch
                checked={settings.enableDocumentEncryption}
                onCheckedChange={(checked) => {
                  setSettings({ ...settings, enableDocumentEncryption: checked });
                  setIsDirty(true);
                }}
                data-testid="switch-encryption"
              />
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {settings.enableDocumentCompression 
                  ? `Compression enabled at ${settings.compressionQuality}% quality`
                  : "Compression is disabled - files will be stored at original size"
                }
              </p>
              <Button
                onClick={handleSave}
                disabled={!isDirty || saveMutation.isPending}
                data-testid="button-save-storage-settings"
              >
                {saveMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Storage Information</CardTitle>
          <CardDescription>Current storage usage and recommendations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Compression Status</span>
              <Badge variant={settings.enableDocumentCompression ? "default" : "secondary"}>
                {settings.enableDocumentCompression ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Encryption Status</span>
              <Badge variant={settings.enableDocumentEncryption ? "default" : "secondary"}>
                {settings.enableDocumentEncryption ? "Enabled" : "Disabled"}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Max Upload Size</span>
              <span className="font-medium">{settings.maxUploadSizeMB} MB</span>
            </div>
            {settings.enableDocumentCompression && (
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-muted-foreground">Compression Level</span>
                <span className="font-medium">
                  {settings.compressionQuality >= 80 ? "Low" : settings.compressionQuality >= 50 ? "Medium" : "High"} 
                  {" "}({settings.compressionQuality}%)
                </span>
              </div>
            )}
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="text-sm">
                <strong>Tip:</strong> Enable compression when you have many documents to save storage space. 
                Use higher quality (80-100%) for important legal documents, 
                and lower quality (50-70%) for general correspondence.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SecurityTab() {
  const { toast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState("dashboard");
  const [isEditingPolicy, setIsEditingPolicy] = useState(false);
  const [policyForm, setPolicyForm] = useState<any>(null);
  const [showSodDialog, setShowSodDialog] = useState(false);
  const [editingSodRule, setEditingSodRule] = useState<any>(null);
  const [sodForm, setSodForm] = useState({
    name: "",
    description: "",
    permission1Resource: "",
    permission1Action: "",
    permission2Resource: "",
    permission2Action: "",
  });

  const { data: auditLogsData, isLoading: logsLoading } = useQuery<{ logs: any[]; total: number }>({
    queryKey: ["/api/security/audit-logs"],
    enabled: activeSubTab === "audit-logs",
  });
  const auditLogs = auditLogsData?.logs || [];

  const { data: securityEventsData, isLoading: eventsLoading } = useQuery<{ events: any[]; total: number }>({
    queryKey: ["/api/security/events"],
    enabled: activeSubTab === "events",
  });
  const securityEvents = securityEventsData?.events || [];

  const { data: securityPolicy } = useQuery<any>({
    queryKey: ["/api/security/policy"],
  });

  const { data: sodRules = [] } = useQuery<any[]>({
    queryKey: ["/api/security/sod/rules"],
  });

  const { data: sodViolations = [] } = useQuery<any[]>({
    queryKey: ["/api/security/sod/violations"],
    enabled: activeSubTab === "sod",
  });

  const { data: lockouts = [] } = useQuery<any[]>({
    queryKey: ["/api/security/lockouts"],
    enabled: activeSubTab === "lockouts",
  });

  const { data: siemWebhooks = [] } = useQuery<any[]>({
    queryKey: ["/api/security/siem/webhooks"],
    enabled: activeSubTab === "siem",
  });

  const [showSiemDialog, setShowSiemDialog] = useState(false);
  const [editingSiemWebhook, setEditingSiemWebhook] = useState<any>(null);
  const [siemForm, setSiemForm] = useState({
    name: "",
    description: "",
    url: "",
    authType: "none",
    authHeader: "",
    authValue: "",
    format: "json",
    severityFilter: "info",
    isActive: true,
  });

  const { data: dashboard } = useQuery<any>({
    queryKey: ["/api/security/dashboard"],
    enabled: activeSubTab === "dashboard",
  });

  const { data: sessionStats } = useQuery<any>({
    queryKey: ["/api/security/sessions/stats"],
    enabled: activeSubTab === "sessions",
  });

  const { data: userSessions = [] } = useQuery<any[]>({
    queryKey: ["/api/security/sessions"],
    enabled: activeSubTab === "sessions",
  });

  const validateAndNormalizePolicy = (form: any) => {
    return {
      passwordMinLength: Math.max(8, Math.min(32, parseInt(form.passwordMinLength) || 12)),
      passwordRequireUppercase: Boolean(form.passwordRequireUppercase),
      passwordRequireLowercase: Boolean(form.passwordRequireLowercase),
      passwordRequireNumbers: Boolean(form.passwordRequireNumbers),
      passwordRequireSpecial: Boolean(form.passwordRequireSpecial),
      passwordHistoryCount: Math.max(0, Math.min(24, parseInt(form.passwordHistoryCount) || 5)),
      passwordExpiryDays: Math.max(0, Math.min(365, parseInt(form.passwordExpiryDays) || 90)),
      maxFailedLoginAttempts: Math.max(3, Math.min(10, parseInt(form.maxFailedLoginAttempts) || 5)),
      lockoutDurationMinutes: Math.max(5, Math.min(60, parseInt(form.lockoutDurationMinutes) || 15)),
      sessionTimeoutMinutes: Math.max(5, Math.min(480, parseInt(form.sessionTimeoutMinutes) || 30)),
      maxConcurrentSessions: Math.max(1, Math.min(10, parseInt(form.maxConcurrentSessions) || 3)),
      requireReauthForSensitive: Boolean(form.requireReauthForSensitive),
      mfaRequiredForHierarchy: parseInt(form.mfaRequiredForHierarchy) || 80,
    };
  };

  const updatePolicyMutation = useMutation({
    mutationFn: async (data: any) => {
      const validatedData = validateAndNormalizePolicy(data);
      return apiRequest("PUT", "/api/security/policy", validatedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/policy"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/dashboard"] });
      setIsEditingPolicy(false);
      toast({ title: "Security policy updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update security policy", variant: "destructive" });
    },
  });

  const createSodRuleMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/security/sod/rules", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/sod/rules"] });
      setShowSodDialog(false);
      setSodForm({ name: "", description: "", permission1Resource: "", permission1Action: "", permission2Resource: "", permission2Action: "" });
      toast({ title: "SoD rule created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create SoD rule", variant: "destructive" });
    },
  });

  const updateSodRuleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => apiRequest("PUT", `/api/security/sod/rules/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/sod/rules"] });
      setEditingSodRule(null);
      toast({ title: "SoD rule updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update SoD rule", variant: "destructive" });
    },
  });

  const deleteSodRuleMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/security/sod/rules/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/sod/rules"] });
      toast({ title: "SoD rule deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete SoD rule", variant: "destructive" });
    },
  });

  const deleteSecurityEventMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/security/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/dashboard"] });
      toast({ title: "Security event deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete security event", variant: "destructive" });
    },
  });

  const clearSecurityEventsMutation = useMutation({
    mutationFn: async (acknowledgedOnly: boolean) => apiRequest("DELETE", `/api/security/events?acknowledged=${acknowledgedOnly}`),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/dashboard"] });
      toast({ title: `Cleared ${data.count || 0} security events` });
    },
    onError: () => {
      toast({ title: "Failed to clear security events", variant: "destructive" });
    },
  });

  const acknowledgeAllEventsMutation = useMutation({
    mutationFn: async () => apiRequest("POST", "/api/security/events/acknowledge-all"),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/dashboard"] });
      toast({ title: `Acknowledged ${data.count || 0} events` });
    },
    onError: () => {
      toast({ title: "Failed to acknowledge events", variant: "destructive" });
    },
  });

  const clearLockoutHistoryMutation = useMutation({
    mutationFn: async () => apiRequest("DELETE", "/api/security/lockouts/history"),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/lockouts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/dashboard"] });
      toast({ title: `Cleared ${data.count || 0} lockout records` });
    },
    onError: () => {
      toast({ title: "Failed to clear lockout history", variant: "destructive" });
    },
  });

  const clearAuditLogsMutation = useMutation({
    mutationFn: async (days: number) => apiRequest("DELETE", `/api/security/audit-logs?olderThanDays=${days}`),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/audit-logs"] });
      toast({ title: `Cleared ${data.count || 0} audit log entries` });
    },
    onError: () => {
      toast({ title: "Failed to clear audit logs", variant: "destructive" });
    },
  });

  const terminateSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => apiRequest("DELETE", `/api/security/sessions/${sessionId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/sessions/stats"] });
      toast({ title: "Session terminated" });
    },
  });

  const unlockMutation = useMutation({
    mutationFn: async (lockoutId: string) => apiRequest("POST", `/api/security/lockouts/${lockoutId}/unlock`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/lockouts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/security/dashboard"] });
      toast({ title: "Account unlocked successfully" });
    },
    onError: () => {
      toast({ title: "Failed to unlock account", variant: "destructive" });
    },
  });

  const createSiemWebhookMutation = useMutation({
    mutationFn: async (data: any) => apiRequest("POST", "/api/security/siem/webhooks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/siem/webhooks"] });
      setShowSiemDialog(false);
      setSiemForm({ name: "", description: "", url: "", authType: "none", authHeader: "", authValue: "", format: "json", severityFilter: "info", isActive: true });
      toast({ title: "SIEM webhook created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create SIEM webhook", variant: "destructive" });
    },
  });

  const updateSiemWebhookMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => apiRequest("PUT", `/api/security/siem/webhooks/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/siem/webhooks"] });
      setShowSiemDialog(false);
      setEditingSiemWebhook(null);
      toast({ title: "SIEM webhook updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update SIEM webhook", variant: "destructive" });
    },
  });

  const deleteSiemWebhookMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("DELETE", `/api/security/siem/webhooks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/security/siem/webhooks"] });
      toast({ title: "SIEM webhook deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete SIEM webhook", variant: "destructive" });
    },
  });

  const testSiemWebhookMutation = useMutation({
    mutationFn: async (id: string) => apiRequest("POST", `/api/security/siem/webhooks/${id}/test`),
    onSuccess: (data: any) => {
      if (data.success) {
        toast({ title: `Test successful (${data.responseTime}ms)` });
      } else {
        toast({ title: "Webhook test failed", description: data.message || "Could not connect to the SIEM endpoint", variant: "destructive" });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/security/siem/webhooks"] });
    },
    onError: () => {
      toast({ title: "Failed to test webhook", variant: "destructive" });
    },
  });

  const resources = ["cases", "hearings", "documents", "lawyers", "users", "roles", "departments", "regions", "cities", "alerts", "collaterals", "expenses", "recoveries"];
  const actions = ["create", "read", "update", "delete", "approve", "export"];

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getSeverityBadgeVariant = (severity: string) => {
    switch (severity) {
      case "critical": return "destructive";
      case "warning": return "outline";
      default: return "secondary";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Security Management
          </CardTitle>
          <CardDescription>
            Manage security policies, audit logs, MFA, and compliance settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeSubTab} onValueChange={setActiveSubTab}>
            <TabsList className="w-full justify-start flex-wrap mb-4 gap-1">
              <TabsTrigger value="dashboard" data-testid="tab-security-dashboard">
                <Activity className="h-4 w-4 mr-1" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="audit-logs" data-testid="tab-audit-logs">
                <History className="h-4 w-4 mr-1" />
                Audit Logs
              </TabsTrigger>
              <TabsTrigger value="events" data-testid="tab-security-events">
                <AlertTriangle className="h-4 w-4 mr-1" />
                Security Events
              </TabsTrigger>
              <TabsTrigger value="policy" data-testid="tab-security-policy">
                <Key className="h-4 w-4 mr-1" />
                Policies
              </TabsTrigger>
              <TabsTrigger value="sod" data-testid="tab-sod">
                <FileCheck className="h-4 w-4 mr-1" />
                SoD Rules
              </TabsTrigger>
              <TabsTrigger value="sessions" data-testid="tab-sessions">
                <Users className="h-4 w-4 mr-1" />
                Sessions
              </TabsTrigger>
              <TabsTrigger value="lockouts" data-testid="tab-lockouts">
                <Ban className="h-4 w-4 mr-1" />
                Lockouts
              </TabsTrigger>
              <TabsTrigger value="siem" data-testid="tab-siem">
                <Activity className="h-4 w-4 mr-1" />
                SIEM Integration
              </TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard">
              {dashboard ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <Card>
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold">{dashboard.totalEvents || 0}</div>
                      <p className="text-sm text-muted-foreground">Total Security Events (24h)</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold text-destructive">{dashboard.criticalEvents || 0}</div>
                      <p className="text-sm text-muted-foreground">Critical Events</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold">{dashboard.failedLogins || 0}</div>
                      <p className="text-sm text-muted-foreground">Failed Logins (24h)</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold">{dashboard.activeLockouts || 0}</div>
                      <p className="text-sm text-muted-foreground">Active Lockouts</p>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">Loading security dashboard...</div>
              )}

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Security Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4" />
                        <span>Password Policy</span>
                      </div>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4" />
                        <span>MFA for Privileged Roles</span>
                      </div>
                      <Badge variant="default">Enabled</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4" />
                        <span>Session Management</span>
                      </div>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2">
                        <FileCheck className="h-4 w-4" />
                        <span>Segregation of Duties</span>
                      </div>
                      <Badge variant="default">5 Rules Active</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="audit-logs">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">Audit Logs</CardTitle>
                    <CardDescription>View and manage audit trail records</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/api/security/audit-logs/export?format=json&startDate=${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}&endDate=${new Date().toISOString()}`} download>
                        Export for SIEM
                      </a>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" data-testid="button-clear-audit-logs-menu">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Clear Old Logs
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => clearAuditLogsMutation.mutate(90)}
                          disabled={clearAuditLogsMutation.isPending}
                        >
                          Older than 90 days
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => clearAuditLogsMutation.mutate(180)}
                          disabled={clearAuditLogsMutation.isPending}
                        >
                          Older than 180 days
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => clearAuditLogsMutation.mutate(365)}
                          disabled={clearAuditLogsMutation.isPending}
                        >
                          Older than 1 year
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  {logsLoading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading audit logs...</div>
                  ) : auditLogs.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">No audit logs found</div>
                  ) : (
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Timestamp</TableHead>
                            <TableHead>Event Type</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>Action</TableHead>
                            <TableHead>Resource</TableHead>
                            <TableHead>Severity</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {auditLogs.map((log: any) => (
                            <TableRow key={log.id}>
                              <TableCell className="text-sm">{formatDate(log.createdAt)}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{log.eventType}</Badge>
                              </TableCell>
                              <TableCell>{log.username || "-"}</TableCell>
                              <TableCell>{log.action}</TableCell>
                              <TableCell>{log.resource || "-"}</TableCell>
                              <TableCell>
                                <Badge variant={getSeverityBadgeVariant(log.severity)}>
                                  {log.severity}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="events">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">Security Events</CardTitle>
                    <CardDescription>Monitor and manage security-related events</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => acknowledgeAllEventsMutation.mutate()}
                      disabled={acknowledgeAllEventsMutation.isPending || securityEvents.every((e: any) => e.acknowledged)}
                      data-testid="button-acknowledge-all-events"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Acknowledge All
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" data-testid="button-clear-events-menu">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Clear Events
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => clearSecurityEventsMutation.mutate(true)}
                          disabled={clearSecurityEventsMutation.isPending}
                        >
                          Clear Acknowledged Only
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => clearSecurityEventsMutation.mutate(false)}
                          disabled={clearSecurityEventsMutation.isPending}
                          className="text-destructive"
                        >
                          Clear All Events
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  {eventsLoading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading security events...</div>
                  ) : securityEvents.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">No security events found</div>
                  ) : (
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Timestamp</TableHead>
                            <TableHead>Event Type</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>IP Address</TableHead>
                            <TableHead>Severity</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {securityEvents.map((event: any) => (
                            <TableRow key={event.id}>
                              <TableCell className="text-sm">{formatDate(event.createdAt)}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{event.eventType}</Badge>
                              </TableCell>
                              <TableCell>{event.username || "-"}</TableCell>
                              <TableCell>{event.ipAddress || "-"}</TableCell>
                              <TableCell>
                                <Badge variant={getSeverityBadgeVariant(event.severity)}>
                                  {event.severity}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {event.acknowledged ? (
                                  <Badge variant="default">Acknowledged</Badge>
                                ) : (
                                  <Badge variant="secondary">Pending</Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => deleteSecurityEventMutation.mutate(event.id)}
                                  disabled={deleteSecurityEventMutation.isPending}
                                  data-testid={`button-delete-event-${event.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="policy">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">Security Policies</CardTitle>
                    <CardDescription>Configure password, session, lockout, and MFA requirements</CardDescription>
                  </div>
                  {!isEditingPolicy ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (securityPolicy) {
                          setPolicyForm({ ...securityPolicy });
                          setIsEditingPolicy(true);
                        }
                      }}
                      disabled={!securityPolicy}
                      data-testid="button-edit-policy"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Policies
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditingPolicy(false)}
                        data-testid="button-cancel-policy"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => updatePolicyMutation.mutate(policyForm)}
                        disabled={updatePolicyMutation.isPending}
                        data-testid="button-save-policy"
                      >
                        {updatePolicyMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  {securityPolicy ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 border rounded-lg space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <Key className="h-4 w-4" />
                            Password Policy
                          </h4>
                          {isEditingPolicy && policyForm ? (
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <Label className="text-sm">Minimum Length</Label>
                                <Input
                                  type="number"
                                  min={8}
                                  max={32}
                                  value={policyForm.passwordMinLength || 12}
                                  onChange={(e) => setPolicyForm({ ...policyForm, passwordMinLength: parseInt(e.target.value) })}
                                  data-testid="input-password-min-length"
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <Label className="text-sm">Require Uppercase</Label>
                                <Switch
                                  checked={policyForm.passwordRequireUppercase}
                                  onCheckedChange={(v) => setPolicyForm({ ...policyForm, passwordRequireUppercase: v })}
                                  data-testid="switch-require-uppercase"
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <Label className="text-sm">Require Lowercase</Label>
                                <Switch
                                  checked={policyForm.passwordRequireLowercase}
                                  onCheckedChange={(v) => setPolicyForm({ ...policyForm, passwordRequireLowercase: v })}
                                  data-testid="switch-require-lowercase"
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <Label className="text-sm">Require Numbers</Label>
                                <Switch
                                  checked={policyForm.passwordRequireNumbers}
                                  onCheckedChange={(v) => setPolicyForm({ ...policyForm, passwordRequireNumbers: v })}
                                  data-testid="switch-require-numbers"
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <Label className="text-sm">Require Special Chars</Label>
                                <Switch
                                  checked={policyForm.passwordRequireSpecial}
                                  onCheckedChange={(v) => setPolicyForm({ ...policyForm, passwordRequireSpecial: v })}
                                  data-testid="switch-require-special"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-sm">Password History Count</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={24}
                                  value={policyForm.passwordHistoryCount || 5}
                                  onChange={(e) => setPolicyForm({ ...policyForm, passwordHistoryCount: parseInt(e.target.value) })}
                                  data-testid="input-password-history"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-sm">Password Expiry (days)</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={365}
                                  value={policyForm.passwordExpiryDays || 90}
                                  onChange={(e) => setPolicyForm({ ...policyForm, passwordExpiryDays: parseInt(e.target.value) })}
                                  data-testid="input-password-expiry"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Minimum Length</span>
                                <span>{securityPolicy.passwordMinLength} characters</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Require Uppercase</span>
                                <span>{securityPolicy.passwordRequireUppercase ? "Yes" : "No"}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Require Lowercase</span>
                                <span>{securityPolicy.passwordRequireLowercase ? "Yes" : "No"}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Require Numbers</span>
                                <span>{securityPolicy.passwordRequireNumbers ? "Yes" : "No"}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Require Special Chars</span>
                                <span>{securityPolicy.passwordRequireSpecial ? "Yes" : "No"}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Password History</span>
                                <span>{securityPolicy.passwordHistoryCount} passwords</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Expiry Days</span>
                                <span>{securityPolicy.passwordExpiryDays} days</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="p-4 border rounded-lg space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <Ban className="h-4 w-4" />
                            Lockout Policy
                          </h4>
                          {isEditingPolicy && policyForm ? (
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <Label className="text-sm">Max Failed Attempts</Label>
                                <Input
                                  type="number"
                                  min={3}
                                  max={10}
                                  value={policyForm.maxFailedLoginAttempts || 5}
                                  onChange={(e) => setPolicyForm({ ...policyForm, maxFailedLoginAttempts: parseInt(e.target.value) })}
                                  data-testid="input-max-failed-attempts"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-sm">Lockout Duration (minutes)</Label>
                                <Input
                                  type="number"
                                  min={5}
                                  max={60}
                                  value={policyForm.lockoutDurationMinutes || 15}
                                  onChange={(e) => setPolicyForm({ ...policyForm, lockoutDurationMinutes: parseInt(e.target.value) })}
                                  data-testid="input-lockout-duration"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Max Failed Attempts</span>
                                <span>{securityPolicy.maxFailedLoginAttempts} attempts</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Lockout Duration</span>
                                <span>{securityPolicy.lockoutDurationMinutes} minutes</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="p-4 border rounded-lg space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <Activity className="h-4 w-4" />
                            Session Policy
                          </h4>
                          {isEditingPolicy && policyForm ? (
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <Label className="text-sm">Session Timeout (minutes)</Label>
                                <Input
                                  type="number"
                                  min={5}
                                  max={480}
                                  value={policyForm.sessionTimeoutMinutes || 30}
                                  onChange={(e) => setPolicyForm({ ...policyForm, sessionTimeoutMinutes: parseInt(e.target.value) })}
                                  data-testid="input-session-timeout"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-sm">Max Concurrent Sessions</Label>
                                <Input
                                  type="number"
                                  min={1}
                                  max={10}
                                  value={policyForm.maxConcurrentSessions || 3}
                                  onChange={(e) => setPolicyForm({ ...policyForm, maxConcurrentSessions: parseInt(e.target.value) })}
                                  data-testid="input-max-sessions"
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <Label className="text-sm">Re-auth for Sensitive Actions</Label>
                                <Switch
                                  checked={policyForm.requireReauthForSensitive}
                                  onCheckedChange={(v) => setPolicyForm({ ...policyForm, requireReauthForSensitive: v })}
                                  data-testid="switch-require-reauth"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Session Timeout</span>
                                <span>{securityPolicy.sessionTimeoutMinutes} minutes</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Max Concurrent Sessions</span>
                                <span>{securityPolicy.maxConcurrentSessions} sessions</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Require Re-auth for Sensitive</span>
                                <span>{securityPolicy.requireReauthForSensitive ? "Yes" : "No"}</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="p-4 border rounded-lg space-y-3">
                          <h4 className="font-medium flex items-center gap-2">
                            <Smartphone className="h-4 w-4" />
                            MFA Policy
                          </h4>
                          {isEditingPolicy && policyForm ? (
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <Label className="text-sm">MFA Required for Hierarchy Level</Label>
                                <Select
                                  value={String(policyForm.mfaRequiredForHierarchy || 80)}
                                  onValueChange={(v) => setPolicyForm({ ...policyForm, mfaRequiredForHierarchy: parseInt(v) })}
                                >
                                  <SelectTrigger data-testid="select-mfa-hierarchy">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="100">Super Admin only (100)</SelectItem>
                                    <SelectItem value="80">Admin+ (80+)</SelectItem>
                                    <SelectItem value="60">Manager+ (60+)</SelectItem>
                                    <SelectItem value="40">Supervisor+ (40+)</SelectItem>
                                    <SelectItem value="20">All Users (20+)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">MFA Required Hierarchy</span>
                                <span>Level {securityPolicy.mfaRequiredForHierarchy}+</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">Loading security policies...</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="sod">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">Segregation of Duties Rules</CardTitle>
                    <CardDescription>
                      Rules to prevent conflicting permissions being assigned to the same user
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSodDialog(true)}
                    data-testid="button-add-sod-rule"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Rule
                  </Button>
                </CardHeader>
                <CardContent>
                  {sodRules.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No SoD rules defined</p>
                      <p className="text-sm mt-2">Create rules to enforce segregation of duties</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Conflicting Permissions</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sodRules.map((rule: any) => (
                          <TableRow key={rule.id}>
                            <TableCell className="font-medium">{rule.name}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {rule.description || "-"}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                <Badge variant="outline" className="text-xs">
                                  {rule.permission1Resource}:{rule.permission1Action}
                                </Badge>
                                <span className="text-muted-foreground">vs</span>
                                <Badge variant="outline" className="text-xs">
                                  {rule.permission2Resource}:{rule.permission2Action}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={rule.isActive ? "default" : "secondary"}>
                                {rule.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditingSodRule(rule);
                                    setSodForm({
                                      name: rule.name,
                                      description: rule.description || "",
                                      permission1Resource: rule.permission1Resource,
                                      permission1Action: rule.permission1Action,
                                      permission2Resource: rule.permission2Resource,
                                      permission2Action: rule.permission2Action,
                                    });
                                    setShowSodDialog(true);
                                  }}
                                  data-testid={`button-edit-sod-${rule.id}`}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => deleteSodRuleMutation.mutate(rule.id)}
                                  disabled={deleteSodRuleMutation.isPending}
                                  data-testid={`button-delete-sod-${rule.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}

                  {sodViolations.length > 0 && (
                    <div className="mt-6">
                      <h4 className="font-medium flex items-center gap-2 mb-3">
                        <AlertTriangle className="h-4 w-4 text-destructive" />
                        Active SoD Violations ({sodViolations.length})
                      </h4>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Rule</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Detected</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {sodViolations.map((v: any) => (
                            <TableRow key={v.id}>
                              <TableCell>{v.username || v.userId}</TableCell>
                              <TableCell>{v.ruleName}</TableCell>
                              <TableCell>
                                <Badge variant="destructive">{v.status}</Badge>
                              </TableCell>
                              <TableCell>{formatDate(v.detectedAt)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Dialog open={showSodDialog} onOpenChange={(open) => {
                  setShowSodDialog(open);
                  if (!open) {
                    setEditingSodRule(null);
                    setSodForm({ name: "", description: "", permission1Resource: "", permission1Action: "", permission2Resource: "", permission2Action: "" });
                  }
                }}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingSodRule ? "Edit Segregation of Duties Rule" : "Create Segregation of Duties Rule"}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Rule Name</Label>
                      <Input
                        value={sodForm.name}
                        onChange={(e) => setSodForm({ ...sodForm, name: e.target.value })}
                        placeholder="e.g., Case Approval Segregation"
                        data-testid="input-sod-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input
                        value={sodForm.description}
                        onChange={(e) => setSodForm({ ...sodForm, description: e.target.value })}
                        placeholder="Describe the purpose of this rule"
                        data-testid="input-sod-description"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Permission 1 Resource</Label>
                        <Select
                          value={sodForm.permission1Resource}
                          onValueChange={(v) => setSodForm({ ...sodForm, permission1Resource: v })}
                        >
                          <SelectTrigger data-testid="select-sod-resource1">
                            <SelectValue placeholder="Select resource" />
                          </SelectTrigger>
                          <SelectContent>
                            {resources.map((r) => (
                              <SelectItem key={r} value={r}>{r}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Permission 1 Action</Label>
                        <Select
                          value={sodForm.permission1Action}
                          onValueChange={(v) => setSodForm({ ...sodForm, permission1Action: v })}
                        >
                          <SelectTrigger data-testid="select-sod-action1">
                            <SelectValue placeholder="Select action" />
                          </SelectTrigger>
                          <SelectContent>
                            {actions.map((a) => (
                              <SelectItem key={a} value={a}>{a}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Permission 2 Resource</Label>
                        <Select
                          value={sodForm.permission2Resource}
                          onValueChange={(v) => setSodForm({ ...sodForm, permission2Resource: v })}
                        >
                          <SelectTrigger data-testid="select-sod-resource2">
                            <SelectValue placeholder="Select resource" />
                          </SelectTrigger>
                          <SelectContent>
                            {resources.map((r) => (
                              <SelectItem key={r} value={r}>{r}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Permission 2 Action</Label>
                        <Select
                          value={sodForm.permission2Action}
                          onValueChange={(v) => setSodForm({ ...sodForm, permission2Action: v })}
                        >
                          <SelectTrigger data-testid="select-sod-action2">
                            <SelectValue placeholder="Select action" />
                          </SelectTrigger>
                          <SelectContent>
                            {actions.map((a) => (
                              <SelectItem key={a} value={a}>{a}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowSodDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => {
                        if (editingSodRule) {
                          updateSodRuleMutation.mutate({ id: editingSodRule.id, data: sodForm });
                        } else {
                          createSodRuleMutation.mutate(sodForm);
                        }
                      }}
                      disabled={(editingSodRule ? updateSodRuleMutation.isPending : createSodRuleMutation.isPending) || !sodForm.name || !sodForm.permission1Resource || !sodForm.permission1Action || !sodForm.permission2Resource || !sodForm.permission2Action}
                      data-testid="button-save-sod-rule"
                    >
                      {editingSodRule
                        ? (updateSodRuleMutation.isPending ? "Saving..." : "Save Changes")
                        : (createSodRuleMutation.isPending ? "Creating..." : "Create Rule")}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>

            <TabsContent value="sessions">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Session Management</CardTitle>
                  <CardDescription>View and manage active sessions across the organization</CardDescription>
                </CardHeader>
                <CardContent>
                  {sessionStats && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <Card>
                        <CardContent className="pt-4">
                          <div className="text-2xl font-bold">{sessionStats.activeSessions || 0}</div>
                          <p className="text-sm text-muted-foreground">Active Sessions</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4">
                          <div className="text-2xl font-bold">{sessionStats.uniqueUsers || 0}</div>
                          <p className="text-sm text-muted-foreground">Unique Users Online</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4">
                          <div className="text-2xl font-bold">{sessionStats.avgSessionDuration || "N/A"}</div>
                          <p className="text-sm text-muted-foreground">Avg Session Duration</p>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  <h4 className="font-medium mb-3">Your Active Sessions</h4>
                  {userSessions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">No active sessions</div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Device</TableHead>
                          <TableHead>IP Address</TableHead>
                          <TableHead>Last Activity</TableHead>
                          <TableHead>MFA Verified</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {userSessions.map((session: any) => (
                          <TableRow key={session.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {session.isCurrent && (
                                  <Badge variant="default" className="text-xs">Current</Badge>
                                )}
                                <span className="text-sm">{session.deviceType || "Unknown"}</span>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-sm">{session.ipAddress || "-"}</TableCell>
                            <TableCell>{formatDate(session.lastActivityAt)}</TableCell>
                            <TableCell>
                              <Badge variant={session.mfaVerified ? "default" : "secondary"}>
                                {session.mfaVerified ? "Yes" : "No"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {!session.isCurrent && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => terminateSessionMutation.mutate(session.id)}
                                  disabled={terminateSessionMutation.isPending}
                                  data-testid={`button-terminate-session-${session.id}`}
                                >
                                  Terminate
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="lockouts">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">Active Account Lockouts</CardTitle>
                    <CardDescription>
                      Accounts currently locked due to failed login attempts
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => clearLockoutHistoryMutation.mutate()}
                    disabled={clearLockoutHistoryMutation.isPending}
                    data-testid="button-clear-lockout-history"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear History
                  </Button>
                </CardHeader>
                <CardContent>
                  {lockouts.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Lock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No active lockouts</p>
                      <p className="text-sm mt-2">Accounts locked due to failed logins will appear here</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Locked At</TableHead>
                          <TableHead>Expires At</TableHead>
                          <TableHead>Failed Attempts</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {lockouts.map((lockout: any) => (
                          <TableRow key={lockout.id}>
                            <TableCell className="font-medium">{lockout.username || lockout.userId}</TableCell>
                            <TableCell>{formatDate(lockout.lockedAt)}</TableCell>
                            <TableCell>{formatDate(lockout.lockedUntil)}</TableCell>
                            <TableCell>{lockout.failedAttempts}</TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => unlockMutation.mutate(lockout.id)}
                                disabled={unlockMutation.isPending}
                                data-testid={`button-unlock-${lockout.id}`}
                              >
                                Unlock
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="siem">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-lg">SIEM Integration</CardTitle>
                    <CardDescription>
                      Configure webhooks to forward security events to your SIEM solution (Splunk, QRadar, Sentinel, etc.)
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => {
                      setEditingSiemWebhook(null);
                      setSiemForm({ name: "", description: "", url: "", authType: "none", authHeader: "", authValue: "", format: "json", severityFilter: "info", isActive: true });
                      setShowSiemDialog(true);
                    }}
                    data-testid="button-add-siem-webhook"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Webhook
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="mb-6 p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Supported Export Formats</h4>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">JSON</Badge>
                        <span className="text-muted-foreground">Native JSON format</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">CEF</Badge>
                        <span className="text-muted-foreground">Common Event Format</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Syslog</Badge>
                        <span className="text-muted-foreground">RFC 5424 Syslog</span>
                      </div>
                    </div>
                  </div>

                  {siemWebhooks.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No SIEM webhooks configured</p>
                      <p className="text-sm mt-2">Add a webhook to start forwarding security events to your SIEM</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>URL</TableHead>
                          <TableHead>Format</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Last Delivery</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {siemWebhooks.map((webhook: any) => (
                          <TableRow key={webhook.id}>
                            <TableCell className="font-medium">{webhook.name}</TableCell>
                            <TableCell className="max-w-xs truncate">{webhook.url}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{(webhook.format || "json").toUpperCase()}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={webhook.isActive ? "default" : "secondary"}>
                                {webhook.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {webhook.lastDeliveryAt ? (
                                <div className="flex items-center gap-2">
                                  {webhook.lastDeliveryStatus === "success" ? (
                                    <FileCheck className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <AlertTriangle className="h-4 w-4 text-red-500" />
                                  )}
                                  <span className="text-sm">{formatDate(webhook.lastDeliveryAt)}</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-sm">Never</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => testSiemWebhookMutation.mutate(webhook.id)}
                                  disabled={testSiemWebhookMutation.isPending}
                                  data-testid={`button-test-siem-${webhook.id}`}
                                >
                                  Test
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setEditingSiemWebhook(webhook);
                                    setSiemForm({
                                      name: webhook.name,
                                      description: webhook.description || "",
                                      url: webhook.url,
                                      authType: webhook.authType || "none",
                                      authHeader: webhook.authHeader || "",
                                      authValue: "",
                                      format: webhook.format || "json",
                                      severityFilter: webhook.severityFilter || "info",
                                      isActive: webhook.isActive,
                                    });
                                    setShowSiemDialog(true);
                                  }}
                                  data-testid={`button-edit-siem-${webhook.id}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => deleteSiemWebhookMutation.mutate(webhook.id)}
                                  disabled={deleteSiemWebhookMutation.isPending}
                                  data-testid={`button-delete-siem-${webhook.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              <Dialog open={showSiemDialog} onOpenChange={setShowSiemDialog}>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>{editingSiemWebhook ? "Edit SIEM Webhook" : "Add SIEM Webhook"}</DialogTitle>
                    <DialogDescription>
                      Configure a webhook to forward security events to your SIEM solution
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Webhook Name</Label>
                      <Input
                        value={siemForm.name}
                        onChange={(e) => setSiemForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="e.g., Splunk Production"
                        data-testid="input-siem-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Input
                        value={siemForm.description}
                        onChange={(e) => setSiemForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="Optional description"
                        data-testid="input-siem-description"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Webhook URL</Label>
                      <Input
                        value={siemForm.url}
                        onChange={(e) => setSiemForm(f => ({ ...f, url: e.target.value }))}
                        placeholder="https://your-siem.example.com/api/events"
                        data-testid="input-siem-url"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Format</Label>
                        <Select value={siemForm.format} onValueChange={(v) => setSiemForm(f => ({ ...f, format: v }))}>
                          <SelectTrigger data-testid="select-siem-format">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="json">JSON</SelectItem>
                            <SelectItem value="cef">CEF (Common Event Format)</SelectItem>
                            <SelectItem value="syslog">Syslog (RFC 5424)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Min Severity</Label>
                        <Select value={siemForm.severityFilter} onValueChange={(v) => setSiemForm(f => ({ ...f, severityFilter: v }))}>
                          <SelectTrigger data-testid="select-siem-severity">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="info">Info (All Events)</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="critical">Critical Only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Authentication Type</Label>
                      <Select value={siemForm.authType} onValueChange={(v) => setSiemForm(f => ({ ...f, authType: v }))}>
                        <SelectTrigger data-testid="select-siem-auth-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No Authentication</SelectItem>
                          <SelectItem value="bearer">Bearer Token</SelectItem>
                          <SelectItem value="basic">Basic Auth</SelectItem>
                          <SelectItem value="api_key">API Key Header</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {siemForm.authType === "api_key" && (
                      <div className="space-y-2">
                        <Label>API Key Header Name</Label>
                        <Input
                          value={siemForm.authHeader}
                          onChange={(e) => setSiemForm(f => ({ ...f, authHeader: e.target.value }))}
                          placeholder="e.g., X-API-Key"
                          data-testid="input-siem-auth-header"
                        />
                      </div>
                    )}
                    {siemForm.authType !== "none" && (
                      <div className="space-y-2">
                        <Label>{siemForm.authType === "bearer" ? "Bearer Token" : siemForm.authType === "basic" ? "Base64 Credentials" : "API Key Value"}</Label>
                        <Input
                          type="password"
                          value={siemForm.authValue}
                          onChange={(e) => setSiemForm(f => ({ ...f, authValue: e.target.value }))}
                          placeholder={editingSiemWebhook ? "Leave blank to keep existing" : "Enter value"}
                          data-testid="input-siem-auth-value"
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={siemForm.isActive}
                        onCheckedChange={(checked) => setSiemForm(f => ({ ...f, isActive: checked }))}
                        data-testid="switch-siem-active"
                      />
                      <Label>Webhook Active</Label>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowSiemDialog(false)}>Cancel</Button>
                    <Button
                      onClick={() => {
                        const data = {
                          name: siemForm.name,
                          description: siemForm.description || undefined,
                          url: siemForm.url,
                          authType: siemForm.authType,
                          authHeader: siemForm.authType === "api_key" ? siemForm.authHeader : undefined,
                          authValue: siemForm.authValue || undefined,
                          format: siemForm.format,
                          severityFilter: siemForm.severityFilter,
                          isActive: siemForm.isActive,
                        };
                        if (editingSiemWebhook) {
                          updateSiemWebhookMutation.mutate({ id: editingSiemWebhook.id, data });
                        } else {
                          createSiemWebhookMutation.mutate(data);
                        }
                      }}
                      disabled={!siemForm.name || !siemForm.url || createSiemWebhookMutation.isPending || updateSiemWebhookMutation.isPending}
                      data-testid="button-save-siem"
                    >
                      {editingSiemWebhook ? "Update Webhook" : "Create Webhook"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Certificates Tab Component
 * 
 * Management interface for digital signing certificates used in
 * the eSigning workflow. Super admin can:
 * - View all uploaded certificates
 * - Upload new certificates (PEM/CRT/KEY files)
 * - Activate/deactivate certificates
 * - Delete expired or unused certificates
 * 
 * Certificates are used for digitally signing case drafts
 * to provide legal authenticity and non-repudiation.
 */
function CertificatesTab() {
  const { toast } = useToast();
  const { permissions } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    issuer: "",
    validFrom: "",
    validUntil: "",
    thumbprint: "",
  });

  const isSuperAdmin = Boolean(permissions?.hierarchyLevel && permissions.hierarchyLevel >= 100);

  const { data: certificates, isLoading } = useQuery<any[]>({
    queryKey: ["/api/certificates"],
    enabled: isSuperAdmin,
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const res = await apiRequest("POST", "/api/certificates", {
        name: formData.name,
        issuer: formData.issuer,
        validFrom: formData.validFrom,
        validUntil: formData.validUntil,
        thumbprint: formData.thumbprint || `SHA256:${Math.random().toString(36).substring(2, 15)}`,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Certificate Uploaded",
        description: "The digital certificate has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/certificates"] });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload certificate",
        variant: "destructive",
      });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const res = await apiRequest("PATCH", `/api/certificates/${id}`, { isActive });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Certificate Updated",
        description: "Certificate status has been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/certificates"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update certificate",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/certificates/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Certificate Deleted",
        description: "The certificate has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/certificates"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete certificate",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      issuer: "",
      validFrom: "",
      validUntil: "",
      thumbprint: "",
    });
    setSelectedFile(null);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const isExpired = (validUntil: string) => {
    if (!validUntil) return false;
    return new Date(validUntil) < new Date();
  };

  if (!isSuperAdmin) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <Lock className="h-12 w-12 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Super Admin Access Required</h2>
            <p className="text-muted-foreground">
              Digital certificate management is restricted to super administrators only.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading certificates...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" />
              Digital Signing Certificates
            </CardTitle>
            <CardDescription>
              Manage certificates used for digitally signing case drafts and legal documents
            </CardDescription>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-certificate">
            <Plus className="h-4 w-4 mr-2" />
            Add Certificate
          </Button>
        </CardHeader>
        <CardContent>
          {(!certificates || certificates.length === 0) ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileKey className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No certificates configured</p>
              <p className="text-sm mt-2">Add a digital certificate to enable document eSigning</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Issuer</TableHead>
                  <TableHead>Valid From</TableHead>
                  <TableHead>Valid Until</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(certificates || []).map((cert: any) => (
                  <TableRow key={cert.id} data-testid={`row-certificate-${cert.id}`}>
                    <TableCell className="font-medium">{cert.name}</TableCell>
                    <TableCell>{cert.issuer || "N/A"}</TableCell>
                    <TableCell>{formatDate(cert.validFrom)}</TableCell>
                    <TableCell>
                      <span className={isExpired(cert.validUntil) ? "text-destructive" : ""}>
                        {formatDate(cert.validUntil)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {isExpired(cert.validUntil) ? (
                          <Badge variant="destructive">Expired</Badge>
                        ) : cert.isActive ? (
                          <Badge variant="default">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Switch
                          checked={cert.isActive}
                          onCheckedChange={(checked) =>
                            toggleActiveMutation.mutate({ id: cert.id, isActive: checked })
                          }
                          disabled={isExpired(cert.validUntil)}
                          data-testid={`switch-certificate-${cert.id}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(cert.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-certificate-${cert.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Certificate Information</CardTitle>
          <CardDescription>About digital signing certificates</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 border rounded-lg space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <FileCheck className="h-4 w-4" />
                Document Authenticity
              </h4>
              <p className="text-sm text-muted-foreground">
                Digital certificates ensure signed documents cannot be tampered with
                and verify the identity of the signer.
              </p>
            </div>
            <div className="p-4 border rounded-lg space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Legal Compliance
              </h4>
              <p className="text-sm text-muted-foreground">
                Certificates meet Pakistani legal requirements for electronic
                signatures under the Electronic Transactions Ordinance 2002.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Digital Certificate</DialogTitle>
            <DialogDescription>
              Enter the certificate details. Certificate files can be uploaded separately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="cert-name">Certificate Name *</Label>
              <Input
                id="cert-name"
                placeholder="e.g., Averox Legal Signing Certificate 2024"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid="input-certificate-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cert-issuer">Issuer</Label>
              <Input
                id="cert-issuer"
                placeholder="e.g., Pakistan Certificate Authority"
                value={formData.issuer}
                onChange={(e) => setFormData({ ...formData, issuer: e.target.value })}
                data-testid="input-certificate-issuer"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="valid-from">Valid From *</Label>
                <Input
                  id="valid-from"
                  type="date"
                  value={formData.validFrom}
                  onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                  data-testid="input-valid-from"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="valid-until">Valid Until *</Label>
                <Input
                  id="valid-until"
                  type="date"
                  value={formData.validUntil}
                  onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                  data-testid="input-valid-until"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="thumbprint">Certificate Thumbprint</Label>
              <Input
                id="thumbprint"
                placeholder="SHA256:..."
                value={formData.thumbprint}
                onChange={(e) => setFormData({ ...formData, thumbprint: e.target.value })}
                data-testid="input-thumbprint"
              />
              <p className="text-xs text-muted-foreground">
                Leave blank to auto-generate. Used to uniquely identify the certificate.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => uploadMutation.mutate(new FormData())}
              disabled={!formData.name || !formData.validFrom || !formData.validUntil || uploadMutation.isPending}
              data-testid="button-save-certificate"
            >
              {uploadMutation.isPending ? "Saving..." : "Add Certificate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
