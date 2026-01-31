import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// RBAC Enums
export const userRoles = ["super_admin", "admin", "manager", "user", "viewer"] as const;
export const permissionActions = ["create", "read", "update", "delete", "export", "approve"] as const;
export const permissionResources = [
  "cases", "hearings", "documents", "lawyers", "alerts", "users", 
  "roles", "departments", "regions", "reports", "settings", "expenses", "recoveries"
] as const;
export const fieldVisibilityLevels = ["visible", "masked", "hidden"] as const;

export type UserRole = typeof userRoles[number];
export type PermissionAction = typeof permissionActions[number];
export type PermissionResource = typeof permissionResources[number];
export type FieldVisibilityLevel = typeof fieldVisibilityLevels[number];

// Enums as TypeScript types for frontend usage
export const courtTiers = ["banking_court", "high_court", "supreme_court", "civil_court"] as const;
export const caseStatuses = ["filed", "in_progress", "adjourned", "reserved", "decided", "appeal", "closed"] as const;
export const litigationStatuses = ["active", "settled", "dismissed", "withdrawn", "decreed"] as const;
export const caseTypes = ["recovery", "mortgage", "guarantee", "injunction", "writ", "appeal", "revision", "execution"] as const;
export const partyRoles = ["plaintiff", "defendant", "guarantor", "witness"] as const;
export const documentCategories = ["pleading", "evidence", "order", "judgment", "correspondence", "miscellaneous"] as const;
export const priorities = ["high", "medium", "low"] as const;
export const pakistaniCities = [
  "Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", 
  "Multan", "Peshawar", "Quetta", "Hyderabad", "Sialkot"
] as const;

// Enhanced enums for claim tracking
export const facilityTypes = [
  "running_finance", "term_loan", "lc", "lg", "overdraft", 
  "credit_card", "auto_loan", "housing_finance", "agriculture", "sme"
] as const;
export const collateralTypes = [
  "property", "vehicle", "machinery", "inventory", "shares", 
  "fdr", "lien", "hypothecation", "pledge", "personal_guarantee"
] as const;
export const caseStages = [
  "pre_litigation", "notice_issued", "filed", "service", "written_statement",
  "evidence", "arguments", "reserved", "judgment", "decree_execution", "recovery", "closed"
] as const;
export const hearingStatuses = [
  "scheduled", "completed", "adjourned", "adjourned_sine_die", 
  "dismissed_non_prosecution", "decided", "cancelled"
] as const;
export const expenseCategories = [
  "court_fee", "lawyer_fee", "process_fee", "stamp_duty", "valuation",
  "travel", "documentation", "witness", "miscellaneous"
] as const;
export const milestoneTypes = [
  "retainer", "filing", "service", "evidence", "arguments", 
  "judgment", "execution", "recovery", "final_settlement"
] as const;

// Lawyer Management Enums
export const lawyerStatuses = ["pending", "active", "inactive", "delisted"] as const;
export const lawyerRegions = ["central", "north", "south", "head_office"] as const;
export const lawyerExpertise = [
  "banking_recovery", "civil_litigation", "corporate_law", "criminal_law",
  "property_disputes", "contract_law", "employment_law", "tax_law", "constitutional_law"
] as const;
export const approvalStatuses = ["pending", "approved", "rejected"] as const;
export const approverAuthorities = [
  "regional_head", "legal_head", "compliance_head", "management_committee", "ceo"
] as const;
export const delistingReasons = [
  "performance_issues", "compliance_violation", "conflict_of_interest", 
  "fee_disputes", "unavailability", "misconduct", "client_request", "voluntary_exit", "other"
] as const;

