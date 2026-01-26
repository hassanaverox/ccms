import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/use-permissions";
import { Users, Shield, Building2, MapPin, Plus, Edit, Trash2, Eye, EyeOff, Lock, AlertTriangle, GitBranch, GripVertical, ArrowUp, ArrowDown } from "lucide-react";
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
