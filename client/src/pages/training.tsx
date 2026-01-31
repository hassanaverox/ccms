/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Training Page - User documentation and tutorials
 * @module pages/training
 * @author Averox Ltd Development Team
 */

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  BookOpen, 
  Users, 
  Shield, 
  Briefcase, 
  FileText, 
  Bell, 
  Calendar,
  Scale,
  Building,
  MapPin,
  UserCheck,
  Settings,
  Search,
  Plus,
  Edit,
  Trash2,
  Eye,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  ChevronRight,
  GraduationCap,
  HelpCircle
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState("admin");

  return (
    <div className="flex flex-col h-full">
      <div className="border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-training-title">User Training Guide</h1>
            <p className="text-muted-foreground">Step-by-step instructions for using Averox Legal</p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
            <TabsTrigger value="admin" data-testid="tab-admin-training">
              <Shield className="h-4 w-4 mr-2" />
              Administrator Guide
            </TabsTrigger>
            <TabsTrigger value="user" data-testid="tab-user-training">
              <Users className="h-4 w-4 mr-2" />
              User Guide
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[calc(100vh-220px)]">
            <TabsContent value="admin" className="mt-0">
              <AdminTrainingGuide />
            </TabsContent>

            <TabsContent value="user" className="mt-0">
              <UserTrainingGuide />
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </div>
    </div>
  );
}

