import { randomUUID } from "crypto";
import type {
  User, InsertUser,
  Tenant, InsertTenant,
  Court, InsertCourt,
  Lawyer, InsertLawyer,
  Case, InsertCase,
  CaseParty, InsertCaseParty,
  Hearing, InsertHearing,
  Document, InsertDocument,
  CaseNote, InsertCaseNote,
  Alert, InsertAlert,
  CaseWithDetails,
  HearingWithCase,
  AlertWithDetails,
  DashboardMetrics,
} from "@shared/schema";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Tenants
  getTenants(): Promise<Tenant[]>;
  getTenant(id: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;

  // Courts
  getCourts(): Promise<Court[]>;
  getCourt(id: string): Promise<Court | undefined>;
  createCourt(court: InsertCourt): Promise<Court>;

  // Lawyers
  getLawyers(tenantId: string): Promise<Lawyer[]>;
  getLawyer(id: string): Promise<Lawyer | undefined>;
  createLawyer(lawyer: InsertLawyer): Promise<Lawyer>;
  updateLawyer(id: string, data: Partial<InsertLawyer>): Promise<Lawyer | undefined>;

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
  getHearingsByCase(caseId: string): Promise<Hearing[]>;
  createHearing(hearing: InsertHearing): Promise<Hearing>;
  updateHearing(id: string, data: Partial<InsertHearing>): Promise<Hearing | undefined>;

  // Documents
  getDocuments(tenantId: string): Promise<Document[]>;
  getDocumentsByCase(caseId: string): Promise<Document[]>;
  createDocument(doc: InsertDocument): Promise<Document>;
  deleteDocument(id: string): Promise<boolean>;

  // Case Notes
  getCaseNotes(caseId: string): Promise<CaseNote[]>;
  createCaseNote(note: InsertCaseNote): Promise<CaseNote>;

  // Alerts
  getAlerts(tenantId: string): Promise<AlertWithDetails[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: string, data: Partial<InsertAlert>): Promise<Alert | undefined>;

  // Dashboard
  getDashboardMetrics(tenantId: string): Promise<DashboardMetrics>;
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
      { tenantId: defaultTenantId, name: "Adv. Zafar Ali Khan", firm: "Khan & Associates", phone: "0321-1234567", email: "zafar@khanlaw.pk", specialization: "Banking & Finance Law", barCouncilId: "KBC-2015-1234" },
      { tenantId: defaultTenantId, name: "Adv. Fatima Zahra", firm: "Zahra Legal Consultants", phone: "0333-9876543", email: "fatima@zahralegal.pk", specialization: "Corporate Litigation", barCouncilId: "LBC-2012-5678" },
      { tenantId: defaultTenantId, name: "Adv. Hamid Khan", firm: "Supreme Law Chambers", phone: "0300-5551234", email: "hamid@slc.pk", specialization: "Constitutional & Supreme Court Practice", barCouncilId: "SCBA-2005-0123" },
      { tenantId: defaultTenantId, name: "Adv. Ayesha Siddiqui", firm: "Siddiqui & Partners", phone: "0312-7778889", email: "ayesha@siddiquilaw.pk", specialization: "Banking Recovery", barCouncilId: "SBC-2018-4567" },
      { tenantId: defaultTenantId, name: "Adv. Imran Ahmed", firm: "Ahmed & Co. Advocates", phone: "0345-1112223", email: "imran@ahmedco.pk", specialization: "Civil Litigation", barCouncilId: "IBC-2010-8901" },
    ];
    const lawyerIds: string[] = [];
    lawyerData.forEach((l) => {
      const id = randomUUID();
      lawyerIds.push(id);
      this.lawyers.set(id, { ...l, id });
    });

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
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.username === username);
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

  // Lawyer methods
  async getLawyers(tenantId: string): Promise<Lawyer[]> {
    return Array.from(this.lawyers.values()).filter((l) => l.tenantId === tenantId);
  }

  async getLawyer(id: string): Promise<Lawyer | undefined> {
    return this.lawyers.get(id);
  }

  async createLawyer(lawyer: InsertLawyer): Promise<Lawyer> {
    const id = randomUUID();
    const newLawyer: Lawyer = { ...lawyer, id };
    this.lawyers.set(id, newLawyer);
    return newLawyer;
  }

  async updateLawyer(id: string, data: Partial<InsertLawyer>): Promise<Lawyer | undefined> {
    const lawyer = this.lawyers.get(id);
    if (!lawyer) return undefined;
    const updated = { ...lawyer, ...data };
    this.lawyers.set(id, updated);
    return updated;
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

    return {
      ...caseItem,
      court,
      lawyer,
      parties,
      hearings,
      documents,
      notes,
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
  async getAlerts(tenantId: string): Promise<AlertWithDetails[]> {
    const alerts = Array.from(this.alerts.values()).filter((a) => a.tenantId === tenantId);
    return Promise.all(
      alerts.map(async (a) => {
        const caseItem = a.caseId ? this.cases.get(a.caseId) : undefined;
        const hearing = a.hearingId ? this.hearings.get(a.hearingId) : undefined;
        return { ...a, case: caseItem, hearing };
      })
    );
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
}

export const storage = new MemStorage();