export type CourtTier = typeof courtTiers[number];
export type CaseStatus = typeof caseStatuses[number];
export type LitigationStatus = typeof litigationStatuses[number];
export type CaseType = typeof caseTypes[number];
export type PartyRole = typeof partyRoles[number];
export type DocumentCategory = typeof documentCategories[number];
export type Priority = typeof priorities[number];
export type PakistaniCity = typeof pakistaniCities[number];
export type FacilityType = typeof facilityTypes[number];
export type CollateralType = typeof collateralTypes[number];
export type CaseStage = typeof caseStages[number];
export type HearingStatus = typeof hearingStatuses[number];
export type ExpenseCategory = typeof expenseCategories[number];
export type MilestoneType = typeof milestoneTypes[number];
export type LawyerStatus = typeof lawyerStatuses[number];
export type LawyerRegion = typeof lawyerRegions[number];
export type LawyerExpertise = typeof lawyerExpertise[number];
export type ApprovalStatus = typeof approvalStatuses[number];
export type ApproverAuthority = typeof approverAuthorities[number];
export type DelistingReason = typeof delistingReasons[number];

// Tenants (Banks)
export const tenants = pgTable("tenants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  logo: text("logo"),
  accentColor: text("accent_color").default("#0d9488"),
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port"),
  smtpUser: text("smtp_user"),
  smtpPassword: text("smtp_password"),
  smtpFromEmail: text("smtp_from_email"),
  smtpFromName: text("smtp_from_name"),
  smtpSecure: boolean("smtp_secure").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export type InsertTenant = z.infer<typeof insertTenantSchema>;
export type Tenant = typeof tenants.$inferSelect;

// Roles
export const roles = pgTable("roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  name: text("name").notNull(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  hierarchyLevel: integer("hierarchy_level").notNull().default(50),
  isSystemRole: boolean("is_system_role").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertRoleSchema = createInsertSchema(roles).omit({ id: true, createdAt: true });
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type Role = typeof roles.$inferSelect;

// Departments
export const departments = pgTable("departments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  name: text("name").notNull(),
  code: text("code").notNull(),
  description: text("description"),
  parentDepartmentId: varchar("parent_department_id"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({ id: true, createdAt: true });
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Department = typeof departments.$inferSelect;

// Regions (Pakistani provinces/regions)
export const regions = pgTable("regions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  name: text("name").notNull(),
  code: text("code").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertRegionSchema = createInsertSchema(regions).omit({ id: true, createdAt: true });
export type InsertRegion = z.infer<typeof insertRegionSchema>;
export type Region = typeof regions.$inferSelect;

// Cities
export const cities = pgTable("cities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  regionId: varchar("region_id").references(() => regions.id).notNull(),
  name: text("name").notNull(),
  code: text("code"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCitySchema = createInsertSchema(cities).omit({ id: true, createdAt: true });
export type InsertCity = z.infer<typeof insertCitySchema>;
export type City = typeof cities.$inferSelect;

// Users (enhanced with RBAC fields)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  roleId: varchar("role_id").references(() => roles.id),
  departmentId: varchar("department_id").references(() => departments.id),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  isActive: boolean("is_active").default(true),
  status: text("status").default("approved"), // pending, approved, rejected - for registration workflow
  passwordResetToken: text("password_reset_token"),
  passwordResetExpiry: timestamp("password_reset_expiry"),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, lastLogin: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// User Region Assignments (which regions user can access)
export const userRegions = pgTable("user_regions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  regionId: varchar("region_id").references(() => regions.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserRegionSchema = createInsertSchema(userRegions).omit({ id: true, createdAt: true });
export type InsertUserRegion = z.infer<typeof insertUserRegionSchema>;
export type UserRegion = typeof userRegions.$inferSelect;

// User City Assignments (which cities user can access)
export const userCities = pgTable("user_cities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  cityId: varchar("city_id").references(() => cities.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserCitySchema = createInsertSchema(userCities).omit({ id: true, createdAt: true });
export type InsertUserCity = z.infer<typeof insertUserCitySchema>;
export type UserCity = typeof userCities.$inferSelect;

// Permissions (what actions can be done on resources)
export const permissions = pgTable("permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resource: text("resource").notNull(),
  action: text("action").notNull(),
  description: text("description"),
});

export const insertPermissionSchema = createInsertSchema(permissions).omit({ id: true });
export type InsertPermission = z.infer<typeof insertPermissionSchema>;
export type Permission = typeof permissions.$inferSelect;

// Role Permissions (which roles have which permissions)
export const rolePermissions = pgTable("role_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roleId: varchar("role_id").references(() => roles.id).notNull(),
  permissionId: varchar("permission_id").references(() => permissions.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({ id: true, createdAt: true });
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;

// Field Permissions (field-level visibility per role)
export const fieldPermissions = pgTable("field_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  roleId: varchar("role_id").references(() => roles.id).notNull(),
  entity: text("entity").notNull(),
  fieldName: text("field_name").notNull(),
  visibility: text("visibility").notNull().default("visible"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFieldPermissionSchema = createInsertSchema(fieldPermissions).omit({ id: true, createdAt: true });
export type InsertFieldPermission = z.infer<typeof insertFieldPermissionSchema>;
export type FieldPermission = typeof fieldPermissions.$inferSelect;

// Courts
export const courts = pgTable("courts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  tier: text("tier").notNull(), // banking_court, high_court, supreme_court
  city: text("city").notNull(),
  address: text("address"),
});

export const insertCourtSchema = createInsertSchema(courts).omit({ id: true });
export type InsertCourt = z.infer<typeof insertCourtSchema>;
export type Court = typeof courts.$inferSelect;

// Lawyers - Enhanced with onboarding, approval workflow, and delisting
export const lawyers = pgTable("lawyers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  // Basic Information
  name: text("name").notNull(),
  firm: text("firm"),
  phone: text("phone"),
  email: text("email"),
  cnic: text("cnic"),
  barCouncilId: text("bar_council_id"),
  // Reference Information
  referenceName: text("reference_name"),
  referenceContact: text("reference_contact"),
  // Area of expertise (stored as comma-separated for multi-select)
  expertise: text("expertise"),
  specialization: text("specialization"),
  // Region/Location
  region: text("region").default("central"),
  city: text("city"),
  address: text("address"),
  // Status & Workflow
  status: text("status").default("pending"),
  onboardingDate: timestamp("onboarding_date"),
  approvalDate: timestamp("approval_date"),
  // Delisting Information
  delistingReason: text("delisting_reason"),
  delistingDate: timestamp("delisting_date"),
  delistingRemarks: text("delisting_remarks"),
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertLawyerSchema = createInsertSchema(lawyers).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLawyer = z.infer<typeof insertLawyerSchema>;
export type Lawyer = typeof lawyers.$inferSelect;

// Lawyer Documents (CNIC, License, Additional Documents)
export const lawyerDocuments = pgTable("lawyer_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lawyerId: varchar("lawyer_id").references(() => lawyers.id).notNull(),
  documentType: text("document_type").notNull(), // cnic, license, additional, delisting_support
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  uploadedBy: varchar("uploaded_by"),
});

export const insertLawyerDocumentSchema = createInsertSchema(lawyerDocuments).omit({ id: true, uploadedAt: true });
export type InsertLawyerDocument = z.infer<typeof insertLawyerDocumentSchema>;
export type LawyerDocument = typeof lawyerDocuments.$inferSelect;

// Lawyer Approval Workflow (Multi-Authority Approval)
export const lawyerApprovals = pgTable("lawyer_approvals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  lawyerId: varchar("lawyer_id").references(() => lawyers.id).notNull(),
  approverAuthority: text("approver_authority").notNull(), // regional_head, legal_head, compliance_head, management_committee, ceo
  approverUserId: varchar("approver_user_id"),
  approverName: text("approver_name"),
  status: text("status").default("pending"), // pending, approved, rejected
  remarks: text("remarks"),
  stepOrder: integer("step_order").notNull().default(1),
  approvalDate: timestamp("approval_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertLawyerApprovalSchema = createInsertSchema(lawyerApprovals).omit({ id: true, createdAt: true });
export type InsertLawyerApproval = z.infer<typeof insertLawyerApprovalSchema>;
export type LawyerApproval = typeof lawyerApprovals.$inferSelect;

// Extended Lawyer type with documents and approvals
export interface LawyerWithDetails extends Lawyer {
  documents?: LawyerDocument[];
  approvals?: LawyerApproval[];
  activeCases?: number;
  totalFees?: number;
  pendingFees?: number;
}

// Cases - Enhanced with claim tracking, workflow stages, and financial fields
export const cases = pgTable("cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  caseNumber: text("case_number").notNull(),
  title: text("title").notNull(),
  caseType: text("case_type").notNull(),
  status: text("status").notNull().default("filed"),
  litigationStatus: text("litigation_status").notNull().default("active"),
  priority: text("priority").default("medium"),
  courtId: varchar("court_id").references(() => courts.id),
  judgeName: text("judge_name"),
  lawyerId: varchar("lawyer_id").references(() => lawyers.id),
  lawyerFee: decimal("lawyer_fee", { precision: 15, scale: 2 }).default("0"),
  lawyerFeePaid: decimal("lawyer_fee_paid", { precision: 15, scale: 2 }).default("0"),
  claimAmount: decimal("claim_amount", { precision: 15, scale: 2 }),
  filingDate: timestamp("filing_date"),
  nextHearingDate: timestamp("next_hearing_date"),
  description: text("description"),
  // Enhanced claim tracking fields
  facilityType: text("facility_type"),
  sanctionedAmount: decimal("sanctioned_amount", { precision: 15, scale: 2 }),
  outstandingPrincipal: decimal("outstanding_principal", { precision: 15, scale: 2 }),
  accruedMarkup: decimal("accrued_markup", { precision: 15, scale: 2 }),
  totalOutstanding: decimal("total_outstanding", { precision: 15, scale: 2 }),
  accountNumber: text("account_number"),
  branchName: text("branch_name"),
  limitationDate: timestamp("limitation_date"),
  parentCaseId: varchar("parent_case_id"),
  // Workflow stage tracking
  currentStage: text("current_stage").default("filed"),
  stageUpdatedAt: timestamp("stage_updated_at"),
  stageNotes: text("stage_notes"),
  // Financial tracking
  litigationBudget: decimal("litigation_budget", { precision: 15, scale: 2 }).default("0"),
  totalExpenses: decimal("total_expenses", { precision: 15, scale: 2 }).default("0"),
  recoveredAmount: decimal("recovered_amount", { precision: 15, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCaseSchema = createInsertSchema(cases).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCase = z.infer<typeof insertCaseSchema>;
export type Case = typeof cases.$inferSelect;

// Case Parties
export const caseParties = pgTable("case_parties", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(), // plaintiff, defendant, guarantor
  cnic: text("cnic"),
  phone: text("phone"),
  address: text("address"),
});

export const insertCasePartySchema = createInsertSchema(caseParties).omit({ id: true });
export type InsertCaseParty = z.infer<typeof insertCasePartySchema>;
export type CaseParty = typeof caseParties.$inferSelect;

// Hearings - Enhanced with hearing status workflow
export const hearings = pgTable("hearings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  hearingDate: timestamp("hearing_date").notNull(),
  courtRoom: text("court_room"),
  judgeName: text("judge_name"),
  purpose: text("purpose"),
  outcome: text("outcome"),
  notes: text("notes"),
  isCompleted: boolean("is_completed").default(false),
  reminderSent: boolean("reminder_sent").default(false),
  hearingStatus: text("hearing_status").default("scheduled"),
  nextHearingDate: timestamp("next_hearing_date"),
  adjournmentReason: text("adjournment_reason"),
  attendees: text("attendees"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertHearingSchema = createInsertSchema(hearings).omit({ id: true, createdAt: true });
export type InsertHearing = z.infer<typeof insertHearingSchema>;
export type Hearing = typeof hearings.$inferSelect;

// Documents
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(), // pleading, evidence, order, etc.
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"),
  fileType: text("file_type"),
  filePath: text("file_path"),
  version: integer("version").default(1),
  tags: text("tags").array(),
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export const insertDocumentSchema = createInsertSchema(documents).omit({ id: true, uploadedAt: true });
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

// Case Notes
export const caseNotes = pgTable("case_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  content: text("content").notNull(),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCaseNoteSchema = createInsertSchema(caseNotes).omit({ id: true, createdAt: true });
export type InsertCaseNote = z.infer<typeof insertCaseNoteSchema>;
export type CaseNote = typeof caseNotes.$inferSelect;

// Alerts/Reminders
export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  caseId: varchar("case_id").references(() => cases.id),
  hearingId: varchar("hearing_id").references(() => hearings.id),
  title: text("title").notNull(),
  message: text("message"),
  alertType: text("alert_type").notNull(), // hearing_reminder, deadline, custom
  alertDate: timestamp("alert_date").notNull(),
  isRead: boolean("is_read").default(false),
  isDismissed: boolean("is_dismissed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertAlertSchema = createInsertSchema(alerts).omit({ id: true, createdAt: true });
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alerts.$inferSelect;

// Collateral/Securities
export const collaterals = pgTable("collaterals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  type: text("type").notNull(),
  description: text("description").notNull(),
  estimatedValue: decimal("estimated_value", { precision: 15, scale: 2 }),
  currentValue: decimal("current_value", { precision: 15, scale: 2 }),
  valuationDate: timestamp("valuation_date"),
  location: text("location"),
  documentReference: text("document_reference"),
  status: text("status").default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCollateralSchema = createInsertSchema(collaterals).omit({ id: true, createdAt: true });
export type InsertCollateral = z.infer<typeof insertCollateralSchema>;
export type Collateral = typeof collaterals.$inferSelect;

// Case Expenses (Litigation Costs)
export const caseExpenses = pgTable("case_expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  expenseDate: timestamp("expense_date").notNull(),
  paidTo: text("paid_to"),
  receiptNumber: text("receipt_number"),
  isReimbursable: boolean("is_reimbursable").default(false),
  isApproved: boolean("is_approved").default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCaseExpenseSchema = createInsertSchema(caseExpenses).omit({ id: true, createdAt: true });
export type InsertCaseExpense = z.infer<typeof insertCaseExpenseSchema>;
export type CaseExpense = typeof caseExpenses.$inferSelect;

// Fee Milestones
export const feeMilestones = pgTable("fee_milestones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  milestoneType: text("milestone_type").notNull(),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  dueDate: timestamp("due_date"),
  paidDate: timestamp("paid_date"),
  isPaid: boolean("is_paid").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFeeMilestoneSchema = createInsertSchema(feeMilestones).omit({ id: true, createdAt: true });
export type InsertFeeMilestone = z.infer<typeof insertFeeMilestoneSchema>;
export type FeeMilestone = typeof feeMilestones.$inferSelect;

// Recovery Tracking
export const recoveries = pgTable("recoveries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  recoveryDate: timestamp("recovery_date").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  recoveryType: text("recovery_type").notNull(),
  source: text("source"),
  referenceNumber: text("reference_number"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertRecoverySchema = createInsertSchema(recoveries).omit({ id: true, createdAt: true });
export type InsertRecovery = z.infer<typeof insertRecoverySchema>;
export type Recovery = typeof recoveries.$inferSelect;

// Case Stage History (Workflow Tracking)
export const caseStageHistory = pgTable("case_stage_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  fromStage: text("from_stage"),
  toStage: text("to_stage").notNull(),
  changedAt: timestamp("changed_at").defaultNow(),
  changedBy: varchar("changed_by").references(() => users.id),
  notes: text("notes"),
  slaTarget: timestamp("sla_target"),
  slaMet: boolean("sla_met"),
});

export const insertCaseStageHistorySchema = createInsertSchema(caseStageHistory).omit({ id: true, changedAt: true });
export type InsertCaseStageHistory = z.infer<typeof insertCaseStageHistorySchema>;
export type CaseStageHistory = typeof caseStageHistory.$inferSelect;

// Case Reassignment History (Lawyer Assignment Tracking)
export const caseReassignments = pgTable("case_reassignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: varchar("case_id").references(() => cases.id).notNull(),
  fromLawyerId: varchar("from_lawyer_id").references(() => lawyers.id),
  toLawyerId: varchar("to_lawyer_id").references(() => lawyers.id).notNull(),
  reason: text("reason").notNull(),
  effectiveDate: timestamp("effective_date").notNull(),
  reassignedBy: varchar("reassigned_by").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCaseReassignmentSchema = createInsertSchema(caseReassignments).omit({ id: true, createdAt: true });
export type InsertCaseReassignment = z.infer<typeof insertCaseReassignmentSchema>;
export type CaseReassignment = typeof caseReassignments.$inferSelect;

// Approval Flow Configuration (per tenant)
export const approvalFlowConfigs = pgTable("approval_flow_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  steps: text("steps").notNull(), // JSON array of ApprovalFlowStep
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// System Settings (per tenant)
export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  enableDocumentCompression: boolean("enable_document_compression").default(false),
  compressionQuality: integer("compression_quality").default(80),
  maxUploadSizeMB: integer("max_upload_size_mb").default(10),
  enableDocumentEncryption: boolean("enable_document_encryption").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Extended types for frontend with joined data
export interface CaseWithDetails extends Case {
  court?: Court;
  lawyer?: Lawyer;
  parties?: CaseParty[];
  hearings?: Hearing[];
  documents?: Document[];
  notes?: CaseNote[];
  collaterals?: Collateral[];
  expenses?: CaseExpense[];
  feeMilestones?: FeeMilestone[];
  recoveries?: Recovery[];
  stageHistory?: CaseStageHistory[];
  reassignmentHistory?: CaseReassignmentWithLawyers[];
  parentCase?: Case;
  connectedCases?: Case[];
}

export interface CaseReassignmentWithLawyers extends CaseReassignment {
  fromLawyer?: Lawyer;
  toLawyer?: Lawyer;
}

export interface HearingWithCase extends Hearing {
  case?: Case;
  court?: Court;
}

export interface AlertWithDetails extends Alert {
  case?: Case;
  hearing?: Hearing;
}

// Dashboard metrics type
export interface DashboardMetrics {
  totalCases: number;
  activeCases: number;
  pendingHearings: number;
  upcomingThisWeek: number;
  criticalAlerts: number;
  totalClaimAmount: number;
  recoveredAmount: number;
  casesByStatus: { status: string; count: number }[];
  casesByType: { type: string; count: number }[];
  recentCases: CaseWithDetails[];
  upcomingHearings: HearingWithCase[];
}

// RBAC Extended Types
export interface UserWithDetails extends User {
  role?: Role;
  department?: Department;
  assignedRegions?: Region[];
  assignedCities?: CityWithRegion[];
  permissions?: PermissionWithDetails[];
  fieldPermissions?: FieldPermission[];
}

export interface CityWithRegion extends City {
  region?: Region;
}

export interface RoleWithPermissions extends Role {
  permissions?: PermissionWithDetails[];
  fieldPermissions?: FieldPermission[];
}

export interface PermissionWithDetails extends Permission {
  roleId?: string;
}

export interface UserEffectivePermissions {
  userId: string;
  roleId: string;
  roleName: string;
  hierarchyLevel: number;
  departmentId?: string;
  departmentName?: string;
  permissions: { resource: string; action: string }[];
  regionIds: string[];
  cityIds: string[];
  fieldVisibility: { entity: string; fieldName: string; visibility: string }[];
}

// Sensitive fields that can be controlled via field permissions
export const sensitiveFields = {
  cases: [
    "claimAmount", "sanctionedAmount", "outstandingPrincipal", "accruedMarkup",
    "totalOutstanding", "lawyerFee", "lawyerFeePaid", "litigationBudget",
    "totalExpenses", "recoveredAmount", "accountNumber"
  ],
  lawyers: ["phone", "email"],
  expenses: ["amount"],
  recoveries: ["amount"],
  collaterals: ["estimatedValue", "currentValue"]
} as const;

// Approval Flow Configuration
export interface ApprovalFlowStep {
  stepOrder: number;
  stepLabel: string;
  approverUserId: string;
  approverName?: string;
}

export interface ApprovalFlowConfig {
  id: string;
  tenantId: string;
  steps: ApprovalFlowStep[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// System Settings for tenant-level configuration
export interface SystemSettings {
  id: string;
  tenantId: string;
  // Storage settings
  enableDocumentCompression: boolean;
  compressionQuality: number; // 1-100, lower = more compression
  maxUploadSizeMB: number;
  // Encryption settings
  enableDocumentEncryption: boolean;
  // Other settings can be added here
  createdAt: Date;
  updatedAt: Date;
}

export interface InsertSystemSettings {
  tenantId: string;
  enableDocumentCompression?: boolean;
  compressionQuality?: number;
  maxUploadSizeMB?: number;
  enableDocumentEncryption?: boolean;
}
