import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums as TypeScript types for frontend usage
export const courtTiers = ["banking_court", "high_court", "supreme_court"] as const;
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

export type CourtTier = typeof courtTiers[number];
export type CaseStatus = typeof caseStatuses[number];
export type LitigationStatus = typeof litigationStatuses[number];
export type CaseType = typeof caseTypes[number];
export type PartyRole = typeof partyRoles[number];
export type DocumentCategory = typeof documentCategories[number];
export type Priority = typeof priorities[number];
export type PakistaniCity = typeof pakistaniCities[number];

// Tenants (Banks)
export const tenants = pgTable("tenants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  logo: text("logo"),
  accentColor: text("accent_color").default("#0d9488"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export type InsertTenant = z.infer<typeof insertTenantSchema>;
export type Tenant = typeof tenants.$inferSelect;

// Users
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email"),
  role: text("role").default("user"),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  fullName: true,
  email: true,
  role: true,
  tenantId: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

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

// Lawyers
export const lawyers = pgTable("lawyers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  name: text("name").notNull(),
  firm: text("firm"),
  phone: text("phone"),
  email: text("email"),
  specialization: text("specialization"),
  barCouncilId: text("bar_council_id"),
});

export const insertLawyerSchema = createInsertSchema(lawyers).omit({ id: true });
export type InsertLawyer = z.infer<typeof insertLawyerSchema>;
export type Lawyer = typeof lawyers.$inferSelect;

// Cases
export const cases = pgTable("cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  caseNumber: text("case_number").notNull(),
  title: text("title").notNull(),
  caseType: text("case_type").notNull(), // recovery, mortgage, etc.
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

// Hearings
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

// Extended types for frontend with joined data
export interface CaseWithDetails extends Case {
  court?: Court;
  lawyer?: Lawyer;
  parties?: CaseParty[];
  hearings?: Hearing[];
  documents?: Document[];
  notes?: CaseNote[];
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
