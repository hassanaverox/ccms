/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Enterprise Training & Documentation Module
 * 
 * Comprehensive training documentation for:
 * - End Users: Step-by-step guides for daily operations
 * - Administrators: System configuration and user management
 * - Technical Staff: API documentation, architecture, and deployment
 * 
 * @module pages/training
 * @author Averox Ltd Development Team
 * @version 2.0.0
 */

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  generateUserGuidePDF, 
  generateAdminGuidePDF, 
  generateTechnicalDocsPDF,
  generateAllDocsPDF 
} from "@/lib/pdf-export";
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
  HelpCircle,
  Server,
  Database,
  Lock,
  Key,
  Globe,
  Cloud,
  HardDrive,
  Code,
  Layers,
  GitBranch,
  Cpu,
  Monitor,
  Smartphone,
  AlertTriangle,
  Info,
  Zap,
  FileCode,
  Terminal,
  Network,
  ShieldCheck,
  Activity,
  BarChart3,
  Wallet,
  Building2,
  Landmark,
  Folder,
  FolderOpen,
  CheckSquare,
  ListChecks,
  ArrowRight,
  ExternalLink
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function TrainingPage() {
  const [activeTab, setActiveTab] = useState("user");
  const { toast } = useToast();

  const handleDownloadAll = () => {
    try {
      generateAllDocsPDF();
      toast({
        title: "PDFs Downloaded",
        description: "All training guides have been downloaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to generate PDFs. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadUserGuide = () => {
    try {
      generateUserGuidePDF();
      toast({
        title: "User Guide Downloaded",
        description: "End User Training Guide PDF has been downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadAdminGuide = () => {
    try {
      generateAdminGuidePDF();
      toast({
        title: "Admin Guide Downloaded",
        description: "Administrator Guide PDF has been downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTechnicalDocs = () => {
    try {
      generateTechnicalDocsPDF();
      toast({
        title: "Technical Docs Downloaded",
        description: "Technical Documentation PDF has been downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="border-b px-6 py-4 bg-gradient-to-r from-primary/5 to-primary/10">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="p-2 rounded-lg bg-primary/10">
            <GraduationCap className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-training-title">
              Averox Legal Training Center
            </h1>
            <p className="text-muted-foreground">
              Enterprise Documentation for Court Case Management System
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline">
              Version 2.0
            </Badge>
            <Button 
              variant="default" 
              size="sm" 
              onClick={handleDownloadAll}
              data-testid="button-download-all-pdfs"
            >
              <Download className="h-4 w-4 mr-2" />
              Download All PDFs
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
          <TabsList className="grid w-full max-w-2xl grid-cols-3 mb-6">
            <TabsTrigger value="user" data-testid="tab-user-training" className="gap-2">
              <Users className="h-4 w-4" />
              User Guide
            </TabsTrigger>
            <TabsTrigger value="admin" data-testid="tab-admin-training" className="gap-2">
              <Shield className="h-4 w-4" />
              Administrator Guide
            </TabsTrigger>
            <TabsTrigger value="technical" data-testid="tab-technical-training" className="gap-2">
              <Server className="h-4 w-4" />
              Technical Documentation
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[calc(100vh-220px)]">
            <TabsContent value="user" className="mt-0">
              <UserTrainingGuide onDownload={handleDownloadUserGuide} />
            </TabsContent>

            <TabsContent value="admin" className="mt-0">
              <AdminTrainingGuide onDownload={handleDownloadAdminGuide} />
            </TabsContent>

            <TabsContent value="technical" className="mt-0">
              <TechnicalDocumentation onDownload={handleDownloadTechnicalDocs} />
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </div>
    </div>
  );
}

function QuickReferenceCard({ icon: Icon, title, items }: { icon: any; title: string; items: string[] }) {
  return (
    <Card className="bg-muted/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Icon className="h-4 w-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <ul className="text-xs space-y-1 text-muted-foreground">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-1">
              <ChevronRight className="h-3 w-3 mt-0.5 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function UserTrainingGuide({ onDownload }: { onDownload: () => void }) {
  return (
    <div className="space-y-6 pr-4">
      <Card className="bg-gradient-to-r from-primary/5 to-transparent border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                End User Training Guide
              </CardTitle>
              <CardDescription>
                Complete step-by-step guide for legal officers to manage court cases, hearings, documents, and daily operations
              </CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onDownload}
              data-testid="button-download-user-guide"
            >
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <QuickReferenceCard 
              icon={Briefcase} 
              title="Cases" 
              items={["Create new cases", "Track claim amounts", "Manage case stages", "Assign lawyers"]} 
            />
            <QuickReferenceCard 
              icon={Calendar} 
              title="Hearings" 
              items={["Schedule hearings", "Record outcomes", "Set reminders", "Track adjournments"]} 
            />
            <QuickReferenceCard 
              icon={FileText} 
              title="Documents" 
              items={["Upload files", "Categorize docs", "Version control", "Secure storage"]} 
            />
            <QuickReferenceCard 
              icon={Bell} 
              title="Alerts" 
              items={["Hearing reminders", "Deadline alerts", "Priority tasks", "System notifications"]} 
            />
          </div>
        </CardContent>
      </Card>

      <Accordion type="multiple" className="space-y-4" defaultValue={["getting-started"]}>
        {/* Getting Started */}
        <AccordionItem value="getting-started" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-getting-started">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <BookOpen className="h-5 w-5" />
              </div>
              <span>1. Getting Started</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  Logging Into the System
                </h4>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Open your web browser and navigate to the Averox Legal URL provided by your administrator</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Enter your <strong>Username</strong> (provided by IT department)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Enter your <strong>Password</strong> (change immediately on first login)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Click <Badge>Login</Badge> to access the Dashboard</p>
                  </div>
                </div>
                <Card className="bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20 dark:border-amber-500/30">
                  <CardContent className="pt-4 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                      <strong>Security Tip:</strong> Never share your login credentials. Change your password every 90 days as per bank security policy.
                    </p>
                  </CardContent>
                </Card>
              </div>
              
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Monitor className="h-4 w-4" />
                  Navigation Overview
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <BarChart3 className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Dashboard</p>
                      <p className="text-xs text-muted-foreground">Overview of cases, statistics, and quick actions</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Briefcase className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Cases</p>
                      <p className="text-xs text-muted-foreground">Create, view, and manage litigation cases</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Calendar className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Calendar</p>
                      <p className="text-xs text-muted-foreground">Hearing schedule and court dates</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Scale className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Lawyers</p>
                      <p className="text-xs text-muted-foreground">Panel lawyers and assignments</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Bell className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Alerts</p>
                      <p className="text-xs text-muted-foreground">Notifications and reminders</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Case Management */}
        <AccordionItem value="cases" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-cases">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Briefcase className="h-5 w-5" />
              </div>
              <span>2. Case Management</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Creating a New Case
              </h4>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Navigate to <strong>Cases</strong> from the sidebar</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Click <Badge>Add Case</Badge> button</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Enter <strong>Case Number</strong> (e.g., BC/2024/LHR/001)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Enter <strong>Case Title</strong> - descriptive name of the case</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 5</Badge>
                    <p className="text-muted-foreground">Select <strong>Court Type</strong>:
                      <span className="flex flex-wrap gap-1 mt-1">
                        <Badge variant="secondary">Banking Court</Badge>
                        <Badge variant="secondary">High Court</Badge>
                        <Badge variant="secondary">Supreme Court</Badge>
                        <Badge variant="secondary">Civil Court</Badge>
                      </span>
                    </p>
                  </div>
                </div>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 6</Badge>
                    <p className="text-muted-foreground">Enter <strong>Court City</strong> (e.g., Lahore, Karachi)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 7</Badge>
                    <p className="text-muted-foreground">Enter <strong>Filing Date</strong> in DD/MM/YYYY format</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 8</Badge>
                    <p className="text-muted-foreground">Add customer details:
                      <ul className="list-disc list-inside ml-2 mt-1 text-sm">
                        <li>Account Number</li>
                        <li>Customer Name (Defendant)</li>
                        <li>CNIC (if available)</li>
                      </ul>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 9</Badge>
                    <p className="text-muted-foreground">Enter claim amounts (PKR):
                      <ul className="list-disc list-inside ml-2 mt-1 text-sm">
                        <li>Principal Amount</li>
                        <li>Interest/Markup</li>
                        <li>Total Claim</li>
                      </ul>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 10</Badge>
                    <p className="text-muted-foreground">Click <Badge>Create Case</Badge></p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Search className="h-4 w-4" />
                Finding and Viewing Cases
              </h4>
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Search Options</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Case Number</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Case Title</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Account Number</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Customer Name</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Lawyer Name</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Filter Options</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> By Court Type</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> By Status</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> By Region/City</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> By Date Range</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> By Assigned Lawyer</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Case Tabs</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Overview - Basic details</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Hearings - Court dates</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Documents - Files</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Financial - Expenses</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> History - Timeline</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <GitBranch className="h-4 w-4" />
                Case Status Workflow
              </h4>
              <div className="flex flex-wrap gap-2 items-center justify-center p-4 bg-muted/30 rounded-lg">
                <Badge className="bg-blue-500 dark:bg-blue-600">Filing</Badge>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <Badge className="bg-purple-500 dark:bg-purple-600">Evidence</Badge>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <Badge className="bg-orange-500 dark:bg-orange-600">Arguments</Badge>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <Badge className="bg-yellow-600 dark:bg-yellow-700">Judgment</Badge>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <Badge className="bg-teal-500 dark:bg-teal-600">Execution</Badge>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <Badge className="bg-green-600 dark:bg-green-700">Closed</Badge>
              </div>
              <p className="text-sm text-center text-muted-foreground">
                Update case status by clicking <strong>Edit Case</strong> and selecting the appropriate stage
              </p>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Hearing Management */}
        <AccordionItem value="hearings" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-hearings">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Calendar className="h-5 w-5" />
              </div>
              <span>3. Hearing Management</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Scheduling a Hearing
                </h4>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Open the relevant case</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Navigate to <strong>Hearings</strong> tab</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Click <Badge>Add Hearing</Badge></p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Enter hearing details:
                      <ul className="list-disc list-inside ml-2 mt-1 text-sm">
                        <li>Date (DD/MM/YYYY)</li>
                        <li>Time</li>
                        <li>Presiding Judge</li>
                        <li>Purpose/Agenda</li>
                      </ul>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 5</Badge>
                    <p className="text-muted-foreground">Click <Badge>Save Hearing</Badge></p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <CheckSquare className="h-4 w-4" />
                  Recording Hearing Outcome
                </h4>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Find the hearing in the list</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Click <Edit className="h-4 w-4 inline" /> edit icon</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Update the outcome:
                      <span className="flex flex-wrap gap-1 mt-1">
                        <Badge variant="secondary">Attended</Badge>
                        <Badge variant="secondary">Adjourned</Badge>
                        <Badge variant="secondary">Dismissed</Badge>
                        <Badge variant="secondary">Decided</Badge>
                      </span>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Add remarks and next date if applicable</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 5</Badge>
                    <p className="text-muted-foreground">Click <Badge>Update</Badge></p>
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-blue-500/10 dark:bg-blue-500/20 border-blue-500/20 dark:border-blue-500/30">
              <CardContent className="pt-4 flex items-start gap-2">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-500 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-700 dark:text-blue-400">
                  <strong>Pro Tip:</strong> Use the Calendar view to see all upcoming hearings across all your cases. You can access it from the sidebar.
                </p>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Document Management */}
        <AccordionItem value="documents" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-documents">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <FileText className="h-5 w-5" />
              </div>
              <span>4. Document Management</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Uploading Documents
                </h4>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Open the case and go to <strong>Documents</strong> tab</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Click <Badge>Upload Document</Badge></p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Select file from your computer (drag & drop supported)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Choose category:
                      <ul className="list-disc list-inside ml-2 mt-1 text-sm">
                        <li>Legal Document</li>
                        <li>Court Order</li>
                        <li>Evidence</li>
                        <li>Correspondence</li>
                        <li>Financial Record</li>
                      </ul>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 5</Badge>
                    <p className="text-muted-foreground">Add description and click <Badge>Upload</Badge></p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Document Security Features
                </h4>
                <div className="space-y-3">
                  <Card className="bg-muted/30">
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Lock className="h-4 w-4 text-green-600 dark:text-green-500" />
                        <span className="font-medium">Encryption</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        All documents are encrypted with AES-256-GCM encryption. Files are automatically encrypted during upload and decrypted only when downloaded by authorized users.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-muted/30">
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-2 mb-2">
                        <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                        <span className="font-medium">Version Control</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Previous versions are automatically preserved. Click "Version History" to view and restore older versions.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>

            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <h5 className="font-medium mb-2">Supported File Formats</h5>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">PDF</Badge>
                  <Badge variant="outline">DOC/DOCX</Badge>
                  <Badge variant="outline">XLS/XLSX</Badge>
                  <Badge variant="outline">JPG/JPEG</Badge>
                  <Badge variant="outline">PNG</Badge>
                  <Badge variant="outline">WEBP</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-2">Maximum file size: 20MB per document</p>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* Financial Tracking */}
        <AccordionItem value="financial" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-financial">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Wallet className="h-5 w-5" />
              </div>
              <span>5. Financial Tracking</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Landmark className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                    Collateral Management
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <ul className="space-y-1">
                    <li>• Property details</li>
                    <li>• Vehicle information</li>
                    <li>• Securities/guarantees</li>
                    <li>• Valuation records</li>
                  </ul>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                    Expense Tracking
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <ul className="space-y-1">
                    <li>• Court fees</li>
                    <li>• Lawyer fees</li>
                    <li>• Travel expenses</li>
                    <li>• Miscellaneous costs</li>
                  </ul>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
                    Recovery Tracking
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <ul className="space-y-1">
                    <li>• Amount recovered</li>
                    <li>• Payment milestones</li>
                    <li>• Settlement details</li>
                    <li>• Execution records</li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Recording an Expense
              </h4>
              <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 1</Badge>
                  <p className="text-muted-foreground">Open the case → <strong>Financial</strong> tab → <strong>Expenses</strong></p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 2</Badge>
                  <p className="text-muted-foreground">Click <Badge>Add Expense</Badge></p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 3</Badge>
                  <p className="text-muted-foreground">Enter description, amount (PKR), category, and date</p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 4</Badge>
                  <p className="text-muted-foreground">Attach receipt/voucher if available</p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 5</Badge>
                  <p className="text-muted-foreground">Click <Badge>Save Expense</Badge></p>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Alerts & Reminders */}
        <AccordionItem value="alerts" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-alerts">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Bell className="h-5 w-5" />
              </div>
              <span>6. Alerts & Reminders</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  Types of Alerts
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-3 bg-red-500/10 dark:bg-red-500/20 rounded-lg border border-red-500/20 dark:border-red-500/30">
                    <Badge className="bg-red-500 dark:bg-red-600">High</Badge>
                    <span className="text-sm">Urgent hearings, missed deadlines</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-orange-500/10 dark:bg-orange-500/20 rounded-lg border border-orange-500/20 dark:border-orange-500/30">
                    <Badge className="bg-orange-500 dark:bg-orange-600">Medium</Badge>
                    <span className="text-sm">Upcoming hearings, pending tasks</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-blue-500/10 dark:bg-blue-500/20 rounded-lg border border-blue-500/20 dark:border-blue-500/30">
                    <Badge className="bg-blue-500 dark:bg-blue-600">Low</Badge>
                    <span className="text-sm">Informational updates</span>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <CheckSquare className="h-4 w-4" />
                  Managing Alerts
                </h4>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
                    <strong>Mark Resolved</strong> - Click tick icon
                  </li>
                  <li className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-red-600 dark:text-red-500" />
                    <strong>Dismiss</strong> - Click cross icon
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                    <strong>Snooze</strong> - Set reminder for later
                  </li>
                  <li className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                    <strong>View Details</strong> - Click to see full info
                  </li>
                </ul>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Tips & Best Practices */}
        <AccordionItem value="tips" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-user-tips">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Zap className="h-5 w-5" />
              </div>
              <span>7. Tips & Best Practices</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <ListChecks className="h-4 w-4" />
                  Daily Workflow Checklist
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground pl-2">
                  <li>Check <strong>Dashboard</strong> for overview</li>
                  <li>Review <strong>Alerts</strong> for urgent tasks</li>
                  <li>Check <strong>Calendar</strong> for today's hearings</li>
                  <li>Update case statuses after hearings</li>
                  <li>Upload any new documents received</li>
                  <li>Record expenses and payments</li>
                </ol>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Document Naming Convention
                </h4>
                <div className="space-y-2 text-sm">
                  <code className="block p-2 bg-muted rounded text-xs">
                    BC_2024_001_Plaint.pdf
                  </code>
                  <code className="block p-2 bg-muted rounded text-xs">
                    BC_2024_001_CourtOrder_15Jan2024.pdf
                  </code>
                  <code className="block p-2 bg-muted rounded text-xs">
                    BC_2024_001_Evidence_BankStatement.pdf
                  </code>
                </div>
                <p className="text-xs text-muted-foreground">Format: CaseNumber_DocumentType_Date.ext</p>
              </div>
            </div>

            <Card className="bg-green-500/10 dark:bg-green-500/20 border-green-500/20 dark:border-green-500/30">
              <CardContent className="pt-4">
                <h5 className="font-medium mb-2 flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" />
                  Getting Help
                </h5>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Contact your system administrator for access issues</li>
                  <li>• Refer to this training guide for procedural questions</li>
                  <li>• Check system announcements for updates and maintenance notices</li>
                  <li>• For technical support, contact: support@averox.com</li>
                </ul>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function AdminTrainingGuide({ onDownload }: { onDownload: () => void }) {
  return (
    <div className="space-y-6 pr-4">
      <Card className="bg-gradient-to-r from-primary/5 to-transparent border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                System Administrator Guide
              </CardTitle>
              <CardDescription>
                Complete guide for system administrators to configure users, roles, permissions, and organizational settings
              </CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onDownload}
              data-testid="button-download-admin-guide"
            >
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <QuickReferenceCard 
              icon={Users} 
              title="User Management" 
              items={["Create users", "Assign roles", "Set permissions", "Manage access"]} 
            />
            <QuickReferenceCard 
              icon={Shield} 
              title="RBAC Configuration" 
              items={["Define roles", "Set hierarchy", "Field visibility", "Resource permissions"]} 
            />
            <QuickReferenceCard 
              icon={Building2} 
              title="Organization" 
              items={["Departments", "Regions", "Cities", "Branch structure"]} 
            />
            <QuickReferenceCard 
              icon={GitBranch} 
              title="Workflows" 
              items={["Approval steps", "Lawyer onboarding", "Sequential approvals", "Notifications"]} 
            />
          </div>
        </CardContent>
      </Card>

      <Accordion type="multiple" className="space-y-4">
        {/* Getting Started */}
        <AccordionItem value="getting-started" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-overview">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <BookOpen className="h-5 w-5" />
              </div>
              <span>1. Admin Panel Overview</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="space-y-3">
              <h4 className="font-medium">Accessing Admin Settings</h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Login with an administrator account (hierarchy level 80+)</li>
                <li>Click <strong>Admin Settings</strong> in the sidebar</li>
                <li>You will see tabs for: Users, Roles, Departments, Regions, Approval Flow, Storage, Security</li>
              </ol>
            </div>
            <Card className="bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20 dark:border-amber-500/30">
              <CardContent className="pt-4 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  <strong>Important:</strong> Only users with Admin (level 80) or Super Admin (level 100) roles can access Admin Settings. Regular users will see an "Access Denied" message.
                </p>
              </CardContent>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* User Management */}
        <AccordionItem value="user-management" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-users">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Users className="h-5 w-5" />
              </div>
              <span>2. User Management</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Creating a New User
                </h4>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Go to <strong>Admin Settings</strong> → <strong>Users</strong> tab</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Click <Badge>Add User</Badge></p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Fill in required fields:
                      <ul className="list-disc list-inside ml-2 mt-1 text-sm">
                        <li>Full Name</li>
                        <li>Username (unique login ID)</li>
                        <li>Email address</li>
                        <li>Initial password</li>
                        <li>Select Role</li>
                        <li>Select Department</li>
                      </ul>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Assign geographic access (Regions/Cities)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 5</Badge>
                    <p className="text-muted-foreground">Click <Badge>Create User</Badge></p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  User Access Control
                </h4>
                <div className="space-y-3">
                  <Card className="bg-muted/30">
                    <CardContent className="pt-4">
                      <h5 className="font-medium mb-2">Region-Based Access</h5>
                      <p className="text-sm text-muted-foreground">
                        Users can be restricted to specific regions. Leave empty for access to all regions.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-muted/30">
                    <CardContent className="pt-4">
                      <h5 className="font-medium mb-2">City-Based Access</h5>
                      <p className="text-sm text-muted-foreground">
                        Further restrict users to specific cities within their assigned regions.
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-muted/30">
                    <CardContent className="pt-4">
                      <h5 className="font-medium mb-2">Department Assignment</h5>
                      <p className="text-sm text-muted-foreground">
                        Assign users to departments for organizational reporting and case filtering.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Role Management */}
        <AccordionItem value="role-management" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-roles">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Shield className="h-5 w-5" />
              </div>
              <span>3. Role-Based Access Control (RBAC)</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold">System Role Hierarchy</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Level</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Key Permissions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge className="bg-red-500 dark:bg-red-600">100</Badge></TableCell>
                    <TableCell className="font-medium">Super Admin</TableCell>
                    <TableCell>Full system access, bypasses all restrictions</TableCell>
                    <TableCell>All permissions, system configuration</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-orange-500 dark:bg-orange-600">80</Badge></TableCell>
                    <TableCell className="font-medium">Admin</TableCell>
                    <TableCell>Manage users, roles, and settings</TableCell>
                    <TableCell>User CRUD, role management, settings</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-blue-500 dark:bg-blue-600">60</Badge></TableCell>
                    <TableCell className="font-medium">Manager</TableCell>
                    <TableCell>Approve lawyers, manage cases</TableCell>
                    <TableCell>Case management, approvals, reporting</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-green-500 dark:bg-green-600">40</Badge></TableCell>
                    <TableCell className="font-medium">User</TableCell>
                    <TableCell>Create and manage own cases</TableCell>
                    <TableCell>Case CRUD, document upload</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-gray-500">20</Badge></TableCell>
                    <TableCell className="font-medium">Viewer</TableCell>
                    <TableCell>Read-only access</TableCell>
                    <TableCell>View cases, download documents</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <Separator />

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Creating a Custom Role
                </h4>
                <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 1</Badge>
                    <p className="text-muted-foreground">Go to <strong>Admin Settings</strong> → <strong>Roles</strong></p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 2</Badge>
                    <p className="text-muted-foreground">Click <Badge>Add Role</Badge></p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 3</Badge>
                    <p className="text-muted-foreground">Enter role name, display name, description</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 4</Badge>
                    <p className="text-muted-foreground">Set hierarchy level (20-100)</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 5</Badge>
                    <p className="text-muted-foreground">Select resource permissions</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className="shrink-0">Step 6</Badge>
                    <p className="text-muted-foreground">Click <Badge>Create Role</Badge></p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Permission Types
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <Eye className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                    <span className="font-medium">View</span>
                    <span className="text-sm text-muted-foreground">- Read records</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <Plus className="h-4 w-4 text-green-600 dark:text-green-500" />
                    <span className="font-medium">Create</span>
                    <span className="text-sm text-muted-foreground">- Add new records</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <Edit className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                    <span className="font-medium">Edit</span>
                    <span className="text-sm text-muted-foreground">- Modify records</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <Trash2 className="h-4 w-4 text-red-600 dark:text-red-500" />
                    <span className="font-medium">Delete</span>
                    <span className="text-sm text-muted-foreground">- Remove records</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <CheckCircle className="h-4 w-4 text-purple-600" />
                    <span className="font-medium">Approve</span>
                    <span className="text-sm text-muted-foreground">- Approve pending items</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <Download className="h-4 w-4 text-teal-600" />
                    <span className="font-medium">Export</span>
                    <span className="text-sm text-muted-foreground">- Download data</span>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Field-Level Visibility Control
              </h4>
              <p className="text-muted-foreground">
                Control which sensitive fields users can see based on their role:
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Financial Fields</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Claim Amount</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Lawyer Fee</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Recovery Amount</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Sanctioned Amount</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Collateral Fields</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Property Value</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Vehicle Details</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Security Information</li>
                      <li className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /> Guarantee Details</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Organization Structure */}
        <AccordionItem value="org-structure" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-org">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Building className="h-5 w-5" />
              </div>
              <span>4. Organization Structure</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Departments
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>Go to <strong>Departments</strong> tab</li>
                  <li>Click <Badge>Add Department</Badge></li>
                  <li>Enter department name (e.g., "Legal", "Recovery")</li>
                  <li>Add description</li>
                  <li>Click <Badge>Create</Badge></li>
                </ol>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Regions
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>Go to <strong>Regions</strong> tab</li>
                  <li>Click <Badge>Add Region</Badge></li>
                  <li>Enter region name (e.g., "Punjab", "Sindh")</li>
                  <li>Click <Badge>Create</Badge></li>
                </ol>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  Cities
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>Go to <strong>Cities</strong> section</li>
                  <li>Click <Badge>Add City</Badge></li>
                  <li>Enter city name (e.g., "Lahore")</li>
                  <li>Select parent region</li>
                  <li>Click <Badge>Create</Badge></li>
                </ol>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Lawyer Approval Workflow */}
        <AccordionItem value="lawyer-workflow" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-lawyer">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <UserCheck className="h-5 w-5" />
              </div>
              <span>5. Lawyer Approval Workflow</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold">Default Approval Steps</h4>
              <div className="flex items-center justify-center gap-4 p-4 bg-muted/30 rounded-lg">
                <div className="text-center p-3 bg-background rounded-lg border">
                  <Badge>Step 1</Badge>
                  <p className="text-sm mt-1">Regional Head</p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
                <div className="text-center p-3 bg-background rounded-lg border">
                  <Badge>Step 2</Badge>
                  <p className="text-sm mt-1">Legal Head</p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
                <div className="text-center p-3 bg-background rounded-lg border">
                  <Badge>Step 3</Badge>
                  <p className="text-sm mt-1">Compliance Head</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Configuring Approval Steps
              </h4>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                <li>Go to <strong>Admin Settings</strong> → <strong>Approval Flow</strong></li>
                <li>View existing approval steps</li>
                <li>Click <Badge>Add Step</Badge> to add new approval step</li>
                <li>Enter step name and select approver role</li>
                <li>Use arrows to reorder steps</li>
                <li>Click <Badge>Save Configuration</Badge></li>
              </ol>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Storage Settings */}
        <AccordionItem value="storage" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-storage">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <HardDrive className="h-5 w-5" />
              </div>
              <span>6. Storage & Document Settings</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Document Encryption
                </h4>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Enable Encryption</span>
                      <Badge variant="outline">AES-256-GCM</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      When enabled, all uploaded documents are encrypted using industry-standard AES-256-GCM encryption with unique per-file salt.
                    </p>
                  </CardContent>
                </Card>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  Document Compression
                </h4>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Enable Compression</span>
                      <Badge variant="outline">Quality: 80%</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Reduce storage costs by compressing images (JPEG/PNG/WebP) and PDFs. Adjust quality slider from 20% to 100%.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Security Settings */}
        <AccordionItem value="security" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-admin-security">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span>7. Security Settings</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Key className="h-4 w-4" />
                    Password Policy
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <ul className="space-y-1">
                    <li>• Minimum length</li>
                    <li>• Complexity requirements</li>
                    <li>• Expiry period</li>
                    <li>• History (prevent reuse)</li>
                  </ul>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Session Policy
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <ul className="space-y-1">
                    <li>• Session timeout</li>
                    <li>• Max concurrent sessions</li>
                    <li>• Idle timeout</li>
                    <li>• Force logout</li>
                  </ul>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Smartphone className="h-4 w-4" />
                    Multi-Factor Auth
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <ul className="space-y-1">
                    <li>• Enable/Disable MFA</li>
                    <li>• TOTP authentication</li>
                    <li>• Email verification</li>
                    <li>• Recovery codes</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function TechnicalDocumentation({ onDownload }: { onDownload: () => void }) {
  return (
    <div className="space-y-6 pr-4">
      <Card className="bg-gradient-to-r from-primary/5 to-transparent border-primary/20">
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                Technical Documentation
              </CardTitle>
              <CardDescription>
                Comprehensive technical reference for system architects, DevOps engineers, and IT administrators
              </CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onDownload}
              data-testid="button-download-technical-docs"
            >
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <QuickReferenceCard 
              icon={Code} 
              title="Tech Stack" 
              items={["React 18 + TypeScript", "Express.js backend", "PostgreSQL database", "TanStack Query"]} 
            />
            <QuickReferenceCard 
              icon={Network} 
              title="API" 
              items={["RESTful endpoints", "JWT authentication", "Multi-tenant support", "Rate limiting"]} 
            />
            <QuickReferenceCard 
              icon={Lock} 
              title="Security" 
              items={["AES-256-GCM encryption", "RBAC authorization", "Session management", "Audit logging"]} 
            />
            <QuickReferenceCard 
              icon={Database} 
              title="Database" 
              items={["PostgreSQL 15+", "Drizzle ORM", "Migrations", "Backup/restore"]} 
            />
            <QuickReferenceCard 
              icon={Cloud} 
              title="Deployment" 
              items={["Cloud deployment", "On-premise setup", "Docker support", "High availability"]} 
            />
          </div>
        </CardContent>
      </Card>

      <Accordion type="multiple" className="space-y-4">
        {/* Technology Stack */}
        <AccordionItem value="tech-stack" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-stack">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Layers className="h-5 w-5" />
              </div>
              <span>1. Technology Stack</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Monitor className="h-4 w-4" />
                  Frontend Technologies
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Technology</TableHead>
                      <TableHead>Version</TableHead>
                      <TableHead>Purpose</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">React</TableCell>
                      <TableCell><Badge variant="outline">18.x</Badge></TableCell>
                      <TableCell>UI framework</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">TypeScript</TableCell>
                      <TableCell><Badge variant="outline">5.x</Badge></TableCell>
                      <TableCell>Type safety</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Vite</TableCell>
                      <TableCell><Badge variant="outline">5.x</Badge></TableCell>
                      <TableCell>Build tool</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">TailwindCSS</TableCell>
                      <TableCell><Badge variant="outline">3.x</Badge></TableCell>
                      <TableCell>Styling</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Shadcn/UI</TableCell>
                      <TableCell><Badge variant="outline">Latest</Badge></TableCell>
                      <TableCell>Component library</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">TanStack Query</TableCell>
                      <TableCell><Badge variant="outline">5.x</Badge></TableCell>
                      <TableCell>Data fetching</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Wouter</TableCell>
                      <TableCell><Badge variant="outline">3.x</Badge></TableCell>
                      <TableCell>Client routing</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">React Hook Form</TableCell>
                      <TableCell><Badge variant="outline">7.x</Badge></TableCell>
                      <TableCell>Form management</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
              <div className="space-y-4">
                <h4 className="font-semibold flex items-center gap-2">
                  <Server className="h-4 w-4" />
                  Backend Technologies
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Technology</TableHead>
                      <TableHead>Version</TableHead>
                      <TableHead>Purpose</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">Node.js</TableCell>
                      <TableCell><Badge variant="outline">20.x LTS</Badge></TableCell>
                      <TableCell>Runtime</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Express.js</TableCell>
                      <TableCell><Badge variant="outline">4.x</Badge></TableCell>
                      <TableCell>Web framework</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">TypeScript</TableCell>
                      <TableCell><Badge variant="outline">5.x</Badge></TableCell>
                      <TableCell>Type safety</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Drizzle ORM</TableCell>
                      <TableCell><Badge variant="outline">Latest</Badge></TableCell>
                      <TableCell>Database ORM</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">PostgreSQL</TableCell>
                      <TableCell><Badge variant="outline">15+</Badge></TableCell>
                      <TableCell>Database</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Zod</TableCell>
                      <TableCell><Badge variant="outline">3.x</Badge></TableCell>
                      <TableCell>Validation</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Nodemailer</TableCell>
                      <TableCell><Badge variant="outline">6.x</Badge></TableCell>
                      <TableCell>Email service</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Sharp</TableCell>
                      <TableCell><Badge variant="outline">Latest</Badge></TableCell>
                      <TableCell>Image processing</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* System Architecture */}
        <AccordionItem value="architecture" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-architecture">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Network className="h-5 w-5" />
              </div>
              <span>2. System Architecture</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold">Architecture Overview</h4>
              <Card className="bg-muted/30 p-4">
                <pre className="text-xs overflow-x-auto font-mono">
{`┌─────────────────────────────────────────────────────────────────┐
│                      CLIENT (Browser)                            │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  React 18 + TypeScript + Vite + TailwindCSS             │    │
│  │  ├── Pages (dashboard, cases, lawyers, etc.)            │    │
│  │  ├── Components (UI components, forms)                   │    │
│  │  └── State Management (TanStack Query)                   │    │
│  └─────────────────────────────────────────────────────────┘    │
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTPS / REST API
┌───────────────────────────────▼─────────────────────────────────┐
│                      SERVER (Express.js)                         │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Middleware Layer                                        │    │
│  │  ├── Authentication (Session-based)                      │    │
│  │  ├── Authorization (RBAC + Multi-tenant)                 │    │
│  │  ├── Rate Limiting                                       │    │
│  │  └── Audit Logging                                       │    │
│  └─────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Route Modules                                           │    │
│  │  ├── authRoutes      (login, logout, registration)       │    │
│  │  ├── caseRoutes      (CRUD, hearings, parties)           │    │
│  │  ├── lawyerRoutes    (onboarding, approvals)             │    │
│  │  ├── documentRoutes  (upload, download, versioning)      │    │
│  │  ├── financialRoutes (expenses, recoveries, collateral)  │    │
│  │  ├── adminRoutes     (users, roles, departments)         │    │
│  │  ├── alertRoutes     (notifications, reminders)          │    │
│  │  ├── dashboardRoutes (metrics, search)                   │    │
│  │  ├── securityRoutes  (audit, MFA, policies)              │    │
│  │  └── emailRoutes     (SMTP configuration)                │    │
│  └─────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Services Layer                                          │    │
│  │  ├── AuditService    (activity logging)                  │    │
│  │  ├── MFAService      (two-factor authentication)         │    │
│  │  ├── SessionService  (session management)                │    │
│  │  └── EmailService    (notifications via SMTP)            │    │
│  └─────────────────────────────────────────────────────────┘    │
└───────────────────────────────┬─────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
┌───────▼───────┐    ┌──────────▼──────────┐    ┌──────▼──────┐
│  PostgreSQL   │    │   Object Storage    │    │    SMTP     │
│   Database    │    │   (GCS Backend)     │    │   Server    │
│  ├── Users    │    │  ├── Documents      │    │  (Email)    │
│  ├── Cases    │    │  ├── Attachments    │    │             │
│  ├── Lawyers  │    │  └── Encrypted      │    │             │
│  └── Audit    │    │      Files          │    │             │
└───────────────┘    └─────────────────────┘    └─────────────┘`}
                </pre>
              </Card>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Project Structure</h4>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Folder className="h-4 w-4" />
                      Server Structure
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs font-mono text-muted-foreground">
{`server/
├── index.ts              # Entry point
├── db.ts                 # Database connection
├── dbStorage.ts          # Storage implementation
├── storage.ts            # Storage interface
├── middleware/
│   └── auth.ts           # Auth helpers
├── routes/
│   ├── index.ts          # Route aggregator
│   ├── authRoutes.ts     
│   ├── caseRoutes.ts     
│   ├── lawyerRoutes.ts   
│   ├── documentRoutes.ts 
│   ├── financialRoutes.ts
│   ├── adminRoutes.ts    
│   ├── alertRoutes.ts    
│   ├── dashboardRoutes.ts
│   ├── emailRoutes.ts    
│   └── securityRoutes.ts 
├── services/
│   ├── auditService.ts   
│   ├── mfaService.ts     
│   ├── securityPolicyService.ts
│   └── sessionService.ts 
├── object_storage/
│   ├── index.ts          
│   ├── objectStorage.ts  
│   ├── objectAcl.ts      
│   └── routes.ts         
└── utils/
    ├── documentProcessor.ts
    └── emailService.ts`}
                    </pre>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <FolderOpen className="h-4 w-4" />
                      Client Structure
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs font-mono text-muted-foreground">
{`client/src/
├── App.tsx               # Main app
├── main.tsx              # React root
├── pages/
│   ├── dashboard.tsx     
│   ├── cases.tsx         
│   ├── case-detail.tsx   
│   ├── case-form.tsx     
│   ├── calendar.tsx      
│   ├── documents.tsx     
│   ├── alerts.tsx        
│   ├── lawyers.tsx       
│   ├── pending-approvals.tsx
│   ├── settings.tsx      
│   ├── admin-settings.tsx
│   ├── login.tsx         
│   ├── reset-password.tsx
│   └── training.tsx      
├── components/
│   ├── app-sidebar.tsx   
│   └── ui/               
└── lib/
    ├── queryClient.ts    
    ├── utils.ts          
    ├── use-permissions.ts
    └── theme-provider.tsx`}
                    </pre>
                  </CardContent>
                </Card>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* API Documentation */}
        <AccordionItem value="api" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-api">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Code className="h-5 w-5" />
              </div>
              <span>3. REST API Reference</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold">API Endpoints Overview</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Module</TableHead>
                    <TableHead>Base Path</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Auth Required</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Authentication</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/auth</code></TableCell>
                    <TableCell>Login, logout, session management</TableCell>
                    <TableCell><Badge variant="outline">Partial</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Cases</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/cases</code></TableCell>
                    <TableCell>Case CRUD, hearings, parties</TableCell>
                    <TableCell><Badge>Yes</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Lawyers</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/lawyers</code></TableCell>
                    <TableCell>Lawyer management, approvals</TableCell>
                    <TableCell><Badge>Yes</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Documents</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/documents</code></TableCell>
                    <TableCell>File upload/download</TableCell>
                    <TableCell><Badge>Yes</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Alerts</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/alerts</code></TableCell>
                    <TableCell>Notifications, reminders</TableCell>
                    <TableCell><Badge>Yes</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Financial</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/collaterals</code></TableCell>
                    <TableCell>Collaterals, expenses, recoveries</TableCell>
                    <TableCell><Badge>Yes</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Admin</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/users</code></TableCell>
                    <TableCell>User, role, permission management</TableCell>
                    <TableCell><Badge className="bg-red-500 dark:bg-red-600">Admin</Badge></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Dashboard</TableCell>
                    <TableCell><code className="text-xs bg-muted px-1 rounded">/api/dashboard</code></TableCell>
                    <TableCell>Metrics, search, statistics</TableCell>
                    <TableCell><Badge>Yes</Badge></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Sample API Endpoints</h4>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Authentication</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono space-y-2">
                    <div><Badge variant="secondary" className="text-[10px]">POST</Badge> /api/auth/login</div>
                    <div><Badge variant="secondary" className="text-[10px]">POST</Badge> /api/auth/logout</div>
                    <div><Badge variant="secondary" className="text-[10px]">GET</Badge> /api/auth/me</div>
                    <div><Badge variant="secondary" className="text-[10px]">POST</Badge> /api/auth/forgot-password</div>
                    <div><Badge variant="secondary" className="text-[10px]">POST</Badge> /api/auth/reset-password</div>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Cases</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono space-y-2">
                    <div><Badge className="bg-green-600 dark:bg-green-700 text-[10px]">GET</Badge> /api/cases</div>
                    <div><Badge className="bg-green-600 dark:bg-green-700 text-[10px]">GET</Badge> /api/cases/:id</div>
                    <div><Badge className="bg-blue-600 dark:bg-blue-700 text-[10px]">POST</Badge> /api/cases</div>
                    <div><Badge className="bg-orange-600 dark:bg-orange-700 text-[10px]">PATCH</Badge> /api/cases/:id</div>
                    <div><Badge className="bg-red-600 dark:bg-red-700 text-[10px]">DELETE</Badge> /api/cases/:id</div>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Hearings</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono space-y-2">
                    <div><Badge className="bg-green-600 dark:bg-green-700 text-[10px]">GET</Badge> /api/cases/:id/hearings</div>
                    <div><Badge className="bg-blue-600 dark:bg-blue-700 text-[10px]">POST</Badge> /api/cases/:id/hearings</div>
                    <div><Badge className="bg-orange-600 dark:bg-orange-700 text-[10px]">PATCH</Badge> /api/hearings/:id</div>
                    <div><Badge className="bg-red-600 dark:bg-red-700 text-[10px]">DELETE</Badge> /api/hearings/:id</div>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Documents</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono space-y-2">
                    <div><Badge className="bg-green-600 dark:bg-green-700 text-[10px]">GET</Badge> /api/documents</div>
                    <div><Badge className="bg-blue-600 dark:bg-blue-700 text-[10px]">POST</Badge> /api/uploads/process</div>
                    <div><Badge className="bg-green-600 dark:bg-green-700 text-[10px]">GET</Badge> /objects/uploads/:id</div>
                    <div><Badge className="bg-red-600 dark:bg-red-700 text-[10px]">DELETE</Badge> /api/documents/:id</div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Request/Response Format</h4>
              <Card className="bg-muted/30">
                <CardContent className="pt-4">
                  <pre className="text-xs font-mono overflow-x-auto">
{`// Authentication Header
Authorization: Bearer <session_token>

// Request Body (JSON)
Content-Type: application/json

// Success Response
{
  "success": true,
  "data": { ... }
}

// Error Response
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}

// Pagination
GET /api/cases?page=1&limit=20&sort=createdAt&order=desc`}
                  </pre>
                </CardContent>
              </Card>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Security & Encryption */}
        <AccordionItem value="security" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-security">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Lock className="h-5 w-5" />
              </div>
              <span>4. Security & Encryption</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                Security Features
              </h4>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-green-500/10 dark:bg-green-500/20 border-green-500/20 dark:border-green-500/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Lock className="h-4 w-4 text-green-600 dark:text-green-500" />
                      Document Encryption
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm">
                    <ul className="space-y-2 text-muted-foreground">
                      <li><strong>Algorithm:</strong> AES-256-GCM</li>
                      <li><strong>Key Derivation:</strong> scrypt (N=16384, r=8, p=1)</li>
                      <li><strong>Salt:</strong> Unique 16-byte random salt per file</li>
                      <li><strong>IV:</strong> 12-byte initialization vector</li>
                      <li><strong>Auth Tag:</strong> 16-byte authentication tag</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-blue-500/10 dark:bg-blue-500/20 border-blue-500/20 dark:border-blue-500/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Key className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                      Key Management
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm">
                    <ul className="space-y-2 text-muted-foreground">
                      <li><strong>Primary Key:</strong> DOCUMENT_ENCRYPTION_KEY env var</li>
                      <li><strong>Fallback:</strong> SESSION_SECRET as backup</li>
                      <li><strong>Storage:</strong> Environment variables (never in code)</li>
                      <li><strong>Rotation:</strong> Supported with re-encryption</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Encryption Implementation</h4>
              <Card className="bg-muted/30">
                <CardContent className="pt-4">
                  <pre className="text-xs font-mono overflow-x-auto">
{`// Document Encryption Process
1. Generate unique 16-byte salt for each file
2. Derive encryption key using scrypt:
   - Input: Master key + salt
   - Parameters: N=16384, r=8, p=1, keyLen=32
3. Generate 12-byte random IV
4. Encrypt file content with AES-256-GCM
5. Store: salt (16) + iv (12) + authTag (16) + encryptedData

// Password Hashing (User accounts)
- Algorithm: bcrypt
- Rounds: 12
- Salt: Auto-generated per password

// Session Security
- Session ID: Cryptographically random
- Storage: Server-side with HttpOnly cookies
- Expiry: Configurable (default 24 hours)`}
                  </pre>
                </CardContent>
              </Card>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Authorization Model
              </h4>
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Multi-Tenancy</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• Tenant ID in session</li>
                      <li>• Data isolation per bank</li>
                      <li>• Cross-tenant access blocked</li>
                      <li>• 403 on violation</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Role-Based (RBAC)</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• 5 hierarchy levels</li>
                      <li>• 13 resource types</li>
                      <li>• 6 action types</li>
                      <li>• Field-level visibility</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Audit Logging</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• All CRUD operations</li>
                      <li>• User, timestamp, IP</li>
                      <li>• Before/after values</li>
                      <li>• Immutable log entries</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Database */}
        <AccordionItem value="database" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-database">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Database className="h-5 w-5" />
              </div>
              <span>5. Database Architecture</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="space-y-4">
              <h4 className="font-semibold">Database Specifications</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Specification</TableHead>
                    <TableHead>Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Database Engine</TableCell>
                    <TableCell>PostgreSQL 15+ (Neon-backed for cloud)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">ORM</TableCell>
                    <TableCell>Drizzle ORM with TypeScript</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Schema Definition</TableCell>
                    <TableCell>shared/schema.ts</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Migrations</TableCell>
                    <TableCell>drizzle-kit push (development) / migrate (production)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Connection Pooling</TableCell>
                    <TableCell>pg connection pool (max 20 connections)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Backup Strategy</TableCell>
                    <TableCell>Point-in-time recovery, daily snapshots</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Core Database Tables</h4>
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">User Management</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• users</li>
                      <li>• roles</li>
                      <li>• permissions</li>
                      <li>• role_permissions</li>
                      <li>• field_permissions</li>
                      <li>• sessions</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Case Management</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• cases</li>
                      <li>• hearings</li>
                      <li>• parties</li>
                      <li>• case_notes</li>
                      <li>• case_history</li>
                      <li>• documents</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Financial & Org</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs font-mono text-muted-foreground">
                    <ul className="space-y-1">
                      <li>• collaterals</li>
                      <li>• expenses</li>
                      <li>• recoveries</li>
                      <li>• departments</li>
                      <li>• regions</li>
                      <li>• cities</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Database Commands</h4>
              <Card className="bg-muted/30">
                <CardContent className="pt-4">
                  <pre className="text-xs font-mono overflow-x-auto">
{`# Generate migrations from schema changes
npm run db:generate

# Push schema changes to database (development)
npm run db:push

# Run migrations (production)
npm run db:migrate

# Open Drizzle Studio (database GUI)
npm run db:studio

# Environment variables
DATABASE_URL=postgresql://user:pass@host:5432/dbname`}
                  </pre>
                </CardContent>
              </Card>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Cloud Deployment */}
        <AccordionItem value="cloud-deployment" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-cloud">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Cloud className="h-5 w-5" />
              </div>
              <span>6. Cloud Deployment Guide</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <Card className="bg-blue-500/10 dark:bg-blue-500/20 border-blue-500/20 dark:border-blue-500/30">
              <CardContent className="pt-4 flex items-start gap-2">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-500 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-700 dark:text-blue-400">
                  <strong>Recommended:</strong> Cloud deployment provides automatic scaling, managed database, SSL certificates, and high availability without infrastructure management overhead.
                </p>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <CheckSquare className="h-4 w-4" />
                Prerequisites
              </h4>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Required Services</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-600 dark:text-green-500" /> Cloud hosting platform (AWS/GCP/Azure)</li>
                      <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-600 dark:text-green-500" /> Managed PostgreSQL (RDS/Cloud SQL/Neon)</li>
                      <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-600 dark:text-green-500" /> Object storage (S3/GCS/Azure Blob)</li>
                      <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-600 dark:text-green-500" /> Domain with SSL certificate</li>
                      <li className="flex items-center gap-1"><CheckCircle className="h-3 w-3 text-green-600 dark:text-green-500" /> SMTP service for emails</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Minimum Requirements</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-center gap-1"><Cpu className="h-3 w-3" /> 2 vCPU</li>
                      <li className="flex items-center gap-1"><HardDrive className="h-3 w-3" /> 4 GB RAM</li>
                      <li className="flex items-center gap-1"><Database className="h-3 w-3" /> 20 GB SSD storage</li>
                      <li className="flex items-center gap-1"><Network className="h-3 w-3" /> 100 Mbps network</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Deployment Steps</h4>
              <div className="space-y-3 pl-6 border-l-2 border-primary/20">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 1</Badge>
                  <div className="text-muted-foreground">
                    <p className="font-medium text-foreground">Provision Database</p>
                    <p className="text-sm">Create PostgreSQL 15+ instance with 100+ connections, enable SSL</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 2</Badge>
                  <div className="text-muted-foreground">
                    <p className="font-medium text-foreground">Configure Object Storage</p>
                    <p className="text-sm">Create bucket, set CORS policy, configure access credentials</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 3</Badge>
                  <div className="text-muted-foreground">
                    <p className="font-medium text-foreground">Set Environment Variables</p>
                    <p className="text-sm">DATABASE_URL, SESSION_SECRET, DOCUMENT_ENCRYPTION_KEY, SMTP settings</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 4</Badge>
                  <div className="text-muted-foreground">
                    <p className="font-medium text-foreground">Build & Deploy</p>
                    <p className="text-sm">npm run build → Deploy to hosting platform</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 5</Badge>
                  <div className="text-muted-foreground">
                    <p className="font-medium text-foreground">Run Migrations</p>
                    <p className="text-sm">npm run db:migrate to initialize database schema</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">Step 6</Badge>
                  <div className="text-muted-foreground">
                    <p className="font-medium text-foreground">Configure DNS & SSL</p>
                    <p className="text-sm">Point domain to deployment, enable HTTPS</p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Environment Variables</h4>
              <Card className="bg-muted/30">
                <CardContent className="pt-4">
                  <pre className="text-xs font-mono overflow-x-auto">
{`# Database
DATABASE_URL=postgresql://user:password@host:5432/averox_legal

# Security (Generate secure random values)
SESSION_SECRET=<64-character-random-string>
DOCUMENT_ENCRYPTION_KEY=<64-character-random-string>

# Object Storage
OBJECT_STORAGE_BUCKET=averox-legal-documents
OBJECT_STORAGE_REGION=us-central1
OBJECT_STORAGE_ACCESS_KEY=<access-key>
OBJECT_STORAGE_SECRET_KEY=<secret-key>

# Email (SMTP)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=noreply@bank.com
SMTP_PASSWORD=<smtp-password>
SMTP_FROM=Averox Legal <noreply@bank.com>

# Application
NODE_ENV=production
PORT=5000`}
                  </pre>
                </CardContent>
              </Card>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* On-Premise Deployment */}
        <AccordionItem value="onprem-deployment" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-onprem">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <Server className="h-5 w-5" />
              </div>
              <span>7. On-Premise Installation Guide</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <Card className="bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20 dark:border-amber-500/30">
              <CardContent className="pt-4 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  <strong>Note:</strong> On-premise installation requires dedicated IT infrastructure and expertise. Ensure your team has experience with Linux server administration, PostgreSQL, and Node.js deployment.
                </p>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <CheckSquare className="h-4 w-4" />
                Hardware Requirements
              </h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Component</TableHead>
                    <TableHead>Minimum</TableHead>
                    <TableHead>Recommended (Production)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Application Server</TableCell>
                    <TableCell>2 vCPU, 4 GB RAM</TableCell>
                    <TableCell>4 vCPU, 8 GB RAM</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Database Server</TableCell>
                    <TableCell>2 vCPU, 4 GB RAM, 50 GB SSD</TableCell>
                    <TableCell>4 vCPU, 16 GB RAM, 200 GB SSD</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">File Storage</TableCell>
                    <TableCell>100 GB</TableCell>
                    <TableCell>1 TB+ with RAID</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Network</TableCell>
                    <TableCell>100 Mbps</TableCell>
                    <TableCell>1 Gbps with redundancy</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Terminal className="h-4 w-4" />
                Software Prerequisites
              </h4>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Operating System</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Ubuntu Server 22.04 LTS (recommended)</li>
                      <li>• RHEL 8/9 or CentOS Stream 8/9</li>
                      <li>• Debian 11/12</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Required Software</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Node.js 20.x LTS</li>
                      <li>• PostgreSQL 15+</li>
                      <li>• nginx (reverse proxy)</li>
                      <li>• PM2 (process manager)</li>
                      <li>• certbot (SSL certificates)</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">Installation Commands</h4>
              <Card className="bg-muted/30">
                <CardContent className="pt-4">
                  <pre className="text-xs font-mono overflow-x-auto">
{`# 1. Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 2. Install PostgreSQL 15
sudo apt install postgresql-15 postgresql-contrib-15

# 3. Install nginx
sudo apt install nginx

# 4. Install PM2 globally
sudo npm install -g pm2

# 5. Clone application
git clone https://github.com/averox/averox-legal.git
cd averox-legal

# 6. Install dependencies
npm install

# 7. Build application
npm run build

# 8. Configure environment
cp .env.example .env
nano .env  # Edit with your settings

# 9. Run database migrations
npm run db:migrate

# 10. Start with PM2
pm2 start npm --name "averox-legal" -- start
pm2 save
pm2 startup`}
                  </pre>
                </CardContent>
              </Card>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold">nginx Configuration</h4>
              <Card className="bg-muted/30">
                <CardContent className="pt-4">
                  <pre className="text-xs font-mono overflow-x-auto">
{`# /etc/nginx/sites-available/averox-legal
server {
    listen 80;
    server_name legal.yourbank.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name legal.yourbank.com;

    ssl_certificate /etc/letsencrypt/live/legal.yourbank.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/legal.yourbank.com/privkey.pem;

    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}`}
                  </pre>
                </CardContent>
              </Card>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-semibold flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Maintenance & Monitoring
              </h4>
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Backups</h5>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• Daily database backup</li>
                      <li>• Weekly full backup</li>
                      <li>• Off-site replication</li>
                      <li>• Test restore monthly</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Monitoring</h5>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• PM2 status monitoring</li>
                      <li>• PostgreSQL metrics</li>
                      <li>• Disk space alerts</li>
                      <li>• SSL certificate expiry</li>
                    </ul>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <h5 className="font-medium mb-2">Updates</h5>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• OS security patches</li>
                      <li>• Node.js LTS updates</li>
                      <li>• PostgreSQL updates</li>
                      <li>• Application updates</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Support & Contact */}
        <AccordionItem value="support" className="border rounded-lg px-4">
          <AccordionTrigger className="text-lg font-semibold" data-testid="accordion-tech-support">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded bg-primary/10">
                <HelpCircle className="h-5 w-5" />
              </div>
              <span>8. Support & Contact</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-6 pt-4">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-primary/5 border-primary/20">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Globe className="h-4 w-4" />
                    Averox Ltd
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p><strong>Website:</strong> www.averox.com</p>
                  <p><strong>Email:</strong> support@averox.com</p>
                  <p><strong>Enterprise Sales:</strong> sales@averox.com</p>
                  <p><strong>Documentation:</strong> docs.averox.com</p>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    License Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p><strong>Product:</strong> Averox Legal Court Case Management</p>
                  <p><strong>Version:</strong> 2.0.0</p>
                  <p><strong>License:</strong> Enterprise Commercial License</p>
                  <p><strong>Copyright:</strong> 2024 Averox Ltd. All rights reserved.</p>
                </CardContent>
              </Card>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
