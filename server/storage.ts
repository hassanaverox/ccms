import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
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

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Tenants
  getTenants(): Promise<Tenant[]>;
  getTenant(id: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  updateTenant(id: string, data: Partial<InsertTenant>): Promise<Tenant | undefined>;

  // Courts
  getCourts(): Promise<Court[]>;
  getCourt(id: string): Promise<Court | undefined>;
  createCourt(court: InsertCourt): Promise<Court>;
  findOrCreateCourt(tier: string, city: string): Promise<Court>;

  // Lawyers
  getLawyers(tenantId: string): Promise<LawyerWithDetails[]>;
  getLawyersByStatus(tenantId: string, status: string): Promise<LawyerWithDetails[]>;
  getLawyer(id: string): Promise<LawyerWithDetails | undefined>;
  createLawyer(lawyer: InsertLawyer): Promise<Lawyer>;
  updateLawyer(id: string, data: Partial<InsertLawyer>): Promise<Lawyer | undefined>;
  deleteLawyer(id: string): Promise<boolean>;

  // Lawyer Documents
  getLawyerDocuments(lawyerId: string): Promise<LawyerDocument[]>;
  getLawyerDocument(id: string): Promise<LawyerDocument | undefined>;
  createLawyerDocument(doc: InsertLawyerDocument): Promise<LawyerDocument>;
  deleteLawyerDocument(id: string): Promise<boolean>;

  // Lawyer Approvals (Multi-Authority Workflow)
  getLawyerApprovals(lawyerId: string): Promise<LawyerApproval[]>;
  getLawyerApproval(id: string): Promise<LawyerApproval | undefined>;
  createLawyerApproval(approval: InsertLawyerApproval): Promise<LawyerApproval>;
  updateLawyerApproval(id: string, data: Partial<InsertLawyerApproval>): Promise<LawyerApproval | undefined>;
  initializeLawyerApprovalWorkflow(lawyerId: string): Promise<LawyerApproval[]>;
  initializeLawyerApprovalWorkflowWithUsers(lawyerId: string, approvers: Array<{ stepOrder: number; approverUserId: string; stepLabel: string }>): Promise<LawyerApproval[]>;
  getPendingApprovalsForUser(userId: string): Promise<Array<LawyerApproval & { lawyer: Lawyer }>>;

  // Approval Flow Configuration
  getApprovalFlowConfig(tenantId: string): Promise<ApprovalFlowConfig | undefined>;
  saveApprovalFlowConfig(tenantId: string, steps: Array<{ stepOrder: number; stepLabel: string; approverUserId: string }>): Promise<ApprovalFlowConfig>;

  // System Settings
  getSystemSettings(tenantId: string): Promise<SystemSettings | undefined>;
  saveSystemSettings(tenantId: string, settings: Partial<InsertSystemSettings>): Promise<SystemSettings>;

  // Cases
  getCases(tenantId: string): Promise<CaseWithDetails[]>;
  getCase(id: string): Promise<CaseWithDetails | undefined>;
  createCase(caseData: InsertCase): Promise<Case>;
  updateCase(id: string, data: Partial<InsertCase>): Promise<Case | undefined>;
  deleteCase(id: string): Promise<boolean>;

  // Case Parties
  getCaseParties(caseId: string): Promise<CaseParty[]>;
  createCaseParty(party: InsertCaseParty): Promise<CaseParty>;
  deleteCaseParty(id: string): Promise<boolean>;

  // Hearings
  getHearings(tenantId: string): Promise<HearingWithCase[]>;
  getHearing(id: string): Promise<Hearing | undefined>;
  getHearingsByCase(caseId: string): Promise<Hearing[]>;
  createHearing(hearing: InsertHearing): Promise<Hearing>;
  updateHearing(id: string, data: Partial<InsertHearing>): Promise<Hearing | undefined>;

  // Documents
  getDocuments(tenantId: string): Promise<Document[]>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocumentsByCase(caseId: string): Promise<Document[]>;
  createDocument(doc: InsertDocument): Promise<Document>;
  deleteDocument(id: string): Promise<boolean>;

  // Case Notes
  getCaseNotes(caseId: string): Promise<CaseNote[]>;
  createCaseNote(note: InsertCaseNote): Promise<CaseNote>;

  // Alerts
  getAlerts(tenantId: string, userId?: string): Promise<AlertWithDetails[]>;
  getAlert(id: string): Promise<Alert | undefined>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: string, data: Partial<InsertAlert>): Promise<Alert | undefined>;

  // Collaterals
  getCollateralsByCase(caseId: string): Promise<Collateral[]>;
  getCollateral(id: string): Promise<Collateral | undefined>;
  createCollateral(collateral: InsertCollateral): Promise<Collateral>;
  updateCollateral(id: string, data: Partial<InsertCollateral>): Promise<Collateral | undefined>;
  deleteCollateral(id: string): Promise<boolean>;

  // Case Expenses
  getExpensesByCase(caseId: string): Promise<CaseExpense[]>;
  getExpense(id: string): Promise<CaseExpense | undefined>;
  createExpense(expense: InsertCaseExpense): Promise<CaseExpense>;
  updateExpense(id: string, data: Partial<InsertCaseExpense>): Promise<CaseExpense | undefined>;
  deleteExpense(id: string): Promise<boolean>;

  // Fee Milestones
  getMilestonesByCase(caseId: string): Promise<FeeMilestone[]>;
  getMilestone(id: string): Promise<FeeMilestone | undefined>;
  createMilestone(milestone: InsertFeeMilestone): Promise<FeeMilestone>;
  updateMilestone(id: string, data: Partial<InsertFeeMilestone>): Promise<FeeMilestone | undefined>;
  deleteMilestone(id: string): Promise<boolean>;

  // Recoveries
  getRecoveriesByCase(caseId: string): Promise<Recovery[]>;
  getRecovery(id: string): Promise<Recovery | undefined>;
  createRecovery(recovery: InsertRecovery): Promise<Recovery>;
  updateRecovery(id: string, data: Partial<InsertRecovery>): Promise<Recovery | undefined>;
  deleteRecovery(id: string): Promise<boolean>;

  // Case Stage History
  getStageHistoryByCase(caseId: string): Promise<CaseStageHistory[]>;
  createStageHistory(stageHistory: InsertCaseStageHistory): Promise<CaseStageHistory>;

  // Case Reassignments
  getReassignmentsByCase(caseId: string): Promise<CaseReassignmentWithLawyers[]>;
  createReassignment(reassignment: InsertCaseReassignment): Promise<CaseReassignment>;
  reassignCase(caseId: string, toLawyerId: string, reason: string, notes?: string): Promise<CaseReassignment>;

  // Dashboard
  getDashboardMetrics(tenantId: string): Promise<DashboardMetrics>;

  // RBAC - Roles
  getRoles(tenantId: string): Promise<Role[]>;
  getRole(id: string): Promise<Role | undefined>;
  getRoleWithPermissions(id: string): Promise<RoleWithPermissions | undefined>;
  createRole(role: InsertRole): Promise<Role>;
  updateRole(id: string, data: Partial<InsertRole>): Promise<Role | undefined>;
  deleteRole(id: string): Promise<boolean>;

  // RBAC - Departments
  getDepartments(tenantId: string): Promise<Department[]>;
  getDepartment(id: string): Promise<Department | undefined>;
  createDepartment(department: InsertDepartment): Promise<Department>;
  updateDepartment(id: string, data: Partial<InsertDepartment>): Promise<Department | undefined>;
  deleteDepartment(id: string): Promise<boolean>;

  // RBAC - Regions
  getRegions(tenantId: string): Promise<Region[]>;
  getRegion(id: string): Promise<Region | undefined>;
  createRegion(region: InsertRegion): Promise<Region>;
  updateRegion(id: string, data: Partial<InsertRegion>): Promise<Region | undefined>;
  deleteRegion(id: string): Promise<boolean>;

  // RBAC - Cities
  getCities(tenantId: string): Promise<CityWithRegion[]>;
  getCitiesByRegion(regionId: string): Promise<City[]>;
  getCity(id: string): Promise<City | undefined>;
  createCity(city: InsertCity): Promise<City>;
  updateCity(id: string, data: Partial<InsertCity>): Promise<City | undefined>;
  deleteCity(id: string): Promise<boolean>;

  // RBAC - Permissions
  getPermissions(): Promise<Permission[]>;
  createPermission(permission: InsertPermission): Promise<Permission>;
  getRolePermissions(roleId: string): Promise<Permission[]>;
  setRolePermissions(roleId: string, permissionIds: string[]): Promise<void>;

  // RBAC - Field Permissions
  getFieldPermissions(roleId: string): Promise<FieldPermission[]>;
  setFieldPermissions(roleId: string, permissions: InsertFieldPermission[]): Promise<void>;

  // RBAC - User Management
  getUsers(tenantId: string): Promise<UserWithDetails[]>;
  getUsersByRole(tenantId: string, systemRole: string): Promise<User[]>;
  getUserWithDetails(id: string): Promise<UserWithDetails | undefined>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getUserRegions(userId: string): Promise<Region[]>;
  setUserRegions(userId: string, regionIds: string[]): Promise<void>;
  getUserCities(userId: string): Promise<City[]>;
  setUserCities(userId: string, cityIds: string[]): Promise<void>;
  getUserEffectivePermissions(userId: string): Promise<UserEffectivePermissions | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private tenants: Map<string, Tenant>;
  private courts: Map<string, Court>;
  private lawyers: Map<string, Lawyer>;
  private cases: Map<string, Case>;
  private caseParties: Map<string, CaseParty>;
  private hearings: Map<string, Hearing>;
  private documents: Map<string, Document>;
  private caseNotes: Map<string, CaseNote>;
  private alerts: Map<string, Alert>;
  private collaterals: Map<string, Collateral>;
  private caseExpenses: Map<string, CaseExpense>;
  private feeMilestones: Map<string, FeeMilestone>;
  private recoveries: Map<string, Recovery>;
  private caseStageHistory: Map<string, CaseStageHistory>;
  private caseReassignments: Map<string, CaseReassignment>;
  private roles: Map<string, Role>;
  private departments: Map<string, Department>;
  private regions: Map<string, Region>;
  private cities: Map<string, City>;
  private permissions: Map<string, Permission>;
  private rolePermissions: Map<string, RolePermission>;
  private fieldPermissions: Map<string, FieldPermission>;
  private userRegions: Map<string, UserRegion>;
  private userCities: Map<string, UserCity>;
  private lawyerDocuments: Map<string, LawyerDocument>;
  private lawyerApprovals: Map<string, LawyerApproval>;
  private approvalFlowConfigs: Map<string, ApprovalFlowConfig>;
  private systemSettings: Map<string, SystemSettings>;

  constructor() {
    this.users = new Map();
    this.tenants = new Map();
    this.courts = new Map();
    this.lawyers = new Map();
    this.cases = new Map();
    this.caseParties = new Map();
    this.hearings = new Map();
    this.documents = new Map();
    this.caseNotes = new Map();
    this.alerts = new Map();
    this.collaterals = new Map();
    this.caseExpenses = new Map();
    this.feeMilestones = new Map();
    this.recoveries = new Map();
    this.caseStageHistory = new Map();
    this.caseReassignments = new Map();
    this.roles = new Map();
    this.departments = new Map();
    this.regions = new Map();
    this.cities = new Map();
    this.permissions = new Map();
    this.rolePermissions = new Map();
    this.fieldPermissions = new Map();
    this.userRegions = new Map();
    this.userCities = new Map();
    this.lawyerDocuments = new Map();
    this.lawyerApprovals = new Map();
    this.approvalFlowConfigs = new Map();
    this.systemSettings = new Map();

    this.seedData();
  }

  private seedData() {
    // Seed Tenants (Banks)
    const tenantData: InsertTenant[] = [
      { name: "Habib Bank Limited", shortName: "HBL", accentColor: "#0d9488" },
      { name: "MCB Bank Limited", shortName: "MCB", accentColor: "#0d9488" },
      { name: "United Bank Limited", shortName: "UBL", accentColor: "#0d9488" },
      { name: "Allied Bank Limited", shortName: "ABL", accentColor: "#0d9488" },
      { name: "National Bank of Pakistan", shortName: "NBP", accentColor: "#0d9488" },
    ];
    tenantData.forEach((t) => {
      const id = randomUUID();
      this.tenants.set(id, { ...t, id, createdAt: new Date() });
    });

    const defaultTenantId = Array.from(this.tenants.keys())[0];

    // Seed Courts
    const courtData: InsertCourt[] = [
      { name: "Banking Court Karachi", tier: "banking_court", city: "Karachi", address: "City Courts Complex, Karachi" },
      { name: "Banking Court Lahore", tier: "banking_court", city: "Lahore", address: "District Courts, Lahore" },
      { name: "Banking Court Islamabad", tier: "banking_court", city: "Islamabad", address: "F-8, Islamabad" },
      { name: "Lahore High Court", tier: "high_court", city: "Lahore", address: "Mall Road, Lahore" },
      { name: "Sindh High Court", tier: "high_court", city: "Karachi", address: "Court Road, Karachi" },
      { name: "Islamabad High Court", tier: "high_court", city: "Islamabad", address: "Constitution Avenue, Islamabad" },
      { name: "Peshawar High Court", tier: "high_court", city: "Peshawar", address: "Peshawar Cantonment" },
      { name: "Balochistan High Court", tier: "high_court", city: "Quetta", address: "Zarghoon Road, Quetta" },
      { name: "Supreme Court of Pakistan", tier: "supreme_court", city: "Islamabad", address: "Constitution Avenue, Islamabad" },
    ];
    const courtIds: string[] = [];
    courtData.forEach((c) => {
      const id = randomUUID();
      courtIds.push(id);
      this.courts.set(id, { ...c, id });
    });

    // Seed Lawyers
    const lawyerData: InsertLawyer[] = [
      { tenantId: defaultTenantId, name: "Adv. Zafar Ali Khan", firm: "Khan & Associates", phone: "0321-1234567", email: "zafar@khanlaw.pk", specialization: "Banking & Finance Law", barCouncilId: "KBC-2015-1234", status: "active", region: "central", city: "Lahore", expertise: "banking_recovery,civil_litigation", referenceName: "Justice (R) Ahmad Khan", referenceContact: "0300-1234567", cnic: "35201-1234567-1" },
      { tenantId: defaultTenantId, name: "Adv. Fatima Zahra", firm: "Zahra Legal Consultants", phone: "0333-9876543", email: "fatima@zahralegal.pk", specialization: "Corporate Litigation", barCouncilId: "LBC-2012-5678", status: "active", region: "south", city: "Karachi", expertise: "corporate_law,contract_law", referenceName: "Barrister Saeed Ahmed", referenceContact: "0321-9876543", cnic: "42201-9876543-2" },
      { tenantId: defaultTenantId, name: "Adv. Hamid Khan", firm: "Supreme Law Chambers", phone: "0300-5551234", email: "hamid@slc.pk", specialization: "Constitutional & Supreme Court Practice", barCouncilId: "SCBA-2005-0123", status: "active", region: "head_office", city: "Islamabad", expertise: "constitutional_law,banking_recovery", referenceName: "Sr. Adv. Malik Hassan", referenceContact: "0345-5551234", cnic: "61101-5551234-3" },
      { tenantId: defaultTenantId, name: "Adv. Ayesha Siddiqui", firm: "Siddiqui & Partners", phone: "0312-7778889", email: "ayesha@siddiquilaw.pk", specialization: "Banking Recovery", barCouncilId: "SBC-2018-4567", status: "active", region: "south", city: "Karachi", expertise: "banking_recovery,property_disputes", referenceName: "Adv. Nadeem Siddiqui", referenceContact: "0300-7778889", cnic: "42101-7778889-4" },
      { tenantId: defaultTenantId, name: "Adv. Imran Ahmed", firm: "Ahmed & Co. Advocates", phone: "0345-1112223", email: "imran@ahmedco.pk", specialization: "Civil Litigation", barCouncilId: "IBC-2010-8901", status: "pending", region: "north", city: "Peshawar", expertise: "civil_litigation,contract_law", referenceName: "Justice (R) Farooq Shah", referenceContact: "0333-1112223", cnic: "17301-1112223-5" },
    ];
    const lawyerIds: string[] = [];
    lawyerData.forEach((l) => {
      const id = randomUUID();
      lawyerIds.push(id);
      const now = new Date();
      this.lawyers.set(id, { 
        ...l, 
        id, 
        createdAt: now, 
        updatedAt: now, 
        onboardingDate: now,
        approvalDate: l.status === 'active' ? now : null,
      });
    });
    
    // Create approval workflow for pending lawyers
    const pendingLawyerId = lawyerIds[4]; // Adv. Imran Ahmed is pending
    this.initializeLawyerApprovalWorkflow(pendingLawyerId);

    // Seed Cases
    const caseData: Array<InsertCase & { parties: InsertCaseParty[], hearings: InsertHearing[], documents: InsertDocument[], notes: InsertCaseNote[] }> = [
      {
        tenantId: defaultTenantId,
        caseNumber: "BC-2024-0145",
        title: "HBL vs Muhammad Aslam Khan",
        caseType: "recovery",
        status: "in_progress",
        litigationStatus: "active",
        priority: "high",
        courtId: courtIds[0],
        judgeName: "Justice Rashid Ahmed",
        lawyerId: lawyerIds[0],
        lawyerFee: "500000",
        lawyerFeePaid: "200000",
        claimAmount: "15000000",
        filingDate: new Date("2024-01-15"),
        nextHearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        description: "Recovery suit for outstanding loan amount of PKR 15,000,000",
        parties: [
          { caseId: "", name: "Habib Bank Limited", role: "plaintiff", phone: "021-111-422-422" },
          { caseId: "", name: "Muhammad Aslam Khan", role: "defendant", cnic: "42101-1234567-8", phone: "0300-1234567", address: "House 123, Block F, North Nazimabad, Karachi" },
          { caseId: "", name: "Fatima Begum", role: "guarantor", cnic: "42101-8765432-1", phone: "0312-9876543" },
        ],
        hearings: [
          { caseId: "", hearingDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 5", judgeName: "Justice Rashid Ahmed", purpose: "Arguments on interim relief", isCompleted: false },
          { caseId: "", hearingDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 5", judgeName: "Justice Rashid Ahmed", purpose: "Written statement filing", outcome: "Adjourned for written statement", isCompleted: true },
        ],
        documents: [
          { caseId: "", title: "Plaint", category: "pleading", fileName: "plaint_bc_2024_0145.pdf", fileSize: 245000, fileType: "application/pdf", version: 1 },
          { caseId: "", title: "Loan Agreement", category: "evidence", fileName: "loan_agreement.pdf", fileSize: 1200000, fileType: "application/pdf", version: 1, tags: ["loan", "primary"] },
        ],
        notes: [
          { caseId: "", content: "Defendant's counsel may seek out-of-court settlement" },
        ],
      },
      {
        tenantId: defaultTenantId,
        caseNumber: "HC-2024-0089",
        title: "MCB Bank vs Allied Industries Ltd",
        caseType: "mortgage",
        status: "adjourned",
        litigationStatus: "active",
        priority: "medium",
        courtId: courtIds[3],
        judgeName: "Justice Syed Hassan Shah",
        lawyerId: lawyerIds[1],
        lawyerFee: "800000",
        lawyerFeePaid: "400000",
        claimAmount: "45000000",
        filingDate: new Date("2024-02-20"),
        nextHearingDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        description: "Mortgage enforcement suit against industrial property",
        parties: [
          { caseId: "", name: "MCB Bank Limited", role: "plaintiff", phone: "042-111-622-622" },
          { caseId: "", name: "Allied Industries Ltd", role: "defendant", phone: "042-35761234", address: "Plot 45, Industrial Estate, Lahore" },
        ],
        hearings: [
          { caseId: "", hearingDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 2", judgeName: "Justice Syed Hassan Shah", purpose: "Cross examination", isCompleted: false },
        ],
        documents: [
          { caseId: "", title: "Mortgage Deed", category: "evidence", fileName: "mortgage_deed.pdf", fileSize: 890000, fileType: "application/pdf", version: 1 },
        ],
        notes: [],
      },
      {
        tenantId: defaultTenantId,
        caseNumber: "BC-2024-0167",
        title: "UBL vs Karachi Traders Association",
        caseType: "guarantee",
        status: "filed",
        litigationStatus: "active",
        priority: "low",
        courtId: courtIds[1],
        judgeName: "Justice Amina Bibi",
        lawyerId: lawyerIds[0],
        lawyerFee: "300000",
        lawyerFeePaid: "100000",
        claimAmount: "8500000",
        filingDate: new Date("2024-03-10"),
        nextHearingDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        description: "Guarantee invocation against trading association",
        parties: [
          { caseId: "", name: "United Bank Limited", role: "plaintiff", phone: "021-111-825-825" },
          { caseId: "", name: "Karachi Traders Association", role: "defendant", phone: "021-32627890" },
        ],
        hearings: [
          { caseId: "", hearingDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 8", judgeName: "Justice Amina Bibi", purpose: "Final arguments", isCompleted: false },
        ],
        documents: [
          { caseId: "", title: "Guarantee Agreement", category: "evidence", fileName: "guarantee.pdf", fileSize: 520000, fileType: "application/pdf", version: 1 },
        ],
        notes: [],
      },
      {
        tenantId: defaultTenantId,
        caseNumber: "SC-2024-0012",
        title: "NBP vs Pakistan Steel Mills",
        caseType: "recovery",
        status: "reserved",
        litigationStatus: "active",
        priority: "high",
        courtId: courtIds[8],
        judgeName: "Justice Qazi Faez Isa",
        lawyerId: lawyerIds[2],
        lawyerFee: "2000000",
        lawyerFeePaid: "1500000",
        claimAmount: "500000000",
        filingDate: new Date("2023-06-15"),
        nextHearingDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        description: "Major recovery suit pending judgment at Supreme Court",
        parties: [
          { caseId: "", name: "National Bank of Pakistan", role: "plaintiff", phone: "051-111-627-627" },
          { caseId: "", name: "Pakistan Steel Mills Corporation", role: "defendant", phone: "021-99203000" },
        ],
        hearings: [
          { caseId: "", hearingDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), courtRoom: "Court Room 1", judgeName: "Justice Qazi Faez Isa", purpose: "Judgment pronouncement", isCompleted: false },
        ],
        documents: [
          { caseId: "", title: "Supreme Court Judgment", category: "judgment", fileName: "sc_judgment.pdf", fileSize: 2500000, fileType: "application/pdf", version: 1 },
        ],
        notes: [],
      },
      {
        tenantId: defaultTenantId,
        caseNumber: "HC-2024-0234",
        title: "Bank Alfalah vs Textile Exports Pvt Ltd",
        caseType: "writ",
        status: "decided",
        litigationStatus: "decreed",
        priority: "medium",
        courtId: courtIds[4],
        judgeName: "Justice Mansoor Ali Shah",
        lawyerId: lawyerIds[1],
        lawyerFee: "600000",
        lawyerFeePaid: "600000",
        claimAmount: "25000000",
        filingDate: new Date("2023-09-01"),
        description: "Writ petition decided in favor of bank",
        parties: [
          { caseId: "", name: "Bank Alfalah Limited", role: "plaintiff", phone: "021-111-225-225" },
          { caseId: "", name: "Textile Exports Pvt Ltd", role: "defendant", phone: "042-35214567" },
        ],
        hearings: [],
        documents: [
          { caseId: "", title: "Written Statement", category: "pleading", fileName: "written_statement.pdf", fileSize: 340000, fileType: "application/pdf", version: 1 },
        ],
        notes: [],
      },
    ];

    caseData.forEach((c) => {
      const caseId = randomUUID();
      const { parties, hearings, documents, notes, ...caseInfo } = c;
      this.cases.set(caseId, { ...caseInfo, id: caseId, createdAt: new Date(), updatedAt: new Date() });

      parties.forEach((p) => {
        const partyId = randomUUID();
        this.caseParties.set(partyId, { ...p, id: partyId, caseId });
      });

      hearings.forEach((h) => {
        const hearingId = randomUUID();
        this.hearings.set(hearingId, { ...h, id: hearingId, caseId, createdAt: new Date() });
      });

      documents.forEach((d) => {
        const docId = randomUUID();
        this.documents.set(docId, { ...d, id: docId, caseId, uploadedAt: new Date() });
      });

      notes.forEach((n) => {
        const noteId = randomUUID();
        this.caseNotes.set(noteId, { ...n, id: noteId, caseId, createdAt: new Date() });
      });
    });

    // Seed Alerts
    const caseIds = Array.from(this.cases.keys());
    const alertData: InsertAlert[] = [
      { tenantId: defaultTenantId, caseId: caseIds[0], title: "Upcoming Hearing Tomorrow", message: "HBL vs Muhammad Aslam Khan - Arguments on interim relief", alertType: "hearing_reminder", alertDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), isRead: false, isDismissed: false },
      { tenantId: defaultTenantId, caseId: caseIds[1], title: "Hearing in 2 Days", message: "MCB Bank vs Allied Industries - Cross examination", alertType: "hearing_reminder", alertDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), isRead: false, isDismissed: false },
      { tenantId: defaultTenantId, caseId: caseIds[0], title: "Document Submission Deadline", message: "Submit rejoinder affidavit by Friday", alertType: "deadline", alertDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), isRead: false, isDismissed: false },
      { tenantId: defaultTenantId, caseId: caseIds[3], title: "Supreme Court Hearing Next Week", message: "NBP vs Pakistan Steel Mills - Judgment pronouncement", alertType: "hearing_reminder", alertDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), isRead: true, isDismissed: false },
      { tenantId: defaultTenantId, caseId: caseIds[2], title: "Lawyer Fee Payment Due", message: "Payment of PKR 100,000 due", alertType: "custom", alertDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), isRead: true, isDismissed: false },
    ];

    alertData.forEach((a) => {
      const id = randomUUID();
      this.alerts.set(id, { ...a, id, createdAt: new Date() });
    });

    // Seed Collaterals for first two cases
    const collateralData: InsertCollateral[] = [
      { caseId: caseIds[0], type: "immovable_property", description: "Commercial Plot in DHA Phase 5, Karachi", estimatedValue: "25000000", currentValue: "28000000", valuationDate: new Date("2024-01-10"), location: "Plot 45-C, Commercial Area, DHA Phase 5, Karachi" },
      { caseId: caseIds[0], type: "vehicle", description: "Toyota Land Cruiser 2022 Model", estimatedValue: "18000000", currentValue: "16500000", valuationDate: new Date("2024-06-15"), registrationNo: "KHI-6789" },
      { caseId: caseIds[1], type: "immovable_property", description: "Industrial Unit at Sundar Industrial Estate", estimatedValue: "75000000", currentValue: "80000000", valuationDate: new Date("2024-02-20"), location: "Unit 12, Block B, Sundar Industrial Estate, Lahore" },
      { caseId: caseIds[1], type: "machinery", description: "Textile Manufacturing Machinery", estimatedValue: "35000000", currentValue: "30000000", valuationDate: new Date("2024-03-15") },
      { caseId: caseIds[3], type: "government_securities", description: "Pakistan Investment Bonds", estimatedValue: "100000000", currentValue: "105000000", valuationDate: new Date("2024-05-01") },
    ];
    collateralData.forEach((col) => {
      const id = randomUUID();
      this.collaterals.set(id, { ...col, id, createdAt: new Date() });
    });

    // Seed Case Expenses
    const expenseData: InsertCaseExpense[] = [
      { caseId: caseIds[0], category: "court_fee", description: "Plaint filing court fee", amount: "75000", expenseDate: new Date("2024-01-15"), paidBy: "Bank", receiptNumber: "CF-2024-1234" },
      { caseId: caseIds[0], category: "lawyer_fee", description: "Retainer fee - Q1 2024", amount: "100000", expenseDate: new Date("2024-01-20"), paidBy: "Bank" },
      { caseId: caseIds[0], category: "process_service", description: "Service of summons", amount: "5000", expenseDate: new Date("2024-02-01"), paidBy: "Bank" },
      { caseId: caseIds[1], category: "court_fee", description: "High Court filing fee", amount: "150000", expenseDate: new Date("2024-02-20"), paidBy: "Bank", receiptNumber: "HC-2024-5678" },
      { caseId: caseIds[1], category: "valuation_report", description: "Property valuation by approved surveyor", amount: "50000", expenseDate: new Date("2024-03-10"), paidBy: "Bank" },
      { caseId: caseIds[3], category: "lawyer_fee", description: "Supreme Court counsel retainer", amount: "500000", expenseDate: new Date("2023-06-20"), paidBy: "Bank" },
    ];
    expenseData.forEach((exp) => {
      const id = randomUUID();
      this.caseExpenses.set(id, { ...exp, id, createdAt: new Date() });
    });

    // Seed Fee Milestones
    const milestoneData: InsertFeeMilestone[] = [
      { caseId: caseIds[0], milestoneType: "case_filing", description: "Case filing and initial pleadings", amount: "100000", dueDate: new Date("2024-01-15"), isPaid: true, paidDate: new Date("2024-01-20") },
      { caseId: caseIds[0], milestoneType: "interim_relief", description: "Interim injunction application", amount: "75000", dueDate: new Date("2024-02-15"), isPaid: true, paidDate: new Date("2024-02-18") },
      { caseId: caseIds[0], milestoneType: "evidence", description: "Evidence stage completion", amount: "150000", dueDate: new Date("2024-06-01"), isPaid: false },
      { caseId: caseIds[1], milestoneType: "case_filing", description: "High Court case filing", amount: "200000", dueDate: new Date("2024-02-20"), isPaid: true, paidDate: new Date("2024-02-22") },
      { caseId: caseIds[1], milestoneType: "arguments", description: "Final arguments stage", amount: "200000", dueDate: new Date("2024-08-01"), isPaid: true, paidDate: new Date("2024-08-05") },
    ];
    milestoneData.forEach((m) => {
      const id = randomUUID();
      this.feeMilestones.set(id, { ...m, id, createdAt: new Date() });
    });

    // Seed Recoveries
    const recoveryData: InsertRecovery[] = [
      { caseId: caseIds[4], amount: "12500000", recoveryDate: new Date("2024-10-15"), recoveryType: "Partial decree execution", source: "Defendant bank account", receiptReference: "REC-2024-001" },
      { caseId: caseIds[4], amount: "5000000", recoveryDate: new Date("2024-11-20"), recoveryType: "Attachment sale proceeds", source: "Sale of movable assets", receiptReference: "REC-2024-002" },
      { caseId: caseIds[3], amount: "50000000", recoveryDate: new Date("2024-08-15"), recoveryType: "Interim recovery order", source: "Federal government allocation", receiptReference: "REC-2024-003" },
    ];
    recoveryData.forEach((r) => {
      const id = randomUUID();
      this.recoveries.set(id, { ...r, id, createdAt: new Date() });
    });

    // Seed Stage History
    const stageHistoryData: InsertCaseStageHistory[] = [
      { caseId: caseIds[0], stage: "filing", enteredAt: new Date("2024-01-15"), notes: "Case filed with Banking Court Karachi" },
      { caseId: caseIds[0], stage: "notice_issuance", enteredAt: new Date("2024-01-25"), notes: "Summons issued to defendant" },
      { caseId: caseIds[0], stage: "appearance", enteredAt: new Date("2024-02-15"), notes: "Defendant appeared and engaged counsel" },
      { caseId: caseIds[0], stage: "written_statement", enteredAt: new Date("2024-03-01"), notes: "Written statement filed by defendant" },
      { caseId: caseIds[1], stage: "filing", enteredAt: new Date("2024-02-20"), notes: "Mortgage enforcement suit filed" },
      { caseId: caseIds[1], stage: "admission_denial", enteredAt: new Date("2024-04-15"), notes: "Framing of issues completed" },
      { caseId: caseIds[1], stage: "evidence", enteredAt: new Date("2024-06-01"), notes: "Evidence recording commenced" },
    ];
    stageHistoryData.forEach((sh) => {
      const id = randomUUID();
      this.caseStageHistory.set(id, { ...sh, id });
    });

    // Seed RBAC - Roles
    const roleData: InsertRole[] = [
      { tenantId: defaultTenantId, name: "super_admin", displayName: "Super Admin", description: "Full system access", hierarchyLevel: 100, isSystemRole: true },
      { tenantId: defaultTenantId, name: "admin", displayName: "Administrator", description: "Administrative access", hierarchyLevel: 80, isSystemRole: true },
      { tenantId: defaultTenantId, name: "manager", displayName: "Manager", description: "Department manager access", hierarchyLevel: 60, isSystemRole: true },
      { tenantId: defaultTenantId, name: "user", displayName: "User", description: "Standard user access", hierarchyLevel: 40, isSystemRole: true },
      { tenantId: defaultTenantId, name: "viewer", displayName: "Viewer", description: "Read-only access", hierarchyLevel: 20, isSystemRole: true },
    ];
    const roleIds: string[] = [];
    roleData.forEach((r) => {
      const id = randomUUID();
      roleIds.push(id);
      this.roles.set(id, { ...r, id, createdAt: new Date() });
    });

    // Seed RBAC - Departments
    const departmentData: InsertDepartment[] = [
      { tenantId: defaultTenantId, name: "Legal Department", code: "LEGAL", description: "Legal affairs and litigation" },
      { tenantId: defaultTenantId, name: "Recovery Department", code: "RECOVERY", description: "Loan recovery and collections" },
      { tenantId: defaultTenantId, name: "Operations", code: "OPS", description: "Bank operations" },
      { tenantId: defaultTenantId, name: "Compliance", code: "COMPLIANCE", description: "Regulatory compliance" },
      { tenantId: defaultTenantId, name: "Risk Management", code: "RISK", description: "Risk assessment and management" },
    ];
    const departmentIds: string[] = [];
    departmentData.forEach((d) => {
      const id = randomUUID();
      departmentIds.push(id);
      this.departments.set(id, { ...d, id, createdAt: new Date() });
    });

    // Seed RBAC - Regions (Pakistani provinces)
    const regionData: InsertRegion[] = [
      { tenantId: defaultTenantId, name: "Sindh", code: "SND" },
      { tenantId: defaultTenantId, name: "Punjab", code: "PNJ" },
      { tenantId: defaultTenantId, name: "Khyber Pakhtunkhwa", code: "KPK" },
      { tenantId: defaultTenantId, name: "Balochistan", code: "BAL" },
      { tenantId: defaultTenantId, name: "Islamabad Capital Territory", code: "ICT" },
    ];
    const regionIds: string[] = [];
    regionData.forEach((r) => {
      const id = randomUUID();
      regionIds.push(id);
      this.regions.set(id, { ...r, id, createdAt: new Date() });
    });

    // Seed RBAC - Cities
    const cityData: InsertCity[] = [
      { tenantId: defaultTenantId, regionId: regionIds[0], name: "Karachi", code: "KHI" },
      { tenantId: defaultTenantId, regionId: regionIds[0], name: "Hyderabad", code: "HYD" },
      { tenantId: defaultTenantId, regionId: regionIds[0], name: "Sukkur", code: "SUK" },
      { tenantId: defaultTenantId, regionId: regionIds[1], name: "Lahore", code: "LHR" },
      { tenantId: defaultTenantId, regionId: regionIds[1], name: "Faisalabad", code: "FSD" },
      { tenantId: defaultTenantId, regionId: regionIds[1], name: "Multan", code: "MUL" },
      { tenantId: defaultTenantId, regionId: regionIds[1], name: "Rawalpindi", code: "RWP" },
      { tenantId: defaultTenantId, regionId: regionIds[2], name: "Peshawar", code: "PEW" },
      { tenantId: defaultTenantId, regionId: regionIds[3], name: "Quetta", code: "QTA" },
      { tenantId: defaultTenantId, regionId: regionIds[4], name: "Islamabad", code: "ISB" },
    ];
    const cityIds: string[] = [];
    cityData.forEach((c) => {
      const id = randomUUID();
      cityIds.push(id);
      this.cities.set(id, { ...c, id, createdAt: new Date() });
    });

    // Seed RBAC - Permissions
    const resources = ["cases", "hearings", "documents", "lawyers", "alerts", "users", "roles", "departments", "regions", "reports", "settings", "expenses", "recoveries"];
    const actions = ["create", "read", "update", "delete", "export", "approve"];
    resources.forEach((resource) => {
      actions.forEach((action) => {
        const id = randomUUID();
        this.permissions.set(id, { id, resource, action, description: `${action} ${resource}` });
      });
    });

    // Assign all permissions to super_admin role
    const allPermissionIds = Array.from(this.permissions.keys());
    allPermissionIds.forEach((permId) => {
      const id = randomUUID();
      this.rolePermissions.set(id, { id, roleId: roleIds[0], permissionId: permId, createdAt: new Date() });
    });

    // Assign read permissions to viewer role
    Array.from(this.permissions.values())
      .filter((p) => p.action === "read")
      .forEach((perm) => {
        const id = randomUUID();
        this.rolePermissions.set(id, { id, roleId: roleIds[4], permissionId: perm.id, createdAt: new Date() });
      });

    // Seed Field Permissions - hide sensitive fields for viewer role
    const sensitiveFieldsConfig = [
      { entity: "cases", fieldName: "claimAmount", visibility: "hidden" },
      { entity: "cases", fieldName: "lawyerFee", visibility: "hidden" },
      { entity: "cases", fieldName: "lawyerFeePaid", visibility: "hidden" },
      { entity: "cases", fieldName: "sanctionedAmount", visibility: "masked" },
      { entity: "cases", fieldName: "outstandingPrincipal", visibility: "masked" },
      { entity: "lawyers", fieldName: "phone", visibility: "masked" },
      { entity: "lawyers", fieldName: "email", visibility: "masked" },
    ];
    sensitiveFieldsConfig.forEach((fp) => {
      const id = randomUUID();
      this.fieldPermissions.set(id, { ...fp, id, tenantId: defaultTenantId, roleId: roleIds[4], createdAt: new Date() });
    });

    // Seed Users with RBAC assignments (passwords are hashed with bcrypt)
    const hashPassword = (pwd: string) => bcrypt.hashSync(pwd, 10);
    const userData: InsertUser[] = [
      { username: "admin", password: hashPassword("admin123"), fullName: "System Administrator", email: "admin@averox.com", roleId: roleIds[0], departmentId: departmentIds[0], tenantId: defaultTenantId, isActive: true },
      { username: "manager.legal", password: hashPassword("legal123"), fullName: "Ahmad Raza", email: "ahmad.raza@hbl.com", roleId: roleIds[2], departmentId: departmentIds[0], tenantId: defaultTenantId, isActive: true },
      { username: "manager.recovery", password: hashPassword("recovery123"), fullName: "Farah Khan", email: "farah.khan@hbl.com", roleId: roleIds[2], departmentId: departmentIds[1], tenantId: defaultTenantId, isActive: true },
      { username: "user.karachi", password: hashPassword("user123"), fullName: "Ali Hassan", email: "ali.hassan@hbl.com", roleId: roleIds[3], departmentId: departmentIds[0], tenantId: defaultTenantId, isActive: true },
      { username: "user.lahore", password: hashPassword("user123"), fullName: "Sana Malik", email: "sana.malik@hbl.com", roleId: roleIds[3], departmentId: departmentIds[0], tenantId: defaultTenantId, isActive: true },
      { username: "viewer", password: hashPassword("viewer123"), fullName: "Viewer Account", email: "viewer@hbl.com", roleId: roleIds[4], departmentId: departmentIds[0], tenantId: defaultTenantId, isActive: true },
    ];
    const userIds: string[] = [];
    userData.forEach((u) => {
      const id = randomUUID();
      userIds.push(id);
      this.users.set(id, { ...u, id, createdAt: new Date(), lastLogin: null });
    });

    // Assign regions/cities to users
    // Admin gets all regions
    regionIds.forEach((regionId) => {
      const id = randomUUID();
      this.userRegions.set(id, { id, userId: userIds[0], regionId, createdAt: new Date() });
    });

    // Karachi user gets Sindh region
    const sindhRegionId = randomUUID();
    this.userRegions.set(sindhRegionId, { id: sindhRegionId, userId: userIds[3], regionId: regionIds[0], createdAt: new Date() });
    const karachiCityId = randomUUID();
    this.userCities.set(karachiCityId, { id: karachiCityId, userId: userIds[3], cityId: cityIds[0], createdAt: new Date() });

    // Lahore user gets Punjab region
    const punjabRegionId = randomUUID();
    this.userRegions.set(punjabRegionId, { id: punjabRegionId, userId: userIds[4], regionId: regionIds[1], createdAt: new Date() });
    const lahoreCityId = randomUUID();
    this.userCities.set(lahoreCityId, { id: lahoreCityId, userId: userIds[4], cityId: cityIds[3], createdAt: new Date() });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.username === username);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.passwordResetToken === token);
  }

  async createUser(user: InsertUser): Promise<User> {
    const id = randomUUID();
    const newUser: User = { ...user, id, createdAt: new Date() };
    this.users.set(id, newUser);
    return newUser;
  }

  // Tenant methods
  async getTenants(): Promise<Tenant[]> {
    return Array.from(this.tenants.values());
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    return this.tenants.get(id);
  }

  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    const id = randomUUID();
    const newTenant: Tenant = { ...tenant, id, createdAt: new Date() };
    this.tenants.set(id, newTenant);
    return newTenant;
  }

  async updateTenant(id: string, data: Partial<InsertTenant>): Promise<Tenant | undefined> {
    const tenant = this.tenants.get(id);
    if (!tenant) return undefined;
    const updated = { ...tenant, ...data };
    this.tenants.set(id, updated);
    return updated;
  }

  // Court methods
  async getCourts(): Promise<Court[]> {
    return Array.from(this.courts.values());
  }

  async getCourt(id: string): Promise<Court | undefined> {
    return this.courts.get(id);
  }

  async createCourt(court: InsertCourt): Promise<Court> {
    const id = randomUUID();
    const newCourt: Court = { ...court, id };
    this.courts.set(id, newCourt);
    return newCourt;
  }

  async findOrCreateCourt(tier: string, city: string): Promise<Court> {
    const existingCourt = Array.from(this.courts.values()).find(
      (c) => c.tier === tier && c.city === city
    );
    if (existingCourt) {
      return existingCourt;
    }
    return this.createCourt({ tier, city } as InsertCourt);
  }

  // Lawyer methods
  private async enrichLawyer(lawyer: Lawyer): Promise<LawyerWithDetails> {
    const documents = await this.getLawyerDocuments(lawyer.id);
    const approvals = await this.getLawyerApprovals(lawyer.id);
    const cases = Array.from(this.cases.values()).filter(c => c.lawyerId === lawyer.id);
    const activeCases = cases.filter(c => c.status !== 'closed' && c.status !== 'decided').length;
    const totalFees = cases.reduce((sum, c) => sum + parseFloat(c.lawyerFee?.toString() || '0'), 0);
    const pendingFees = cases.reduce((sum, c) => {
      const fee = parseFloat(c.lawyerFee?.toString() || '0');
      const paid = parseFloat(c.lawyerFeePaid?.toString() || '0');
      return sum + (fee - paid);
    }, 0);

    return {
      ...lawyer,
      documents,
      approvals,
      activeCases,
      totalFees,
      pendingFees,
    };
  }

  async getLawyers(tenantId: string): Promise<LawyerWithDetails[]> {
    const lawyers = Array.from(this.lawyers.values()).filter((l) => l.tenantId === tenantId);
    return Promise.all(lawyers.map(l => this.enrichLawyer(l)));
  }

  async getLawyersByStatus(tenantId: string, status: string): Promise<LawyerWithDetails[]> {
    const lawyers = Array.from(this.lawyers.values()).filter((l) => 
      l.tenantId === tenantId && l.status === status
    );
    return Promise.all(lawyers.map(l => this.enrichLawyer(l)));
  }

  async getLawyer(id: string): Promise<LawyerWithDetails | undefined> {
    const lawyer = this.lawyers.get(id);
    if (!lawyer) return undefined;
    return this.enrichLawyer(lawyer);
  }

  async createLawyer(lawyer: InsertLawyer): Promise<Lawyer> {
    const id = randomUUID();
    const now = new Date();
    const newLawyer: Lawyer = { 
      ...lawyer, 
      id, 
      status: lawyer.status || 'pending',
      createdAt: now,
      updatedAt: now,
      onboardingDate: now,
    };
    this.lawyers.set(id, newLawyer);
    return newLawyer;
  }

  async updateLawyer(id: string, data: Partial<InsertLawyer>): Promise<Lawyer | undefined> {
    const lawyer = this.lawyers.get(id);
    if (!lawyer) return undefined;
    const updated = { ...lawyer, ...data, updatedAt: new Date() };
    this.lawyers.set(id, updated);
    return updated;
  }

  async deleteLawyer(id: string): Promise<boolean> {
    return this.lawyers.delete(id);
  }

  // Lawyer Document methods
  async getLawyerDocuments(lawyerId: string): Promise<LawyerDocument[]> {
    return Array.from(this.lawyerDocuments.values()).filter(d => d.lawyerId === lawyerId);
  }

  async getLawyerDocument(id: string): Promise<LawyerDocument | undefined> {
    return this.lawyerDocuments.get(id);
  }

  async createLawyerDocument(doc: InsertLawyerDocument): Promise<LawyerDocument> {
    const id = randomUUID();
    const newDoc: LawyerDocument = { ...doc, id, uploadedAt: new Date() };
    this.lawyerDocuments.set(id, newDoc);
    return newDoc;
  }

  async deleteLawyerDocument(id: string): Promise<boolean> {
    return this.lawyerDocuments.delete(id);
  }

  // Lawyer Approval methods (Multi-Authority Workflow)
  async getLawyerApprovals(lawyerId: string): Promise<LawyerApproval[]> {
    return Array.from(this.lawyerApprovals.values())
      .filter(a => a.lawyerId === lawyerId)
      .sort((a, b) => a.stepOrder - b.stepOrder);
  }

  async getLawyerApproval(id: string): Promise<LawyerApproval | undefined> {
    return this.lawyerApprovals.get(id);
  }

  async createLawyerApproval(approval: InsertLawyerApproval): Promise<LawyerApproval> {
    const id = randomUUID();
    const newApproval: LawyerApproval = { ...approval, id, createdAt: new Date() };
    this.lawyerApprovals.set(id, newApproval);
    return newApproval;
  }

  async updateLawyerApproval(id: string, data: Partial<InsertLawyerApproval>): Promise<LawyerApproval | undefined> {
    const approval = this.lawyerApprovals.get(id);
    if (!approval) return undefined;
    const updated = { ...approval, ...data };
    if (data.status === 'approved' || data.status === 'rejected') {
      updated.approvalDate = new Date();
    }
    this.lawyerApprovals.set(id, updated);
    return updated;
  }

  async initializeLawyerApprovalWorkflow(lawyerId: string): Promise<LawyerApproval[]> {
    // Standard approval workflow: Regional Head -> Legal Head -> Compliance Head
    const approvalSteps = [
      { authority: 'regional_head', order: 1 },
      { authority: 'legal_head', order: 2 },
      { authority: 'compliance_head', order: 3 },
    ];

    const approvals: LawyerApproval[] = [];
    for (const step of approvalSteps) {
      const approval = await this.createLawyerApproval({
        lawyerId,
        approverAuthority: step.authority,
        stepOrder: step.order,
        status: 'pending',
      });
      approvals.push(approval);
    }
    return approvals;
  }

  async initializeLawyerApprovalWorkflowWithUsers(
    lawyerId: string, 
    approvers: Array<{ stepOrder: number; approverUserId: string; stepLabel: string }>
  ): Promise<LawyerApproval[]> {
    const approvals: LawyerApproval[] = [];
    
    // Sort by stepOrder to ensure correct sequence
    const sortedApprovers = [...approvers].sort((a, b) => a.stepOrder - b.stepOrder);
    
    for (const approver of sortedApprovers) {
      // Get the user's name for display
      const user = this.users.get(approver.approverUserId);
      const approverName = user?.fullName || 'Unknown User';
      
      const approval = await this.createLawyerApproval({
        lawyerId,
        approverAuthority: approver.stepLabel,
        approverUserId: approver.approverUserId,
        approverName,
        stepOrder: approver.stepOrder,
        status: 'pending',
      });
      approvals.push(approval);
    }
    return approvals;
  }

  async getPendingApprovalsForUser(userId: string): Promise<Array<LawyerApproval & { lawyer: Lawyer }>> {
    const result: Array<LawyerApproval & { lawyer: Lawyer }> = [];
    
    for (const approval of this.lawyerApprovals.values()) {
      // Check if this approval is for this user and is pending
      if (approval.approverUserId === userId && approval.status === 'pending') {
        // Check if it's the next in sequence (all previous approvals must be approved)
        const allApprovals = Array.from(this.lawyerApprovals.values())
          .filter(a => a.lawyerId === approval.lawyerId)
          .sort((a, b) => a.stepOrder - b.stepOrder);
        
        // Find if all previous steps are approved
        const previousApprovals = allApprovals.filter(a => a.stepOrder < approval.stepOrder);
        const allPreviousApproved = previousApprovals.every(a => a.status === 'approved');
        
        if (allPreviousApproved) {
          const lawyer = this.lawyers.get(approval.lawyerId);
          if (lawyer) {
            result.push({ ...approval, lawyer });
          }
        }
      }
    }
    
    return result;
  }

  // Approval Flow Configuration methods
  async getApprovalFlowConfig(tenantId: string): Promise<ApprovalFlowConfig | undefined> {
    return Array.from(this.approvalFlowConfigs.values()).find(c => c.tenantId === tenantId);
  }

  async saveApprovalFlowConfig(
    tenantId: string, 
    steps: Array<{ stepOrder: number; stepLabel: string; approverUserId: string }>
  ): Promise<ApprovalFlowConfig> {
    const now = new Date();
    
    // Enrich steps with user names
    const enrichedSteps: ApprovalFlowStep[] = await Promise.all(
      steps.map(async (step) => {
        const user = await this.getUser(step.approverUserId);
        return {
          stepOrder: step.stepOrder,
          stepLabel: step.stepLabel,
          approverUserId: step.approverUserId,
          approverName: user?.name || 'Unknown User',
        };
      })
    );

    // Check if config already exists for this tenant
    const existingConfig = await this.getApprovalFlowConfig(tenantId);
    
    if (existingConfig) {
      const updated: ApprovalFlowConfig = {
        ...existingConfig,
        steps: enrichedSteps,
        updatedAt: now,
      };
      this.approvalFlowConfigs.set(existingConfig.id, updated);
      return updated;
    }

    // Create new config
    const id = randomUUID();
    const config: ApprovalFlowConfig = {
      id,
      tenantId,
      steps: enrichedSteps,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    this.approvalFlowConfigs.set(id, config);
    return config;
  }

  // System Settings methods
  async getSystemSettings(tenantId: string): Promise<SystemSettings | undefined> {
    return Array.from(this.systemSettings.values()).find(s => s.tenantId === tenantId);
  }

  async saveSystemSettings(tenantId: string, settings: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    const now = new Date();
    const existing = await this.getSystemSettings(tenantId);
    
    if (existing) {
      const updated: SystemSettings = {
        ...existing,
        enableDocumentCompression: settings.enableDocumentCompression ?? existing.enableDocumentCompression,
        compressionQuality: settings.compressionQuality ?? existing.compressionQuality,
        maxUploadSizeMB: settings.maxUploadSizeMB ?? existing.maxUploadSizeMB,
        enableDocumentEncryption: settings.enableDocumentEncryption ?? existing.enableDocumentEncryption,
        updatedAt: now,
      };
      this.systemSettings.set(existing.id, updated);
      return updated;
    }

    // Create new settings with defaults
    const id = randomUUID();
    const newSettings: SystemSettings = {
      id,
      tenantId,
      enableDocumentCompression: settings.enableDocumentCompression ?? false,
      compressionQuality: settings.compressionQuality ?? 80,
      maxUploadSizeMB: settings.maxUploadSizeMB ?? 20,
      enableDocumentEncryption: settings.enableDocumentEncryption ?? false,
      createdAt: now,
      updatedAt: now,
    };
    this.systemSettings.set(id, newSettings);
    return newSettings;
  }

  // Case methods
  async getCases(tenantId: string): Promise<CaseWithDetails[]> {
    const cases = Array.from(this.cases.values()).filter((c) => c.tenantId === tenantId);
    return Promise.all(cases.map((c) => this.enrichCase(c)));
  }

  async getCase(id: string): Promise<CaseWithDetails | undefined> {
    const caseItem = this.cases.get(id);
    if (!caseItem) return undefined;
    return this.enrichCase(caseItem);
  }

  private async enrichCase(caseItem: Case): Promise<CaseWithDetails> {
    const court = caseItem.courtId ? await this.getCourt(caseItem.courtId) : undefined;
    const lawyer = caseItem.lawyerId ? await this.getLawyer(caseItem.lawyerId) : undefined;
    const parties = await this.getCaseParties(caseItem.id);
    const hearings = await this.getHearingsByCase(caseItem.id);
    const documents = await this.getDocumentsByCase(caseItem.id);
    const notes = await this.getCaseNotes(caseItem.id);
    const collaterals = await this.getCollateralsByCase(caseItem.id);
    const expenses = await this.getExpensesByCase(caseItem.id);
    const feeMilestones = await this.getMilestonesByCase(caseItem.id);
    const recoveries = await this.getRecoveriesByCase(caseItem.id);
    const stageHistory = await this.getStageHistoryByCase(caseItem.id);
    const reassignmentHistory = await this.getReassignmentsByCase(caseItem.id);
    const parentCase = caseItem.parentCaseId ? this.cases.get(caseItem.parentCaseId) : undefined;
    const connectedCases = Array.from(this.cases.values()).filter(c => c.parentCaseId === caseItem.id);

    return {
      ...caseItem,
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
      reassignmentHistory,
      parentCase,
      connectedCases,
    };
  }

  async createCase(caseData: InsertCase): Promise<Case> {
    const id = randomUUID();
    const now = new Date();
    const newCase: Case = { ...caseData, id, createdAt: now, updatedAt: now };
    this.cases.set(id, newCase);
    return newCase;
  }

  async updateCase(id: string, data: Partial<InsertCase>): Promise<Case | undefined> {
    const caseItem = this.cases.get(id);
    if (!caseItem) return undefined;
    const updated = { ...caseItem, ...data, updatedAt: new Date() };
    this.cases.set(id, updated);
    return updated;
  }

  async deleteCase(id: string): Promise<boolean> {
    return this.cases.delete(id);
  }

  // Case Party methods
  async getCaseParties(caseId: string): Promise<CaseParty[]> {
    return Array.from(this.caseParties.values()).filter((p) => p.caseId === caseId);
  }

  async createCaseParty(party: InsertCaseParty): Promise<CaseParty> {
    const id = randomUUID();
    const newParty: CaseParty = { ...party, id };
    this.caseParties.set(id, newParty);
    return newParty;
  }

  async deleteCaseParty(id: string): Promise<boolean> {
    return this.caseParties.delete(id);
  }

  // Hearing methods
  async getHearings(tenantId: string): Promise<HearingWithCase[]> {
    const caseIds = new Set(
      Array.from(this.cases.values())
        .filter((c) => c.tenantId === tenantId)
        .map((c) => c.id)
    );

    const hearings = Array.from(this.hearings.values()).filter((h) => caseIds.has(h.caseId));
    
    return Promise.all(
      hearings.map(async (h) => {
        const caseItem = this.cases.get(h.caseId);
        const court = caseItem?.courtId ? await this.getCourt(caseItem.courtId) : undefined;
        return { ...h, case: caseItem, court };
      })
    );
  }

  async getHearing(id: string): Promise<Hearing | undefined> {
    return this.hearings.get(id);
  }

  async getHearingsByCase(caseId: string): Promise<Hearing[]> {
    return Array.from(this.hearings.values())
      .filter((h) => h.caseId === caseId)
      .sort((a, b) => new Date(b.hearingDate).getTime() - new Date(a.hearingDate).getTime());
  }

  async createHearing(hearing: InsertHearing): Promise<Hearing> {
    const id = randomUUID();
    const newHearing: Hearing = { ...hearing, id, createdAt: new Date() };
    this.hearings.set(id, newHearing);
    return newHearing;
  }

  async updateHearing(id: string, data: Partial<InsertHearing>): Promise<Hearing | undefined> {
    const hearing = this.hearings.get(id);
    if (!hearing) return undefined;
    const updated = { ...hearing, ...data };
    this.hearings.set(id, updated);
    return updated;
  }

  // Document methods
  async getDocuments(tenantId: string): Promise<Document[]> {
    const caseIds = new Set(
      Array.from(this.cases.values())
        .filter((c) => c.tenantId === tenantId)
        .map((c) => c.id)
    );
    return Array.from(this.documents.values()).filter((d) => caseIds.has(d.caseId));
  }

  async getDocument(id: string): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async getDocumentsByCase(caseId: string): Promise<Document[]> {
    return Array.from(this.documents.values()).filter((d) => d.caseId === caseId);
  }

  async createDocument(doc: InsertDocument): Promise<Document> {
    const id = randomUUID();
    const newDoc: Document = { ...doc, id, uploadedAt: new Date() };
    this.documents.set(id, newDoc);
    return newDoc;
  }

  async deleteDocument(id: string): Promise<boolean> {
    return this.documents.delete(id);
  }

  // Case Notes methods
  async getCaseNotes(caseId: string): Promise<CaseNote[]> {
    return Array.from(this.caseNotes.values())
      .filter((n) => n.caseId === caseId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createCaseNote(note: InsertCaseNote): Promise<CaseNote> {
    const id = randomUUID();
    const newNote: CaseNote = { ...note, id, createdAt: new Date() };
    this.caseNotes.set(id, newNote);
    return newNote;
  }

  // Alert methods
  async getAlerts(tenantId: string, userId?: string): Promise<AlertWithDetails[]> {
    // Filter alerts: show alerts targeted to the user OR general alerts (no userId specified)
    let alerts = Array.from(this.alerts.values()).filter((a) => a.tenantId === tenantId);
    if (userId) {
      alerts = alerts.filter((a) => a.userId === userId || !a.userId);
    } else {
      alerts = alerts.filter((a) => !a.userId);
    }
    return Promise.all(
      alerts.map(async (a) => {
        const caseItem = a.caseId ? this.cases.get(a.caseId) : undefined;
        const hearing = a.hearingId ? this.hearings.get(a.hearingId) : undefined;
        return { ...a, case: caseItem, hearing };
      })
    );
  }

  async getAlert(id: string): Promise<Alert | undefined> {
    return this.alerts.get(id);
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const newAlert: Alert = { ...alert, id, createdAt: new Date() };
    this.alerts.set(id, newAlert);
    return newAlert;
  }

  async updateAlert(id: string, data: Partial<InsertAlert>): Promise<Alert | undefined> {
    const alert = this.alerts.get(id);
    if (!alert) return undefined;
    const updated = { ...alert, ...data };
    this.alerts.set(id, updated);
    return updated;
  }

  // Dashboard metrics
  async getDashboardMetrics(tenantId: string): Promise<DashboardMetrics> {
    const cases = Array.from(this.cases.values()).filter((c) => c.tenantId === tenantId);
    const hearings = await this.getHearings(tenantId);
    const alerts = await this.getAlerts(tenantId);

    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const activeCases = cases.filter((c) => c.litigationStatus === "active");
    const pendingHearings = hearings.filter((h) => !h.isCompleted && new Date(h.hearingDate) >= now);
    const upcomingThisWeek = pendingHearings.filter((h) => new Date(h.hearingDate) <= weekFromNow);
    const criticalAlerts = alerts.filter((a) => !a.isRead && !a.isDismissed);

    const totalClaimAmount = cases.reduce((sum, c) => sum + (parseFloat(c.claimAmount as string) || 0), 0);

    const statusCounts: Record<string, number> = {};
    const typeCounts: Record<string, number> = {};

    cases.forEach((c) => {
      statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
      typeCounts[c.caseType] = (typeCounts[c.caseType] || 0) + 1;
    });

    const casesByStatus = Object.entries(statusCounts).map(([status, count]) => ({
      status: status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
      count,
    }));

    const casesByType = Object.entries(typeCounts).map(([type, count]) => ({
      type: type.charAt(0).toUpperCase() + type.slice(1),
      count,
    }));

    const recentCases = await Promise.all(
      cases
        .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
        .slice(0, 5)
        .map((c) => this.enrichCase(c))
    );

    return {
      totalCases: cases.length,
      activeCases: activeCases.length,
      pendingHearings: pendingHearings.length,
      upcomingThisWeek: upcomingThisWeek.length,
      criticalAlerts: criticalAlerts.length,
      totalClaimAmount,
      recoveredAmount: totalClaimAmount * 0.32,
      casesByStatus,
      casesByType,
      recentCases,
      upcomingHearings: upcomingThisWeek.slice(0, 5),
    };
  }

  // Collateral methods
  async getCollateralsByCase(caseId: string): Promise<Collateral[]> {
    return Array.from(this.collaterals.values()).filter((c) => c.caseId === caseId);
  }

  async getCollateral(id: string): Promise<Collateral | undefined> {
    return this.collaterals.get(id);
  }

  async createCollateral(collateral: InsertCollateral): Promise<Collateral> {
    const id = randomUUID();
    const newCollateral: Collateral = { ...collateral, id, createdAt: new Date() };
    this.collaterals.set(id, newCollateral);
    return newCollateral;
  }

  async updateCollateral(id: string, data: Partial<InsertCollateral>): Promise<Collateral | undefined> {
    const collateral = this.collaterals.get(id);
    if (!collateral) return undefined;
    const updated = { ...collateral, ...data };
    this.collaterals.set(id, updated);
    return updated;
  }

  async deleteCollateral(id: string): Promise<boolean> {
    return this.collaterals.delete(id);
  }

  // Case Expense methods
  async getExpensesByCase(caseId: string): Promise<CaseExpense[]> {
    return Array.from(this.caseExpenses.values())
      .filter((e) => e.caseId === caseId)
      .sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime());
  }

  async getExpense(id: string): Promise<CaseExpense | undefined> {
    return this.caseExpenses.get(id);
  }

  async createExpense(expense: InsertCaseExpense): Promise<CaseExpense> {
    const id = randomUUID();
    const newExpense: CaseExpense = { ...expense, id, createdAt: new Date() };
    this.caseExpenses.set(id, newExpense);
    return newExpense;
  }

  async updateExpense(id: string, data: Partial<InsertCaseExpense>): Promise<CaseExpense | undefined> {
    const expense = this.caseExpenses.get(id);
    if (!expense) return undefined;
    const updated = { ...expense, ...data };
    this.caseExpenses.set(id, updated);
    return updated;
  }

  async deleteExpense(id: string): Promise<boolean> {
    return this.caseExpenses.delete(id);
  }

  // Fee Milestone methods
  async getMilestonesByCase(caseId: string): Promise<FeeMilestone[]> {
    return Array.from(this.feeMilestones.values())
      .filter((m) => m.caseId === caseId)
      .sort((a, b) => {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
        return dateA - dateB;
      });
  }

  async getMilestone(id: string): Promise<FeeMilestone | undefined> {
    return this.feeMilestones.get(id);
  }

  async createMilestone(milestone: InsertFeeMilestone): Promise<FeeMilestone> {
    const id = randomUUID();
    const newMilestone: FeeMilestone = { ...milestone, id, createdAt: new Date() };
    this.feeMilestones.set(id, newMilestone);
    return newMilestone;
  }

  async updateMilestone(id: string, data: Partial<InsertFeeMilestone>): Promise<FeeMilestone | undefined> {
    const milestone = this.feeMilestones.get(id);
    if (!milestone) return undefined;
    const updated = { ...milestone, ...data };
    this.feeMilestones.set(id, updated);
    return updated;
  }

  async deleteMilestone(id: string): Promise<boolean> {
    return this.feeMilestones.delete(id);
  }

  // Recovery methods
  async getRecoveriesByCase(caseId: string): Promise<Recovery[]> {
    return Array.from(this.recoveries.values())
      .filter((r) => r.caseId === caseId)
      .sort((a, b) => new Date(b.recoveryDate).getTime() - new Date(a.recoveryDate).getTime());
  }

  async getRecovery(id: string): Promise<Recovery | undefined> {
    return this.recoveries.get(id);
  }

  async createRecovery(recovery: InsertRecovery): Promise<Recovery> {
    const id = randomUUID();
    const newRecovery: Recovery = { ...recovery, id, createdAt: new Date() };
    this.recoveries.set(id, newRecovery);
    return newRecovery;
  }

  async updateRecovery(id: string, data: Partial<InsertRecovery>): Promise<Recovery | undefined> {
    const rec = this.recoveries.get(id);
    if (!rec) return undefined;
    const updated = { ...rec, ...data };
    this.recoveries.set(id, updated);
    return updated;
  }

  async deleteRecovery(id: string): Promise<boolean> {
    return this.recoveries.delete(id);
  }

  // Case Stage History methods
  async getStageHistoryByCase(caseId: string): Promise<CaseStageHistory[]> {
    return Array.from(this.caseStageHistory.values())
      .filter((s) => s.caseId === caseId)
      .sort((a, b) => new Date(b.changedAt!).getTime() - new Date(a.changedAt!).getTime());
  }

  async createStageHistory(stageHistory: InsertCaseStageHistory): Promise<CaseStageHistory> {
    const id = randomUUID();
    const newStageHistory: CaseStageHistory = { ...stageHistory, id, changedAt: new Date() };
    this.caseStageHistory.set(id, newStageHistory);
    return newStageHistory;
  }

  // Case Reassignment methods
  async getReassignmentsByCase(caseId: string): Promise<CaseReassignmentWithLawyers[]> {
    const reassignments = Array.from(this.caseReassignments.values())
      .filter((r) => r.caseId === caseId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    
    return reassignments.map((r) => ({
      ...r,
      fromLawyer: r.fromLawyerId ? this.lawyers.get(r.fromLawyerId) : undefined,
      toLawyer: this.lawyers.get(r.toLawyerId),
    }));
  }

  async createReassignment(reassignment: InsertCaseReassignment): Promise<CaseReassignment> {
    const id = randomUUID();
    const newReassignment: CaseReassignment = { ...reassignment, id, createdAt: new Date() };
    this.caseReassignments.set(id, newReassignment);
    return newReassignment;
  }

  async reassignCase(caseId: string, toLawyerId: string, reason: string, notes?: string): Promise<CaseReassignment> {
    const caseData = this.cases.get(caseId);
    if (!caseData) {
      throw new Error("Case not found");
    }
    
    const fromLawyerId = caseData.lawyerId || null;
    
    // Create reassignment record
    const reassignment = await this.createReassignment({
      caseId,
      fromLawyerId,
      toLawyerId,
      reason,
      effectiveDate: new Date(),
      notes: notes || null,
      reassignedBy: null,
    });
    
    // Update the case with new lawyer
    await this.updateCase(caseId, { lawyerId: toLawyerId });
    
    return reassignment;
  }

  // RBAC - Role methods
  async getRoles(tenantId: string): Promise<Role[]> {
    return Array.from(this.roles.values()).filter((r) => r.tenantId === tenantId || r.tenantId === null);
  }

  async getRole(id: string): Promise<Role | undefined> {
    return this.roles.get(id);
  }

  async getRoleWithPermissions(id: string): Promise<RoleWithPermissions | undefined> {
    const role = this.roles.get(id);
    if (!role) return undefined;
    const permissions = await this.getRolePermissions(id);
    const fieldPerms = await this.getFieldPermissions(id);
    return { ...role, permissions, fieldPermissions: fieldPerms };
  }

  async createRole(role: InsertRole): Promise<Role> {
    const id = randomUUID();
    const newRole: Role = { ...role, id, createdAt: new Date() };
    this.roles.set(id, newRole);
    return newRole;
  }

  async updateRole(id: string, data: Partial<InsertRole>): Promise<Role | undefined> {
    const role = this.roles.get(id);
    if (!role) return undefined;
    const updated = { ...role, ...data };
    this.roles.set(id, updated);
    return updated;
  }

  async deleteRole(id: string): Promise<boolean> {
    return this.roles.delete(id);
  }

  // RBAC - Department methods
  async getDepartments(tenantId: string): Promise<Department[]> {
    return Array.from(this.departments.values()).filter((d) => d.tenantId === tenantId);
  }

  async getDepartment(id: string): Promise<Department | undefined> {
    return this.departments.get(id);
  }

  async createDepartment(department: InsertDepartment): Promise<Department> {
    const id = randomUUID();
    const newDept: Department = { ...department, id, createdAt: new Date() };
    this.departments.set(id, newDept);
    return newDept;
  }

  async updateDepartment(id: string, data: Partial<InsertDepartment>): Promise<Department | undefined> {
    const dept = this.departments.get(id);
    if (!dept) return undefined;
    const updated = { ...dept, ...data };
    this.departments.set(id, updated);
    return updated;
  }

  async deleteDepartment(id: string): Promise<boolean> {
    return this.departments.delete(id);
  }

  // RBAC - Region methods
  async getRegions(tenantId: string): Promise<Region[]> {
    return Array.from(this.regions.values()).filter((r) => r.tenantId === tenantId);
  }

  async getRegion(id: string): Promise<Region | undefined> {
    return this.regions.get(id);
  }

  async createRegion(region: InsertRegion): Promise<Region> {
    const id = randomUUID();
    const newRegion: Region = { ...region, id, createdAt: new Date() };
    this.regions.set(id, newRegion);
    return newRegion;
  }

  async updateRegion(id: string, data: Partial<InsertRegion>): Promise<Region | undefined> {
    const region = this.regions.get(id);
    if (!region) return undefined;
    const updated = { ...region, ...data };
    this.regions.set(id, updated);
    return updated;
  }

  async deleteRegion(id: string): Promise<boolean> {
    return this.regions.delete(id);
  }

  // RBAC - City methods
  async getCities(tenantId: string): Promise<CityWithRegion[]> {
    const cities = Array.from(this.cities.values()).filter((c) => c.tenantId === tenantId);
    return cities.map((c) => ({ ...c, region: this.regions.get(c.regionId) }));
  }

  async getCitiesByRegion(regionId: string): Promise<City[]> {
    return Array.from(this.cities.values()).filter((c) => c.regionId === regionId);
  }

  async getCity(id: string): Promise<City | undefined> {
    return this.cities.get(id);
  }

  async createCity(city: InsertCity): Promise<City> {
    const id = randomUUID();
    const newCity: City = { ...city, id, createdAt: new Date() };
    this.cities.set(id, newCity);
    return newCity;
  }

  async updateCity(id: string, data: Partial<InsertCity>): Promise<City | undefined> {
    const city = this.cities.get(id);
    if (!city) return undefined;
    const updated = { ...city, ...data };
    this.cities.set(id, updated);
    return updated;
  }

  async deleteCity(id: string): Promise<boolean> {
    return this.cities.delete(id);
  }

  // RBAC - Permission methods
  async getPermissions(): Promise<Permission[]> {
    return Array.from(this.permissions.values());
  }

  async createPermission(permission: InsertPermission): Promise<Permission> {
    const id = randomUUID();
    const newPermission: Permission = { ...permission, id };
    this.permissions.set(id, newPermission);
    return newPermission;
  }

  async getRolePermissions(roleId: string): Promise<Permission[]> {
    const rolePermIds = Array.from(this.rolePermissions.values())
      .filter((rp) => rp.roleId === roleId)
      .map((rp) => rp.permissionId);
    return Array.from(this.permissions.values()).filter((p) => rolePermIds.includes(p.id));
  }

  async setRolePermissions(roleId: string, permissionIds: string[]): Promise<void> {
    // Remove existing permissions for role
    Array.from(this.rolePermissions.entries())
      .filter(([, rp]) => rp.roleId === roleId)
      .forEach(([key]) => this.rolePermissions.delete(key));
    // Add new permissions
    permissionIds.forEach((permId) => {
      const id = randomUUID();
      this.rolePermissions.set(id, { id, roleId, permissionId: permId, createdAt: new Date() });
    });
  }

  // RBAC - Field Permission methods
  async getFieldPermissions(roleId: string): Promise<FieldPermission[]> {
    return Array.from(this.fieldPermissions.values()).filter((fp) => fp.roleId === roleId);
  }

  async setFieldPermissions(roleId: string, permissions: InsertFieldPermission[]): Promise<void> {
    // Remove existing field permissions for role
    Array.from(this.fieldPermissions.entries())
      .filter(([, fp]) => fp.roleId === roleId)
      .forEach(([key]) => this.fieldPermissions.delete(key));
    // Add new field permissions
    permissions.forEach((fp) => {
      const id = randomUUID();
      this.fieldPermissions.set(id, { ...fp, id, roleId, createdAt: new Date() });
    });
  }

  // RBAC - User Management methods
  async getUsers(tenantId: string): Promise<UserWithDetails[]> {
    const users = Array.from(this.users.values()).filter((u) => u.tenantId === tenantId);
    return Promise.all(users.map((u) => this.getUserWithDetails(u.id))) as Promise<UserWithDetails[]>;
  }

  async getUsersByRole(tenantId: string, systemRole: string): Promise<User[]> {
    return Array.from(this.users.values()).filter((u) => {
      if (u.tenantId !== tenantId) return false;
      if (!u.roleId) return false;
      const role = this.roles.get(u.roleId);
      return role && role.systemRole === systemRole;
    });
  }

  async getUserWithDetails(id: string): Promise<UserWithDetails | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const role = user.roleId ? this.roles.get(user.roleId) : undefined;
    const department = user.departmentId ? this.departments.get(user.departmentId) : undefined;
    const assignedRegions = await this.getUserRegions(id);
    const assignedCities = await this.getUserCities(id);
    const citiesWithRegion = assignedCities.map((c) => ({ ...c, region: this.regions.get(c.regionId) }));
    
    return { ...user, role, department, assignedRegions, assignedCities: citiesWithRegion };
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...data };
    this.users.set(id, updated);
    return updated;
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
  }

  async getUserRegions(userId: string): Promise<Region[]> {
    const regionIds = Array.from(this.userRegions.values())
      .filter((ur) => ur.userId === userId)
      .map((ur) => ur.regionId);
    return Array.from(this.regions.values()).filter((r) => regionIds.includes(r.id));
  }

  async setUserRegions(userId: string, regionIds: string[]): Promise<void> {
    // Remove existing regions for user
    Array.from(this.userRegions.entries())
      .filter(([, ur]) => ur.userId === userId)
      .forEach(([key]) => this.userRegions.delete(key));
    // Add new regions
    regionIds.forEach((regionId) => {
      const id = randomUUID();
      this.userRegions.set(id, { id, userId, regionId, createdAt: new Date() });
    });
  }

  async getUserCities(userId: string): Promise<City[]> {
    const cityIds = Array.from(this.userCities.values())
      .filter((uc) => uc.userId === userId)
      .map((uc) => uc.cityId);
    return Array.from(this.cities.values()).filter((c) => cityIds.includes(c.id));
  }

  async setUserCities(userId: string, cityIds: string[]): Promise<void> {
    // Remove existing cities for user
    Array.from(this.userCities.entries())
      .filter(([, uc]) => uc.userId === userId)
      .forEach(([key]) => this.userCities.delete(key));
    // Add new cities
    cityIds.forEach((cityId) => {
      const id = randomUUID();
      this.userCities.set(id, { id, userId, cityId, createdAt: new Date() });
    });
  }

  async getUserEffectivePermissions(userId: string): Promise<UserEffectivePermissions | undefined> {
    const user = this.users.get(userId);
    if (!user) return undefined;

    const role = user.roleId ? this.roles.get(user.roleId) : undefined;
    const department = user.departmentId ? this.departments.get(user.departmentId) : undefined;
    const rolePerms = user.roleId ? await this.getRolePermissions(user.roleId) : [];
    const fieldPerms = user.roleId ? await this.getFieldPermissions(user.roleId) : [];
    const userRegions = await this.getUserRegions(userId);
    const userCities = await this.getUserCities(userId);

    return {
      userId: user.id,
      roleId: role?.id || "",
      roleName: role?.name || "user",
      hierarchyLevel: role?.hierarchyLevel || 0,
      departmentId: department?.id,
      departmentName: department?.name,
      permissions: rolePerms.map((p) => ({ resource: p.resource, action: p.action })),
      regionIds: userRegions.map((r) => r.id),
      cityIds: userCities.map((c) => c.id),
      fieldVisibility: fieldPerms.map((fp) => ({ entity: fp.entity, fieldName: fp.fieldName, visibility: fp.visibility })),
    };
  }
}

export const storage = new MemStorage();