function AdminTrainingGuide() {
  return (
    <div className="space-y-6 pr-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Administrator Training Guide
          </CardTitle>
          <CardDescription>
            Complete guide for system administrators to manage users, roles, and system settings
          </CardDescription>
        </CardHeader>
      </Card>

      <Accordion type="multiple" className="space-y-4">
        {/* Getting Started */}
        <AccordionItem value="getting-started" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              1. Getting Started
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Logging In</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Open the application in your web browser</li>
                <li>Enter your username and password on the login page</li>
                <li>Click the <Badge variant="secondary">Login</Badge> button</li>
                <li>You will be redirected to the Dashboard</li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Navigation Overview</h4>
              <p className="text-muted-foreground">
                The sidebar on the left contains all main sections:
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Dashboard</strong> - Overview of cases and statistics</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Cases</strong> - Manage litigation cases</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Lawyers</strong> - Manage panel lawyers</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Alerts</strong> - View and manage alerts</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Admin Settings</strong> - System configuration (Admin only)</li>
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* User Management */}
        <AccordionItem value="user-management" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              2. User Management
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Adding a New User
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> from the sidebar</li>
                <li>Click on the <strong>Users</strong> tab</li>
                <li>Click the <Badge variant="secondary">Add User</Badge> button</li>
                <li>Fill in the user details:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Username (unique login name)</li>
                    <li>Full Name</li>
                    <li>Email Address</li>
                    <li>Password</li>
                    <li>Select Role</li>
                    <li>Select Department (optional)</li>
                    <li>Select Region (optional)</li>
                  </ul>
                </li>
                <li>Click <Badge variant="secondary">Create User</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Edit className="h-4 w-4" /> Editing a User
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Users</strong></li>
                <li>Find the user in the list</li>
                <li>Click the <Edit className="h-4 w-4 inline" /> edit icon</li>
                <li>Update the required fields</li>
                <li>Click <Badge variant="secondary">Save Changes</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Trash2 className="h-4 w-4" /> Deactivating a User
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Users</strong></li>
                <li>Find the user in the list</li>
                <li>Click the <Trash2 className="h-4 w-4 inline" /> delete icon</li>
                <li>Confirm the deactivation</li>
              </ol>
              <p className="text-sm text-amber-600 dark:text-amber-400">
                Note: Deactivated users cannot log in but their data is preserved for audit purposes.
              </p>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Role Management */}
        <AccordionItem value="role-management" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              3. Role & Permission Management
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Understanding Roles</h4>
              <p className="text-muted-foreground">The system has 5 hierarchy levels:</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 bg-muted rounded">
                  <Badge>Level 100</Badge>
                  <span className="font-medium">Super Admin</span>
                  <span className="text-muted-foreground">- Full system access</span>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded">
                  <Badge>Level 80</Badge>
                  <span className="font-medium">Admin</span>
                  <span className="text-muted-foreground">- Manage users, roles, settings</span>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded">
                  <Badge>Level 60</Badge>
                  <span className="font-medium">Manager</span>
                  <span className="text-muted-foreground">- Manage cases, approve lawyers</span>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded">
                  <Badge>Level 40</Badge>
                  <span className="font-medium">User</span>
                  <span className="text-muted-foreground">- Create and manage own cases</span>
                </div>
                <div className="flex items-center gap-2 p-2 bg-muted rounded">
                  <Badge>Level 20</Badge>
                  <span className="font-medium">Viewer</span>
                  <span className="text-muted-foreground">- View only access</span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Creating a Custom Role
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Roles</strong></li>
                <li>Click <Badge variant="secondary">Add Role</Badge></li>
                <li>Enter the role name and description</li>
                <li>Set the hierarchy level (20-100)</li>
                <li>Select permissions for each resource:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Cases, Hearings, Documents</li>
                    <li>Lawyers, Alerts</li>
                    <li>Users, Roles, Departments</li>
                  </ul>
                </li>
                <li>Set field visibility for sensitive data</li>
                <li>Click <Badge variant="secondary">Create Role</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Permission Types</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><Eye className="h-4 w-4" /> <strong>View</strong> - See records</li>
                <li className="flex items-center gap-2"><Plus className="h-4 w-4" /> <strong>Create</strong> - Add new records</li>
                <li className="flex items-center gap-2"><Edit className="h-4 w-4" /> <strong>Edit</strong> - Modify existing records</li>
                <li className="flex items-center gap-2"><Trash2 className="h-4 w-4" /> <strong>Delete</strong> - Remove records</li>
                <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4" /> <strong>Approve</strong> - Approve pending items</li>
                <li className="flex items-center gap-2"><Upload className="h-4 w-4" /> <strong>Export</strong> - Download data</li>
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Organization Structure */}
        <AccordionItem value="org-structure" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Building className="h-5 w-5 text-primary" />
              4. Organization Structure
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Managing Departments</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Departments</strong></li>
                <li>Click <Badge variant="secondary">Add Department</Badge></li>
                <li>Enter department name (e.g., "Legal", "Recovery", "Compliance")</li>
                <li>Add description (optional)</li>
                <li>Click <Badge variant="secondary">Create</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Managing Regions</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Regions</strong></li>
                <li>Click <Badge variant="secondary">Add Region</Badge></li>
                <li>Enter region name (e.g., "Punjab", "Sindh", "KPK")</li>
                <li>Click <Badge variant="secondary">Create</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Managing Cities</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Cities</strong></li>
                <li>Click <Badge variant="secondary">Add City</Badge></li>
                <li>Enter city name (e.g., "Karachi", "Lahore", "Islamabad")</li>
                <li>Select the parent region</li>
                <li>Click <Badge variant="secondary">Create</Badge></li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Lawyer Approval Workflow */}
        <AccordionItem value="lawyer-workflow" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              5. Lawyer Approval Workflow
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Configuring Approval Steps</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Approval Flow</strong></li>
                <li>The default workflow has 3 steps:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Step 1: Regional Head Approval</li>
                    <li>Step 2: Legal Head Approval</li>
                    <li>Step 3: Compliance Head Approval</li>
                  </ul>
                </li>
                <li>Click <Badge variant="secondary">Add Step</Badge> to add more steps</li>
                <li>To remove a step, click the <XCircle className="h-4 w-4 inline" /> icon</li>
                <li>Click <Badge variant="secondary">Save Configuration</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Approving/Rejecting Lawyers</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Lawyers</strong> from sidebar</li>
                <li>Find lawyers with <Badge variant="outline"><Clock className="h-3 w-3 inline mr-1" />Pending Approval</Badge> status</li>
                <li>Click on the lawyer to view details</li>
                <li>Review the lawyer information</li>
                <li>Click <Badge className="bg-green-600"><CheckCircle className="h-3 w-3 inline mr-1" />Approve</Badge> or <Badge variant="destructive"><XCircle className="h-3 w-3 inline mr-1" />Reject</Badge></li>
                <li>If rejecting, provide a reason</li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Access Control */}
        <AccordionItem value="access-control" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              6. Access Control Settings
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Field-Level Visibility</h4>
              <p className="text-muted-foreground">Control which fields users can see based on their role:</p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Claim Amount</strong> - Financial claim details</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Fee Structure</strong> - Lawyer fees and milestones</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Recovery Amount</strong> - Amount recovered</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Collateral Details</strong> - Property and security information</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Setting Field Visibility for a Role</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Access Control</strong></li>
                <li>Select the role to configure</li>
                <li>Toggle visibility for each sensitive field</li>
                <li>Click <Badge variant="secondary">Save Changes</Badge></li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function UserTrainingGuide() {
  return (
    <div className="space-y-6 pr-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            User Training Guide
          </CardTitle>
          <CardDescription>
            Step-by-step guide for regular users to manage cases, documents, and daily tasks
          </CardDescription>
        </CardHeader>
      </Card>

      <Accordion type="multiple" className="space-y-4">
        {/* Dashboard Overview */}
        <AccordionItem value="dashboard" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              1. Dashboard Overview
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Understanding the Dashboard</h4>
              <p className="text-muted-foreground">The dashboard shows key information at a glance:</p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Total Cases</strong> - All cases assigned to you</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Active Cases</strong> - Cases currently in progress</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Pending Hearings</strong> - Upcoming court dates</li>
                <li className="flex items-center gap-2"><ChevronRight className="h-4 w-4" /> <strong>Recent Alerts</strong> - Important notifications</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Quick Actions</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><Plus className="h-4 w-4" /> Click <strong>Add Case</strong> to create a new case</li>
                <li className="flex items-center gap-2"><Search className="h-4 w-4" /> Use the search bar to find cases quickly</li>
                <li className="flex items-center gap-2"><Bell className="h-4 w-4" /> Check alerts for pending tasks</li>
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Case Management */}
        <AccordionItem value="cases" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary" />
              2. Case Management
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Creating a New Case
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Click <strong>Cases</strong> in the sidebar</li>
                <li>Click the <Badge variant="secondary">Add Case</Badge> button</li>
                <li>Fill in the case details:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li><strong>Case Number</strong> - Unique identifier (e.g., BC/2024/001)</li>
                    <li><strong>Case Title</strong> - Descriptive name</li>
                    <li><strong>Court Type</strong> - Banking Court, High Court, etc.</li>
                    <li><strong>Court City</strong> - Location of the court</li>
                    <li><strong>Filing Date</strong> - Date case was filed</li>
                    <li><strong>Account Number</strong> - Bank account reference</li>
                    <li><strong>Customer Name</strong> - Defendant/borrower name</li>
                  </ul>
                </li>
                <li>Add claim details (principal, interest, total)</li>
                <li>Click <Badge variant="secondary">Create Case</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Search className="h-4 w-4" /> Finding Cases
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Use the search bar to search by:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Case number</li>
                    <li>Case title</li>
                    <li>Customer name</li>
                    <li>Account number</li>
                  </ul>
                </li>
                <li>Use filters to narrow results:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Court type</li>
                    <li>Status</li>
                    <li>Assigned lawyer</li>
                    <li>Date range</li>
                  </ul>
                </li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Eye className="h-4 w-4" /> Viewing Case Details
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Click on any case in the list to open details</li>
                <li>The case detail page shows:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li><strong>Overview</strong> - Basic case information</li>
                    <li><strong>Hearings</strong> - All scheduled and past hearings</li>
                    <li><strong>Documents</strong> - Uploaded files</li>
                    <li><strong>Financial</strong> - Claims, expenses, recoveries</li>
                    <li><strong>Collateral</strong> - Security details</li>
                    <li><strong>History</strong> - Case timeline</li>
                  </ul>
                </li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Edit className="h-4 w-4" /> Updating Case Status
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Open the case details page</li>
                <li>Click <Badge variant="secondary">Edit Case</Badge></li>
                <li>Update the status:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li><Badge variant="outline">Filing</Badge> - Initial stage</li>
                    <li><Badge variant="outline">Evidence</Badge> - Collecting evidence</li>
                    <li><Badge variant="outline">Arguments</Badge> - Court proceedings</li>
                    <li><Badge variant="outline">Judgment</Badge> - Awaiting decision</li>
                    <li><Badge variant="outline">Execution</Badge> - Enforcing judgment</li>
                    <li><Badge variant="outline">Closed</Badge> - Case completed</li>
                  </ul>
                </li>
                <li>Click <Badge variant="secondary">Save Changes</Badge></li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Hearing Management */}
        <AccordionItem value="hearings" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              3. Managing Hearings
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Adding a Hearing
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Open the case details page</li>
                <li>Go to the <strong>Hearings</strong> tab</li>
                <li>Click <Badge variant="secondary">Add Hearing</Badge></li>
                <li>Fill in the details:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li><strong>Date</strong> - Hearing date (DD/MM/YYYY format)</li>
                    <li><strong>Time</strong> - Scheduled time</li>
                    <li><strong>Judge Name</strong> - Presiding judge</li>
                    <li><strong>Purpose</strong> - Reason for hearing</li>
                    <li><strong>Notes</strong> - Additional details</li>
                  </ul>
                </li>
                <li>Click <Badge variant="secondary">Save Hearing</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Edit className="h-4 w-4" /> Recording Hearing Outcome
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Find the hearing in the list</li>
                <li>Click <Edit className="h-4 w-4 inline" /> to edit</li>
                <li>Update the outcome:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Attended / Adjourned / Dismissed</li>
                    <li>Add remarks from the hearing</li>
                    <li>Set next hearing date if applicable</li>
                  </ul>
                </li>
                <li>Click <Badge variant="secondary">Update</Badge></li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Document Management */}
        <AccordionItem value="documents" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              4. Document Management
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Upload className="h-4 w-4" /> Uploading Documents
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Open the case details page</li>
                <li>Go to the <strong>Documents</strong> tab</li>
                <li>Click <Badge variant="secondary">Upload Document</Badge></li>
                <li>Select the file from your computer</li>
                <li>Choose the document category:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Legal Document</li>
                    <li>Court Order</li>
                    <li>Evidence</li>
                    <li>Correspondence</li>
                    <li>Financial Record</li>
                  </ul>
                </li>
                <li>Add a description (optional)</li>
                <li>Click <Badge variant="secondary">Upload</Badge></li>
              </ol>
              <p className="text-sm text-muted-foreground mt-2">
                Supported formats: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (Max 20MB)
              </p>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Download className="h-4 w-4" /> Downloading Documents
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Find the document in the list</li>
                <li>Click the <Download className="h-4 w-4 inline" /> download icon</li>
                <li>The file will download to your computer</li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Document Versioning</h4>
              <p className="text-muted-foreground">
                When you upload a new version of an existing document:
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Previous versions are preserved</li>
                <li>Click "Version History" to see all versions</li>
                <li>You can download any previous version</li>
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Alert Management */}
        <AccordionItem value="alerts" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              5. Alerts & Reminders
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Understanding Alerts</h4>
              <p className="text-muted-foreground">Alerts notify you about important events:</p>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2"><Calendar className="h-4 w-4" /> <strong>Hearing Reminders</strong> - Upcoming court dates</li>
                <li className="flex items-center gap-2"><FileText className="h-4 w-4" /> <strong>Document Due</strong> - Pending submissions</li>
                <li className="flex items-center gap-2"><Clock className="h-4 w-4" /> <strong>Deadline Alerts</strong> - Important deadlines</li>
                <li className="flex items-center gap-2"><Scale className="h-4 w-4" /> <strong>Case Updates</strong> - Status changes</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Creating an Alert
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Click <strong>Alerts</strong> in the sidebar</li>
                <li>Click <Badge variant="secondary">Add Alert</Badge></li>
                <li>Fill in the details:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Title - Brief description</li>
                    <li>Message - Detailed information</li>
                    <li>Priority - Low / Medium / High</li>
                    <li>Due Date - When action is needed</li>
                    <li>Link to Case (optional)</li>
                  </ul>
                </li>
                <li>Click <Badge variant="secondary">Create Alert</Badge></li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Managing Alerts</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" /> 
                  Click the <strong>tick</strong> to mark as resolved
                </li>
                <li className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" /> 
                  Click the <strong>cross</strong> to dismiss
                </li>
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Lawyer Information */}
        <AccordionItem value="lawyers" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-primary" />
              6. Working with Lawyers
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Viewing Panel Lawyers</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Click <strong>Lawyers</strong> in the sidebar</li>
                <li>View the list of approved panel lawyers</li>
                <li>Use search to find lawyers by name or specialization</li>
                <li>Click on a lawyer to see their details:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Contact information</li>
                    <li>Specialization areas</li>
                    <li>Fee structure</li>
                    <li>Cases assigned</li>
                  </ul>
                </li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Plus className="h-4 w-4" /> Requesting a New Lawyer
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Click <Badge variant="secondary">Add Lawyer</Badge></li>
                <li>Fill in the lawyer details:
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Full name and bar registration</li>
                    <li>Contact details</li>
                    <li>Specialization</li>
                    <li>Fee structure</li>
                  </ul>
                </li>
                <li>Select approvers for the workflow</li>
                <li>Submit for approval</li>
                <li>Track approval status in the Lawyers page</li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Assigning a Lawyer to a Case</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Open the case details page</li>
                <li>Click <Badge variant="secondary">Edit Case</Badge></li>
                <li>In the "Assigned Lawyer" field, select from approved lawyers</li>
                <li>Click <Badge variant="secondary">Save Changes</Badge></li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Tips & Best Practices */}
        <AccordionItem value="tips" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" />
              7. Tips & Best Practices
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            <div className="space-y-3">
              <h4 className="font-medium">Daily Workflow</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Start by checking the <strong>Dashboard</strong> for an overview</li>
                <li>Review <strong>Alerts</strong> for urgent tasks</li>
                <li>Check upcoming <strong>Hearings</strong> for the week</li>
                <li>Update case statuses after each hearing</li>
                <li>Upload documents promptly after receiving them</li>
              </ol>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Document Naming Conventions</h4>
              <p className="text-muted-foreground">Use clear, consistent names for documents:</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><code>BC_2024_001_Plaint.pdf</code> - Case plaint</li>
                <li><code>BC_2024_001_CourtOrder_15Jan2024.pdf</code> - Court order with date</li>
                <li><code>BC_2024_001_Evidence_BankStatement.pdf</code> - Evidence document</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Keyboard Shortcuts</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><kbd className="px-2 py-1 bg-muted rounded text-xs">/</kbd> - Focus search bar</li>
                <li><kbd className="px-2 py-1 bg-muted rounded text-xs">Esc</kbd> - Close dialogs</li>
                <li><kbd className="px-2 py-1 bg-muted rounded text-xs">Ctrl + S</kbd> - Save current form</li>
              </ul>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium">Getting Help</h4>
              <p className="text-muted-foreground">
                If you encounter any issues:
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Contact your system administrator</li>
                <li>Refer back to this training guide</li>
                <li>Check the system announcements for updates</li>
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
