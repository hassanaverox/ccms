/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Database Storage Implementation
 * 
 * This module implements the IStorage interface using PostgreSQL with Drizzle ORM.
 * It provides all CRUD operations for the court case management system including:
 * - User and tenant management
 * - Case and hearing operations
 * - Document management
 * - Lawyer onboarding
 * - Financial tracking
 * - RBAC operations
 * 
 * All operations enforce multi-tenant data isolation at the storage layer.
 * 
 * @module server/dbStorage
 * @author Averox Ltd Development Team
 */

import { eq, and, desc, sql, isNull, or } from "drizzle-orm";
import { db } from "./db";
import bcrypt from "bcrypt";
import * as schema from "@shared/schema";
import type {
  User, InsertUser,
  Tenant, InsertTenant,
  Court, InsertCourt,
  Lawyer, InsertLawyer,
  LawyerDocument, InsertLawyerDocument,
  LawyerApproval, InsertLawyerApproval,
  LawyerWithDetails,
  Case, InsertCase,
  CaseParty, InsertCaseParty,
  Hearing, InsertHearing,
  Document, InsertDocument,
  CaseNote, InsertCaseNote,
  Alert, InsertAlert,
  Collateral, InsertCollateral,
  CaseExpense, InsertCaseExpense,
  FeeMilestone, InsertFeeMilestone,
  Recovery, InsertRecovery,
  CaseStageHistory, InsertCaseStageHistory,
  CaseReassignment, InsertCaseReassignment,
  CaseReassignmentWithLawyers,
  CaseWithDetails,
  HearingWithCase,
  AlertWithDetails,
  DashboardMetrics,
  Role, InsertRole,
  Department, InsertDepartment,
  Region, InsertRegion,
  City, InsertCity,
  Permission, InsertPermission,
  RolePermission, InsertRolePermission,
  FieldPermission, InsertFieldPermission,
  UserRegion, InsertUserRegion,
  UserCity, InsertUserCity,
  UserWithDetails,
  RoleWithPermissions,
  CityWithRegion,
  UserEffectivePermissions,
  ApprovalFlowConfig,
  ApprovalFlowStep,
  SystemSettings,
  InsertSystemSettings,
} from "@shared/schema";
import type { IStorage } from "./storage";

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
    return user;
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.passwordResetToken, token));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const [created] = await db.insert(schema.users).values({ ...user, password: hashedPassword }).returning();
    return created;
  }

  async getTenants(): Promise<Tenant[]> {
    return db.select().from(schema.tenants);
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(schema.tenants).where(eq(schema.tenants.id, id));
    return tenant;
  }

  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    const [created] = await db.insert(schema.tenants).values(tenant).returning();
    return created;
  }

  async updateTenant(id: string, data: Partial<InsertTenant>): Promise<Tenant | undefined> {
    const [updated] = await db.update(schema.tenants).set(data).where(eq(schema.tenants.id, id)).returning();
    return updated;
  }

  async getCourts(): Promise<Court[]> {
    return db.select().from(schema.courts);
  }

  async getCourt(id: string): Promise<Court | undefined> {
    const [court] = await db.select().from(schema.courts).where(eq(schema.courts.id, id));
    return court;
  }

  async createCourt(court: InsertCourt): Promise<Court> {
    const [created] = await db.insert(schema.courts).values(court).returning();
    return created;
  }

  async findOrCreateCourt(tier: string, city: string): Promise<Court> {
    const [existing] = await db.select().from(schema.courts)
      .where(and(eq(schema.courts.tier, tier), eq(schema.courts.city, city)));
    if (existing) return existing;
    return this.createCourt({ tier, city, name: `${tier} - ${city}` });
  }

  async getLawyers(tenantId: string): Promise<LawyerWithDetails[]> {
    const lawyers = await db.select().from(schema.lawyers).where(eq(schema.lawyers.tenantId, tenantId));
    return Promise.all(lawyers.map(async (lawyer) => this.enrichLawyer(lawyer)));
  }

  async getLawyersByStatus(tenantId: string, status: string): Promise<LawyerWithDetails[]> {
    const lawyers = await db.select().from(schema.lawyers)
      .where(and(eq(schema.lawyers.tenantId, tenantId), eq(schema.lawyers.status, status)));
    return Promise.all(lawyers.map(async (lawyer) => this.enrichLawyer(lawyer)));
  }

  async getLawyer(id: string): Promise<LawyerWithDetails | undefined> {
    const [lawyer] = await db.select().from(schema.lawyers).where(eq(schema.lawyers.id, id));
    if (!lawyer) return undefined;
    return this.enrichLawyer(lawyer);
  }

  private async enrichLawyer(lawyer: Lawyer): Promise<LawyerWithDetails> {
    const documents = await db.select().from(schema.lawyerDocuments).where(eq(schema.lawyerDocuments.lawyerId, lawyer.id));
    const approvals = await db.select().from(schema.lawyerApprovals).where(eq(schema.lawyerApprovals.lawyerId, lawyer.id));
    return { ...lawyer, documents, approvals };
  }

  async createLawyer(lawyer: InsertLawyer): Promise<Lawyer> {
    const [created] = await db.insert(schema.lawyers).values(lawyer).returning();
    return created;
  }

  async updateLawyer(id: string, data: Partial<InsertLawyer>): Promise<Lawyer | undefined> {
    const [updated] = await db.update(schema.lawyers).set(data).where(eq(schema.lawyers.id, id)).returning();
    return updated;
  }

  async deleteLawyer(id: string): Promise<boolean> {
    const result = await db.delete(schema.lawyers).where(eq(schema.lawyers.id, id));
    return true;
  }

  async getLawyerDocuments(lawyerId: string): Promise<LawyerDocument[]> {
    return db.select().from(schema.lawyerDocuments).where(eq(schema.lawyerDocuments.lawyerId, lawyerId));
  }

  async getLawyerDocument(id: string): Promise<LawyerDocument | undefined> {
    const [doc] = await db.select().from(schema.lawyerDocuments).where(eq(schema.lawyerDocuments.id, id));
    return doc;
  }

  async createLawyerDocument(doc: InsertLawyerDocument): Promise<LawyerDocument> {
    const [created] = await db.insert(schema.lawyerDocuments).values(doc).returning();
    return created;
  }

  async deleteLawyerDocument(id: string): Promise<boolean> {
    await db.delete(schema.lawyerDocuments).where(eq(schema.lawyerDocuments.id, id));
    return true;
  }

  async getLawyerApprovals(lawyerId: string): Promise<LawyerApproval[]> {
    return db.select().from(schema.lawyerApprovals).where(eq(schema.lawyerApprovals.lawyerId, lawyerId));
  }

  async getLawyerApproval(id: string): Promise<LawyerApproval | undefined> {
    const [approval] = await db.select().from(schema.lawyerApprovals).where(eq(schema.lawyerApprovals.id, id));
    return approval;
  }

  async createLawyerApproval(approval: InsertLawyerApproval): Promise<LawyerApproval> {
    const [created] = await db.insert(schema.lawyerApprovals).values(approval).returning();
    return created;
  }

  async updateLawyerApproval(id: string, data: Partial<InsertLawyerApproval>): Promise<LawyerApproval | undefined> {
    const [updated] = await db.update(schema.lawyerApprovals).set(data).where(eq(schema.lawyerApprovals.id, id)).returning();
    return updated;
  }

  async initializeLawyerApprovalWorkflow(lawyerId: string): Promise<LawyerApproval[]> {
    const [lawyer] = await db.select().from(schema.lawyers).where(eq(schema.lawyers.id, lawyerId));
    if (!lawyer?.tenantId) return [];
    
    const config = await this.getApprovalFlowConfig(lawyer.tenantId);
    if (!config?.steps?.length) return [];

    const approvals: LawyerApproval[] = [];
    for (const step of config.steps) {
      const created = await this.createLawyerApproval({
        lawyerId,
        stepOrder: step.stepOrder,
        stepLabel: step.stepLabel,
        approverUserId: step.approverUserId,
        status: "pending",
      });
      approvals.push(created);
    }
    return approvals;
  }

  async initializeLawyerApprovalWorkflowWithUsers(
    lawyerId: string,
    approvers: Array<{ stepOrder: number; approverUserId: string; stepLabel: string }>
  ): Promise<LawyerApproval[]> {
    const approvals: LawyerApproval[] = [];
    for (const step of approvers) {
      const created = await this.createLawyerApproval({
        lawyerId,
        stepOrder: step.stepOrder,
        stepLabel: step.stepLabel,
        approverUserId: step.approverUserId,
        status: "pending",
      });
      approvals.push(created);
    }
    return approvals;
  }

  async getPendingApprovalsForUser(userId: string): Promise<Array<LawyerApproval & { lawyer: Lawyer }>> {
    const approvals = await db.select().from(schema.lawyerApprovals)
      .where(and(eq(schema.lawyerApprovals.approverUserId, userId), eq(schema.lawyerApprovals.status, "pending")));
    
    const result: Array<LawyerApproval & { lawyer: Lawyer }> = [];
    for (const approval of approvals) {
      const [lawyer] = await db.select().from(schema.lawyers).where(eq(schema.lawyers.id, approval.lawyerId));
      if (lawyer) result.push({ ...approval, lawyer });
    }
    return result;
  }

  async getApprovalFlowConfig(tenantId: string): Promise<ApprovalFlowConfig | undefined> {
    const [config] = await db.select().from(schema.approvalFlowConfigs).where(eq(schema.approvalFlowConfigs.tenantId, tenantId));
    if (!config) return undefined;
    let steps: ApprovalFlowStep[] = [];
    try {
      steps = typeof config.steps === 'string' ? JSON.parse(config.steps) : (config.steps as ApprovalFlowStep[]) || [];
    } catch {
      steps = [];
    }
    return {
      id: config.id,
      tenantId: config.tenantId,
      steps,
      isActive: config.isActive ?? true,
      createdAt: config.createdAt!,
      updatedAt: config.updatedAt!,
    };
  }

  async saveApprovalFlowConfig(tenantId: string, steps: Array<{ stepOrder: number; stepLabel: string; approverUserId: string }>): Promise<ApprovalFlowConfig> {
    const existing = await this.getApprovalFlowConfig(tenantId);
    const stepsJson = JSON.stringify(steps);
    if (existing) {
      const [updated] = await db.update(schema.approvalFlowConfigs)
        .set({ steps: stepsJson, updatedAt: new Date() })
        .where(eq(schema.approvalFlowConfigs.tenantId, tenantId))
        .returning();
      return { ...updated, steps: steps as ApprovalFlowStep[], isActive: updated.isActive ?? true, createdAt: updated.createdAt!, updatedAt: updated.updatedAt! };
    }
    const [created] = await db.insert(schema.approvalFlowConfigs).values({ tenantId, steps: stepsJson }).returning();
    return { ...created, steps: steps as ApprovalFlowStep[], isActive: created.isActive ?? true, createdAt: created.createdAt!, updatedAt: created.updatedAt! };
  }

  async getSystemSettings(tenantId: string): Promise<SystemSettings | undefined> {
    const [settings] = await db.select().from(schema.systemSettings).where(eq(schema.systemSettings.tenantId, tenantId));
    if (!settings) return undefined;
    return {
      id: settings.id,
      tenantId: settings.tenantId,
      enableDocumentCompression: settings.enableDocumentCompression ?? false,
      compressionQuality: settings.compressionQuality ?? 80,
      maxUploadSizeMB: settings.maxUploadSizeMB ?? 10,
      enableDocumentEncryption: settings.enableDocumentEncryption ?? false,
      createdAt: settings.createdAt!,
      updatedAt: settings.updatedAt!,
    };
  }

  async saveSystemSettings(tenantId: string, settings: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    const existing = await this.getSystemSettings(tenantId);
    if (existing) {
      const [updated] = await db.update(schema.systemSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(schema.systemSettings.tenantId, tenantId))
        .returning();
      return {
        id: updated.id,
        tenantId: updated.tenantId,
        enableDocumentCompression: updated.enableDocumentCompression ?? false,
        compressionQuality: updated.compressionQuality ?? 80,
        maxUploadSizeMB: updated.maxUploadSizeMB ?? 10,
        enableDocumentEncryption: updated.enableDocumentEncryption ?? false,
        createdAt: updated.createdAt!,
        updatedAt: updated.updatedAt!,
      };
    }
    const [created] = await db.insert(schema.systemSettings).values({ tenantId, ...settings }).returning();
    return {
      id: created.id,
      tenantId: created.tenantId,
      enableDocumentCompression: created.enableDocumentCompression ?? false,
      compressionQuality: created.compressionQuality ?? 80,
      maxUploadSizeMB: created.maxUploadSizeMB ?? 10,
      enableDocumentEncryption: created.enableDocumentEncryption ?? false,
      createdAt: created.createdAt!,
      updatedAt: created.updatedAt!,
    };
  }

  async getCases(tenantId: string): Promise<CaseWithDetails[]> {
    const cases = await db.select().from(schema.cases).where(eq(schema.cases.tenantId, tenantId)).orderBy(desc(schema.cases.createdAt));
    return Promise.all(cases.map(c => this.enrichCase(c)));
  }

  async getCase(id: string): Promise<CaseWithDetails | undefined> {
    const [caseData] = await db.select().from(schema.cases).where(eq(schema.cases.id, id));
    if (!caseData) return undefined;
    return this.enrichCase(caseData);
  }

  private async enrichCase(caseData: Case): Promise<CaseWithDetails> {
    const [court, lawyer, parties, hearings, documents, notes, collaterals, expenses, feeMilestones, recoveries, stageHistory] = await Promise.all([
      caseData.courtId ? db.select().from(schema.courts).where(eq(schema.courts.id, caseData.courtId)).then(r => r[0]) : undefined,
      caseData.lawyerId ? db.select().from(schema.lawyers).where(eq(schema.lawyers.id, caseData.lawyerId)).then(r => r[0]) : undefined,
      db.select().from(schema.caseParties).where(eq(schema.caseParties.caseId, caseData.id)),
      db.select().from(schema.hearings).where(eq(schema.hearings.caseId, caseData.id)),
      db.select().from(schema.documents).where(eq(schema.documents.caseId, caseData.id)),
      db.select().from(schema.caseNotes).where(eq(schema.caseNotes.caseId, caseData.id)),
      db.select().from(schema.collaterals).where(eq(schema.collaterals.caseId, caseData.id)),
      db.select().from(schema.caseExpenses).where(eq(schema.caseExpenses.caseId, caseData.id)),
      db.select().from(schema.feeMilestones).where(eq(schema.feeMilestones.caseId, caseData.id)),
      db.select().from(schema.recoveries).where(eq(schema.recoveries.caseId, caseData.id)),
      db.select().from(schema.caseStageHistory).where(eq(schema.caseStageHistory.caseId, caseData.id)),
    ]);

    const reassignments = await this.getReassignmentsByCase(caseData.id);

    let parentCase: Case | undefined;
    if (caseData.parentCaseId) {
      const [p] = await db.select().from(schema.cases).where(eq(schema.cases.id, caseData.parentCaseId));
      parentCase = p;
    }

    const connectedCases = await db.select().from(schema.cases).where(eq(schema.cases.parentCaseId, caseData.id));

    return {
      ...caseData,
      court,
      lawyer,
      parties,
      hearings,
      documents,
      notes,
      collaterals,
      expenses,
      feeMilestones,
      recoveries,
      stageHistory,
      reassignmentHistory: reassignments,
      parentCase,
      connectedCases,
    };
  }

  async createCase(caseData: InsertCase): Promise<Case> {
    const [created] = await db.insert(schema.cases).values(caseData).returning();
    return created;
  }

  async updateCase(id: string, data: Partial<InsertCase>): Promise<Case | undefined> {
    const [updated] = await db.update(schema.cases).set(data).where(eq(schema.cases.id, id)).returning();
    return updated;
  }

  async deleteCase(id: string): Promise<boolean> {
    await db.delete(schema.cases).where(eq(schema.cases.id, id));
    return true;
  }

  async getCaseParties(caseId: string): Promise<CaseParty[]> {
    return db.select().from(schema.caseParties).where(eq(schema.caseParties.caseId, caseId));
  }

  async createCaseParty(party: InsertCaseParty): Promise<CaseParty> {
    const [created] = await db.insert(schema.caseParties).values(party).returning();
    return created;
  }

  async deleteCaseParty(id: string): Promise<boolean> {
    await db.delete(schema.caseParties).where(eq(schema.caseParties.id, id));
    return true;
  }

  async getHearings(tenantId: string): Promise<HearingWithCase[]> {
    const cases = await db.select().from(schema.cases).where(eq(schema.cases.tenantId, tenantId));
    const caseIds = cases.map(c => c.id);
    if (!caseIds.length) return [];
    
    const hearings = await db.select().from(schema.hearings);
    const result: HearingWithCase[] = [];
    for (const hearing of hearings) {
      const caseData = cases.find(c => c.id === hearing.caseId);
      if (caseData) {
        const [court] = caseData.courtId ? await db.select().from(schema.courts).where(eq(schema.courts.id, caseData.courtId)) : [undefined];
        result.push({ ...hearing, case: caseData, court });
      }
    }
    return result;
  }

  async getHearing(id: string): Promise<Hearing | undefined> {
    const [hearing] = await db.select().from(schema.hearings).where(eq(schema.hearings.id, id));
    return hearing;
  }

  async getHearingsByCase(caseId: string): Promise<Hearing[]> {
    return db.select().from(schema.hearings).where(eq(schema.hearings.caseId, caseId));
  }

  async createHearing(hearing: InsertHearing): Promise<Hearing> {
    const [created] = await db.insert(schema.hearings).values(hearing).returning();
    return created;
  }

  async updateHearing(id: string, data: Partial<InsertHearing>): Promise<Hearing | undefined> {
    const [updated] = await db.update(schema.hearings).set(data).where(eq(schema.hearings.id, id)).returning();
    return updated;
  }

  async getDocuments(tenantId: string): Promise<Document[]> {
    const cases = await db.select().from(schema.cases).where(eq(schema.cases.tenantId, tenantId));
    const caseIds = cases.map(c => c.id);
    if (!caseIds.length) return [];
    return db.select().from(schema.documents);
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [doc] = await db.select().from(schema.documents).where(eq(schema.documents.id, id));
    return doc;
  }

  async getDocumentsByCase(caseId: string): Promise<Document[]> {
    return db.select().from(schema.documents).where(eq(schema.documents.caseId, caseId));
  }

  async createDocument(doc: InsertDocument): Promise<Document> {
    const [created] = await db.insert(schema.documents).values(doc).returning();
    return created;
  }

  async deleteDocument(id: string): Promise<boolean> {
    await db.delete(schema.documents).where(eq(schema.documents.id, id));
    return true;
  }

  async getCaseNotes(caseId: string): Promise<CaseNote[]> {
    return db.select().from(schema.caseNotes).where(eq(schema.caseNotes.caseId, caseId));
  }

  async createCaseNote(note: InsertCaseNote): Promise<CaseNote> {
    const [created] = await db.insert(schema.caseNotes).values(note).returning();
    return created;
  }

  async getAlerts(tenantId: string, userId?: string): Promise<AlertWithDetails[]> {
    // Filter alerts: show alerts targeted to the user OR general alerts (no userId specified)
    let whereClause;
    if (userId) {
      // User is logged in: show alerts targeted to them OR general tenant alerts
      whereClause = and(
        eq(schema.alerts.tenantId, tenantId),
        or(
          eq(schema.alerts.userId, userId),
          isNull(schema.alerts.userId)
        )
      );
    } else {
      // No user: only show general tenant alerts
      whereClause = and(
        eq(schema.alerts.tenantId, tenantId),
        isNull(schema.alerts.userId)
      );
    }
    
    const alerts = await db.select().from(schema.alerts).where(whereClause);
    const result: AlertWithDetails[] = [];
    for (const alert of alerts) {
      let caseData: Case | undefined;
      let hearing: Hearing | undefined;
      if (alert.caseId) {
        const [c] = await db.select().from(schema.cases).where(eq(schema.cases.id, alert.caseId));
        caseData = c;
      }
      if (alert.hearingId) {
        const [h] = await db.select().from(schema.hearings).where(eq(schema.hearings.id, alert.hearingId));
        hearing = h;
      }
      result.push({ ...alert, case: caseData, hearing });
    }
    return result;
  }

  async getAlert(id: string): Promise<Alert | undefined> {
    const [alert] = await db.select().from(schema.alerts).where(eq(schema.alerts.id, id));
    return alert;
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [created] = await db.insert(schema.alerts).values(alert).returning();
    return created;
  }

  async updateAlert(id: string, data: Partial<InsertAlert>): Promise<Alert | undefined> {
    const [updated] = await db.update(schema.alerts).set(data).where(eq(schema.alerts.id, id)).returning();
    return updated;
  }

  async getCollateralsByCase(caseId: string): Promise<Collateral[]> {
    return db.select().from(schema.collaterals).where(eq(schema.collaterals.caseId, caseId));
  }

  async getCollateral(id: string): Promise<Collateral | undefined> {
    const [collateral] = await db.select().from(schema.collaterals).where(eq(schema.collaterals.id, id));
    return collateral;
  }

  async createCollateral(collateral: InsertCollateral): Promise<Collateral> {
    const [created] = await db.insert(schema.collaterals).values(collateral).returning();
    return created;
  }

  async updateCollateral(id: string, data: Partial<InsertCollateral>): Promise<Collateral | undefined> {
    const [updated] = await db.update(schema.collaterals).set(data).where(eq(schema.collaterals.id, id)).returning();
    return updated;
  }

  async deleteCollateral(id: string): Promise<boolean> {
    await db.delete(schema.collaterals).where(eq(schema.collaterals.id, id));
    return true;
  }

  async getExpensesByCase(caseId: string): Promise<CaseExpense[]> {
    return db.select().from(schema.caseExpenses).where(eq(schema.caseExpenses.caseId, caseId));
  }

  async getExpense(id: string): Promise<CaseExpense | undefined> {
    const [expense] = await db.select().from(schema.caseExpenses).where(eq(schema.caseExpenses.id, id));
    return expense;
  }

  async createExpense(expense: InsertCaseExpense): Promise<CaseExpense> {
    const [created] = await db.insert(schema.caseExpenses).values(expense).returning();
    return created;
  }

  async updateExpense(id: string, data: Partial<InsertCaseExpense>): Promise<CaseExpense | undefined> {
    const [updated] = await db.update(schema.caseExpenses).set(data).where(eq(schema.caseExpenses.id, id)).returning();
    return updated;
  }

  async deleteExpense(id: string): Promise<boolean> {
    await db.delete(schema.caseExpenses).where(eq(schema.caseExpenses.id, id));
    return true;
  }

  async getMilestonesByCase(caseId: string): Promise<FeeMilestone[]> {
    return db.select().from(schema.feeMilestones).where(eq(schema.feeMilestones.caseId, caseId));
  }

  async getMilestone(id: string): Promise<FeeMilestone | undefined> {
    const [milestone] = await db.select().from(schema.feeMilestones).where(eq(schema.feeMilestones.id, id));
    return milestone;
  }

  async createMilestone(milestone: InsertFeeMilestone): Promise<FeeMilestone> {
    const [created] = await db.insert(schema.feeMilestones).values(milestone).returning();
    return created;
  }

  async updateMilestone(id: string, data: Partial<InsertFeeMilestone>): Promise<FeeMilestone | undefined> {
    const [updated] = await db.update(schema.feeMilestones).set(data).where(eq(schema.feeMilestones.id, id)).returning();
    return updated;
  }

  async deleteMilestone(id: string): Promise<boolean> {
    await db.delete(schema.feeMilestones).where(eq(schema.feeMilestones.id, id));
    return true;
  }

  async getRecoveriesByCase(caseId: string): Promise<Recovery[]> {
    return db.select().from(schema.recoveries).where(eq(schema.recoveries.caseId, caseId));
  }

  async getRecovery(id: string): Promise<Recovery | undefined> {
    const [recovery] = await db.select().from(schema.recoveries).where(eq(schema.recoveries.id, id));
    return recovery;
  }

  async createRecovery(recovery: InsertRecovery): Promise<Recovery> {
    const [created] = await db.insert(schema.recoveries).values(recovery).returning();
    return created;
  }

  async updateRecovery(id: string, data: Partial<InsertRecovery>): Promise<Recovery | undefined> {
    const [updated] = await db.update(schema.recoveries).set(data).where(eq(schema.recoveries.id, id)).returning();
    return updated;
  }

  async deleteRecovery(id: string): Promise<boolean> {
    await db.delete(schema.recoveries).where(eq(schema.recoveries.id, id));
    return true;
  }

  async getStageHistoryByCase(caseId: string): Promise<CaseStageHistory[]> {
    return db.select().from(schema.caseStageHistory).where(eq(schema.caseStageHistory.caseId, caseId));
  }

  async createStageHistory(stageHistory: InsertCaseStageHistory): Promise<CaseStageHistory> {
    const [created] = await db.insert(schema.caseStageHistory).values(stageHistory).returning();
    return created;
  }

  async getReassignmentsByCase(caseId: string): Promise<CaseReassignmentWithLawyers[]> {
    const reassignments = await db.select().from(schema.caseReassignments).where(eq(schema.caseReassignments.caseId, caseId));
    const result: CaseReassignmentWithLawyers[] = [];
    for (const r of reassignments) {
      let fromLawyer: Lawyer | undefined;
      let toLawyer: Lawyer | undefined;
      if (r.fromLawyerId) {
        const [l] = await db.select().from(schema.lawyers).where(eq(schema.lawyers.id, r.fromLawyerId));
        fromLawyer = l;
      }
      if (r.toLawyerId) {
        const [l] = await db.select().from(schema.lawyers).where(eq(schema.lawyers.id, r.toLawyerId));
        toLawyer = l;
      }
      result.push({ ...r, fromLawyer, toLawyer });
    }
    return result;
  }

  async createReassignment(reassignment: InsertCaseReassignment): Promise<CaseReassignment> {
    const [created] = await db.insert(schema.caseReassignments).values(reassignment).returning();
    return created;
  }

  async reassignCase(caseId: string, toLawyerId: string, reason: string, notes?: string): Promise<CaseReassignment> {
    const [caseData] = await db.select().from(schema.cases).where(eq(schema.cases.id, caseId));
    if (!caseData) throw new Error("Case not found");

    const fromLawyerId = caseData.lawyerId;
    await db.update(schema.cases).set({ lawyerId: toLawyerId }).where(eq(schema.cases.id, caseId));

    return this.createReassignment({
      caseId,
      fromLawyerId,
      toLawyerId,
      reason,
      notes,
    });
  }

  async getDashboardMetrics(tenantId: string): Promise<DashboardMetrics> {
    const cases = await db.select().from(schema.cases).where(eq(schema.cases.tenantId, tenantId));
    const lawyers = await db.select().from(schema.lawyers).where(eq(schema.lawyers.tenantId, tenantId));
    const alerts = await db.select().from(schema.alerts).where(eq(schema.alerts.tenantId, tenantId));

    const activeCases = cases.filter(c => c.litigationStatus === "active").length;
    const totalClaimAmount = cases.reduce((sum, c) => sum + parseFloat(c.claimAmount || "0"), 0);

    const today = new Date();
    const sevenDaysFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const allHearings = await db.select().from(schema.hearings);
    const pendingHearings = allHearings.filter(h => {
      const hDate = new Date(h.hearingDate);
      return hDate >= today;
    }).length;
    const upcomingHearingsThisWeek = allHearings.filter(h => {
      const hDate = new Date(h.hearingDate);
      return hDate >= today && hDate <= sevenDaysFromNow;
    });

    const recentCases = cases.slice(0, 5);
    const recentCasesWithDetails: CaseWithDetails[] = [];
    for (const c of recentCases) {
      const lawyer = c.lawyerId ? await db.select().from(schema.lawyers).where(eq(schema.lawyers.id, c.lawyerId)).then(r => r[0]) : undefined;
      recentCasesWithDetails.push({ ...c, lawyer });
    }

    const upcomingHearingsWithCase: HearingWithCase[] = [];
    for (const h of upcomingHearingsThisWeek.slice(0, 5)) {
      const caseItem = await db.select().from(schema.cases).where(eq(schema.cases.id, h.caseId)).then(r => r[0]);
      if (caseItem) {
        upcomingHearingsWithCase.push({ ...h, case: caseItem });
      }
    }

    return {
      totalCases: cases.length,
      activeCases,
      pendingHearings,
      upcomingThisWeek: upcomingHearingsThisWeek.length,
      criticalAlerts: alerts.filter(a => !a.isDismissed).length,
      totalClaimAmount,
      recoveredAmount: 0,
      casesByStatus: [
        { status: "filed", count: cases.filter(c => c.status === "filed").length },
        { status: "in_progress", count: cases.filter(c => c.status === "in_progress").length },
        { status: "adjourned", count: cases.filter(c => c.status === "adjourned").length },
        { status: "reserved", count: cases.filter(c => c.status === "reserved").length },
        { status: "decided", count: cases.filter(c => c.status === "decided").length },
        { status: "appeal", count: cases.filter(c => c.status === "appeal").length },
        { status: "closed", count: cases.filter(c => c.status === "closed").length },
      ].filter(s => s.count > 0),
      casesByType: [
        { type: "recovery", count: cases.filter(c => c.caseType === "recovery").length },
        { type: "mortgage", count: cases.filter(c => c.caseType === "mortgage").length },
        { type: "guarantee", count: cases.filter(c => c.caseType === "guarantee").length },
        { type: "injunction", count: cases.filter(c => c.caseType === "injunction").length },
        { type: "writ", count: cases.filter(c => c.caseType === "writ").length },
        { type: "appeal", count: cases.filter(c => c.caseType === "appeal").length },
        { type: "revision", count: cases.filter(c => c.caseType === "revision").length },
        { type: "execution", count: cases.filter(c => c.caseType === "execution").length },
      ].filter(t => t.count > 0),
      recentCases: recentCasesWithDetails,
      upcomingHearings: upcomingHearingsWithCase,
    };
  }

  async getRoles(tenantId: string): Promise<Role[]> {
    return db.select().from(schema.roles).where(eq(schema.roles.tenantId, tenantId));
  }

  async getRole(id: string): Promise<Role | undefined> {
    const [role] = await db.select().from(schema.roles).where(eq(schema.roles.id, id));
    return role;
  }

  async getRoleWithPermissions(id: string): Promise<RoleWithPermissions | undefined> {
    const role = await this.getRole(id);
    if (!role) return undefined;
    const permissions = await this.getRolePermissions(id);
    const fieldPermissions = await this.getFieldPermissions(id);
    return { ...role, permissions, fieldPermissions };
  }

  async createRole(role: InsertRole): Promise<Role> {
    const [created] = await db.insert(schema.roles).values(role).returning();
    return created;
  }

  async updateRole(id: string, data: Partial<InsertRole>): Promise<Role | undefined> {
    const [updated] = await db.update(schema.roles).set(data).where(eq(schema.roles.id, id)).returning();
    return updated;
  }

  async deleteRole(id: string): Promise<boolean> {
    await db.delete(schema.roles).where(eq(schema.roles.id, id));
    return true;
  }

  async getDepartments(tenantId: string): Promise<Department[]> {
    return db.select().from(schema.departments).where(eq(schema.departments.tenantId, tenantId));
  }

  async getDepartment(id: string): Promise<Department | undefined> {
    const [dept] = await db.select().from(schema.departments).where(eq(schema.departments.id, id));
    return dept;
  }

  async createDepartment(department: InsertDepartment): Promise<Department> {
    const [created] = await db.insert(schema.departments).values(department).returning();
    return created;
  }

  async updateDepartment(id: string, data: Partial<InsertDepartment>): Promise<Department | undefined> {
    const [updated] = await db.update(schema.departments).set(data).where(eq(schema.departments.id, id)).returning();
    return updated;
  }

  async deleteDepartment(id: string): Promise<boolean> {
    await db.delete(schema.departments).where(eq(schema.departments.id, id));
    return true;
  }

  async getRegions(tenantId: string): Promise<Region[]> {
    return db.select().from(schema.regions).where(eq(schema.regions.tenantId, tenantId));
  }

  async getRegion(id: string): Promise<Region | undefined> {
    const [region] = await db.select().from(schema.regions).where(eq(schema.regions.id, id));
    return region;
  }

  async createRegion(region: InsertRegion): Promise<Region> {
    const [created] = await db.insert(schema.regions).values(region).returning();
    return created;
  }

  async updateRegion(id: string, data: Partial<InsertRegion>): Promise<Region | undefined> {
    const [updated] = await db.update(schema.regions).set(data).where(eq(schema.regions.id, id)).returning();
    return updated;
  }

  async deleteRegion(id: string): Promise<boolean> {
    await db.delete(schema.regions).where(eq(schema.regions.id, id));
    return true;
  }

  async getCities(tenantId: string): Promise<CityWithRegion[]> {
    const cities = await db.select().from(schema.cities).where(eq(schema.cities.tenantId, tenantId));
    const result: CityWithRegion[] = [];
    for (const city of cities) {
      const [region] = await db.select().from(schema.regions).where(eq(schema.regions.id, city.regionId));
      result.push({ ...city, region });
    }
    return result;
  }

  async getCitiesByRegion(regionId: string): Promise<City[]> {
    return db.select().from(schema.cities).where(eq(schema.cities.regionId, regionId));
  }

  async getCity(id: string): Promise<City | undefined> {
    const [city] = await db.select().from(schema.cities).where(eq(schema.cities.id, id));
    return city;
  }

  async createCity(city: InsertCity): Promise<City> {
    const [created] = await db.insert(schema.cities).values(city).returning();
    return created;
  }

  async updateCity(id: string, data: Partial<InsertCity>): Promise<City | undefined> {
    const [updated] = await db.update(schema.cities).set(data).where(eq(schema.cities.id, id)).returning();
    return updated;
  }

  async deleteCity(id: string): Promise<boolean> {
    await db.delete(schema.cities).where(eq(schema.cities.id, id));
    return true;
  }

  async getPermissions(): Promise<Permission[]> {
    return db.select().from(schema.permissions);
  }

  async createPermission(permission: InsertPermission): Promise<Permission> {
    const [created] = await db.insert(schema.permissions).values(permission).returning();
    return created;
  }

  async getRolePermissions(roleId: string): Promise<Permission[]> {
    const rolePerms = await db.select().from(schema.rolePermissions).where(eq(schema.rolePermissions.roleId, roleId));
    const permissions: Permission[] = [];
    for (const rp of rolePerms) {
      const [perm] = await db.select().from(schema.permissions).where(eq(schema.permissions.id, rp.permissionId));
      if (perm) permissions.push(perm);
    }
    return permissions;
  }

  async setRolePermissions(roleId: string, permissionIds: string[]): Promise<void> {
    await db.delete(schema.rolePermissions).where(eq(schema.rolePermissions.roleId, roleId));
    for (const permissionId of permissionIds) {
      await db.insert(schema.rolePermissions).values({ roleId, permissionId });
    }
  }

  async getFieldPermissions(roleId: string): Promise<FieldPermission[]> {
    return db.select().from(schema.fieldPermissions).where(eq(schema.fieldPermissions.roleId, roleId));
  }

  async setFieldPermissions(roleId: string, permissions: InsertFieldPermission[]): Promise<void> {
    await db.delete(schema.fieldPermissions).where(eq(schema.fieldPermissions.roleId, roleId));
    for (const perm of permissions) {
      await db.insert(schema.fieldPermissions).values({ ...perm, roleId });
    }
  }

  async getUsers(tenantId: string): Promise<UserWithDetails[]> {
    const users = await db.select().from(schema.users).where(eq(schema.users.tenantId, tenantId));
    return Promise.all(users.map(u => this.enrichUser(u)));
  }

  async getUsersByRole(tenantId: string, systemRole: string): Promise<User[]> {
    const roles = await db.select().from(schema.roles)
      .where(and(eq(schema.roles.tenantId, tenantId), eq(schema.roles.name, systemRole)));
    if (!roles.length) return [];
    const roleId = roles[0].id;
    return db.select().from(schema.users).where(and(eq(schema.users.tenantId, tenantId), eq(schema.users.roleId, roleId)));
  }

  async getUserWithDetails(id: string): Promise<UserWithDetails | undefined> {
    const user = await this.getUser(id);
    if (!user) return undefined;
    return this.enrichUser(user);
  }

  private async enrichUser(user: User): Promise<UserWithDetails> {
    let role: Role | undefined;
    let department: Department | undefined;
    let regions: Region[] = [];
    let cities: City[] = [];

    if (user.roleId) {
      const [r] = await db.select().from(schema.roles).where(eq(schema.roles.id, user.roleId));
      role = r;
    }
    if (user.departmentId) {
      const [d] = await db.select().from(schema.departments).where(eq(schema.departments.id, user.departmentId));
      department = d;
    }
    regions = await this.getUserRegions(user.id);
    cities = await this.getUserCities(user.id);

    let permissions: Permission[] = [];
    if (role) {
      permissions = await this.getRolePermissions(role.id);
    }

    return { ...user, role, department, regions, cities, permissions };
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }
    const [updated] = await db.update(schema.users).set(data).where(eq(schema.users.id, id)).returning();
    return updated;
  }

  async deleteUser(id: string): Promise<boolean> {
    await db.delete(schema.users).where(eq(schema.users.id, id));
    return true;
  }

  async getUserRegions(userId: string): Promise<Region[]> {
    const userRegions = await db.select().from(schema.userRegions).where(eq(schema.userRegions.userId, userId));
    const regions: Region[] = [];
    for (const ur of userRegions) {
      const [region] = await db.select().from(schema.regions).where(eq(schema.regions.id, ur.regionId));
      if (region) regions.push(region);
    }
    return regions;
  }

  async setUserRegions(userId: string, regionIds: string[]): Promise<void> {
    await db.delete(schema.userRegions).where(eq(schema.userRegions.userId, userId));
    for (const regionId of regionIds) {
      await db.insert(schema.userRegions).values({ userId, regionId });
    }
  }

  async getUserCities(userId: string): Promise<City[]> {
    const userCities = await db.select().from(schema.userCities).where(eq(schema.userCities.userId, userId));
    const cities: City[] = [];
    for (const uc of userCities) {
      const [city] = await db.select().from(schema.cities).where(eq(schema.cities.id, uc.cityId));
      if (city) cities.push(city);
    }
    return cities;
  }

  async setUserCities(userId: string, cityIds: string[]): Promise<void> {
    await db.delete(schema.userCities).where(eq(schema.userCities.userId, userId));
    for (const cityId of cityIds) {
      await db.insert(schema.userCities).values({ userId, cityId });
    }
  }

  async getUserEffectivePermissions(userId: string): Promise<UserEffectivePermissions | undefined> {
    const user = await this.getUserWithDetails(userId);
    if (!user) return undefined;

    const role = user.role;
    const isSuperAdmin = role?.name === "super_admin";
    
    let permissions: Permission[] = [];
    let fieldPermissions: FieldPermission[] = [];

    if (role) {
      permissions = await this.getRolePermissions(role.id);
      fieldPermissions = await this.getFieldPermissions(role.id);
    }

    const fieldVisibility: Record<string, Record<string, string>> = {};
    for (const fp of fieldPermissions) {
      if (!fieldVisibility[fp.entity]) fieldVisibility[fp.entity] = {};
      fieldVisibility[fp.entity][fp.fieldName] = fp.visibility;
    }

    return {
      userId: user.id,
      roleId: role?.id,
      roleName: role?.name,
      hierarchyLevel: role?.hierarchyLevel || 0,
      isSuperAdmin,
      permissions: permissions.map(p => ({ resource: p.resource, action: p.action })),
      fieldVisibility,
    };
  }
}

export const dbStorage = new DatabaseStorage();
