import { db } from "./db";
import bcrypt from "bcrypt";
import * as schema from "@shared/schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Starting database seed...");

  // Check if data already exists
  const existingTenants = await db.select().from(schema.tenants);
  if (existingTenants.length > 0) {
    console.log("Database already seeded. Skipping...");
    return;
  }

  // Seed Tenants (Banks)
  const tenantData = [
    { name: "Habib Bank Limited", shortName: "HBL", accentColor: "#0d9488" },
    { name: "MCB Bank Limited", shortName: "MCB", accentColor: "#0d9488" },
    { name: "United Bank Limited", shortName: "UBL", accentColor: "#0d9488" },
    { name: "Allied Bank Limited", shortName: "ABL", accentColor: "#0d9488" },
    { name: "National Bank of Pakistan", shortName: "NBP", accentColor: "#0d9488" },
  ];

  const tenants: schema.Tenant[] = [];
  for (const t of tenantData) {
    const [tenant] = await db.insert(schema.tenants).values(t).returning();
    tenants.push(tenant);
  }
  console.log(`Created ${tenants.length} tenants`);

  const primaryTenant = tenants[0];

  // Seed Roles
  const roleData = [
    { tenantId: primaryTenant.id, name: "super_admin", displayName: "Super Administrator", description: "Full system access", hierarchyLevel: 100, isSystemRole: true },
    { tenantId: primaryTenant.id, name: "admin", displayName: "Administrator", description: "Administrative access", hierarchyLevel: 80, isSystemRole: true },
    { tenantId: primaryTenant.id, name: "manager", displayName: "Manager", description: "Management access", hierarchyLevel: 60, isSystemRole: true },
    { tenantId: primaryTenant.id, name: "user", displayName: "User", description: "Standard user access", hierarchyLevel: 40, isSystemRole: true },
    { tenantId: primaryTenant.id, name: "viewer", displayName: "Viewer", description: "View-only access", hierarchyLevel: 20, isSystemRole: true },
  ];

  const roles: schema.Role[] = [];
  for (const r of roleData) {
    const [role] = await db.insert(schema.roles).values(r).returning();
    roles.push(role);
  }
  console.log(`Created ${roles.length} roles`);

  // Seed Departments
  const departmentData = [
    { tenantId: primaryTenant.id, name: "Legal Department", code: "LEGAL", description: "Legal and litigation management" },
    { tenantId: primaryTenant.id, name: "Recovery Department", code: "RECOVERY", description: "Loan recovery operations" },
    { tenantId: primaryTenant.id, name: "Compliance", code: "COMPLIANCE", description: "Regulatory compliance" },
  ];

  const departments: schema.Department[] = [];
  for (const d of departmentData) {
    const [dept] = await db.insert(schema.departments).values(d).returning();
    departments.push(dept);
  }
  console.log(`Created ${departments.length} departments`);

  // Seed Regions
  const regionData = [
    { tenantId: primaryTenant.id, name: "Punjab", code: "PB" },
    { tenantId: primaryTenant.id, name: "Sindh", code: "SD" },
    { tenantId: primaryTenant.id, name: "Khyber Pakhtunkhwa", code: "KPK" },
    { tenantId: primaryTenant.id, name: "Balochistan", code: "BL" },
    { tenantId: primaryTenant.id, name: "Islamabad Capital Territory", code: "ICT" },
  ];

  const regions: schema.Region[] = [];
  for (const r of regionData) {
    const [region] = await db.insert(schema.regions).values(r).returning();
    regions.push(region);
  }
  console.log(`Created ${regions.length} regions`);

  // Seed Cities
  const cityData = [
    { tenantId: primaryTenant.id, regionId: regions[0].id, name: "Lahore", code: "LHE" },
    { tenantId: primaryTenant.id, regionId: regions[0].id, name: "Faisalabad", code: "FSD" },
    { tenantId: primaryTenant.id, regionId: regions[0].id, name: "Rawalpindi", code: "RWP" },
    { tenantId: primaryTenant.id, regionId: regions[0].id, name: "Multan", code: "MUL" },
    { tenantId: primaryTenant.id, regionId: regions[1].id, name: "Karachi", code: "KHI" },
    { tenantId: primaryTenant.id, regionId: regions[1].id, name: "Hyderabad", code: "HYD" },
    { tenantId: primaryTenant.id, regionId: regions[2].id, name: "Peshawar", code: "PEW" },
    { tenantId: primaryTenant.id, regionId: regions[3].id, name: "Quetta", code: "QTA" },
    { tenantId: primaryTenant.id, regionId: regions[4].id, name: "Islamabad", code: "ISB" },
  ];

  const cities: schema.City[] = [];
  for (const c of cityData) {
    const [city] = await db.insert(schema.cities).values(c).returning();
    cities.push(city);
  }
  console.log(`Created ${cities.length} cities`);

  // Seed Permissions
  const resources = ["cases", "hearings", "documents", "lawyers", "alerts", "users", "roles", "departments", "regions", "reports", "settings", "expenses", "recoveries"];
  const actions = ["create", "read", "update", "delete", "export", "approve"];

  const permissions: schema.Permission[] = [];
  for (const resource of resources) {
    for (const action of actions) {
      const [perm] = await db.insert(schema.permissions).values({
        resource,
        action,
        description: `${action} ${resource}`,
      }).returning();
      permissions.push(perm);
    }
  }
  console.log(`Created ${permissions.length} permissions`);

  // Assign all permissions to super_admin role
  const superAdminRole = roles.find(r => r.name === "super_admin")!;
  for (const perm of permissions) {
    await db.insert(schema.rolePermissions).values({
      roleId: superAdminRole.id,
      permissionId: perm.id,
    });
  }

  // Assign most permissions to admin role
  const adminRole = roles.find(r => r.name === "admin")!;
  const adminPerms = permissions.filter(p => 
    !["roles", "departments", "regions"].includes(p.resource) || p.action === "read"
  );
  for (const perm of adminPerms) {
    await db.insert(schema.rolePermissions).values({
      roleId: adminRole.id,
      permissionId: perm.id,
    });
  }

  // Seed Users
  const hashedPassword = await bcrypt.hash("admin123", 10);
  const userData = [
    { tenantId: primaryTenant.id, username: "admin", password: hashedPassword, fullName: "System Administrator", email: "admin@hbl.com", roleId: superAdminRole.id, departmentId: departments[0].id, status: "approved" },
    { tenantId: primaryTenant.id, username: "manager.legal", password: hashedPassword, fullName: "Legal Manager", email: "legal.manager@hbl.com", roleId: adminRole.id, departmentId: departments[0].id, status: "approved" },
    { tenantId: primaryTenant.id, username: "user.karachi", password: hashedPassword, fullName: "Karachi User", email: "karachi.user@hbl.com", roleId: roles.find(r => r.name === "user")!.id, departmentId: departments[1].id, status: "approved" },
    { tenantId: primaryTenant.id, username: "viewer", password: hashedPassword, fullName: "Viewer User", email: "viewer@hbl.com", roleId: roles.find(r => r.name === "viewer")!.id, departmentId: departments[0].id, status: "approved" },
  ];

  const users: schema.User[] = [];
  for (const u of userData) {
    const [user] = await db.insert(schema.users).values(u).returning();
    users.push(user);
  }
  console.log(`Created ${users.length} users`);

  // Seed Courts
  const courtData = [
    { tier: "banking_court", city: "Karachi", name: "Banking Court I, Karachi" },
    { tier: "banking_court", city: "Lahore", name: "Banking Court I, Lahore" },
    { tier: "high_court", city: "Karachi", name: "Sindh High Court, Karachi" },
    { tier: "high_court", city: "Lahore", name: "Lahore High Court" },
    { tier: "supreme_court", city: "Islamabad", name: "Supreme Court of Pakistan" },
  ];

  const courts: schema.Court[] = [];
  for (const c of courtData) {
    const [court] = await db.insert(schema.courts).values(c).returning();
    courts.push(court);
  }
  console.log(`Created ${courts.length} courts`);

  // Seed Lawyers
  const lawyerData = [
    { tenantId: primaryTenant.id, name: "Ahmed Ali Khan", firm: "Khan & Associates", phone: "0300-1234567", email: "ahmed@khanlaw.pk", status: "active", region: "central", city: "Karachi", expertise: "banking_recovery,civil_litigation" },
    { tenantId: primaryTenant.id, name: "Fatima Zahra", firm: "Legal Eagles", phone: "0321-9876543", email: "fatima@legaleagles.pk", status: "active", region: "north", city: "Lahore", expertise: "corporate_law,contract_law" },
    { tenantId: primaryTenant.id, name: "Muhammad Usman", firm: "Usman Law Chambers", phone: "0333-5551234", email: "usman@lawchambers.pk", status: "pending", region: "central", city: "Islamabad", expertise: "banking_recovery" },
  ];

  const lawyers: schema.Lawyer[] = [];
  for (const l of lawyerData) {
    const [lawyer] = await db.insert(schema.lawyers).values(l).returning();
    lawyers.push(lawyer);
  }
  console.log(`Created ${lawyers.length} lawyers`);

  // Seed Cases
  const caseData = [
    {
      tenantId: primaryTenant.id,
      caseNumber: "BC-KHI-2024-0001",
      title: "HBL vs. ABC Trading Company",
      caseType: "recovery",
      status: "in_progress",
      litigationStatus: "active",
      priority: "high",
      courtId: courts[0].id,
      lawyerId: lawyers[0].id,
      claimAmount: "15000000",
      sanctionedAmount: "12000000",
      outstandingPrincipal: "10000000",
      accountNumber: "1234567890",
      branchName: "Clifton Branch",
      branchCode: "0021",
      borrowerName: "ABC Trading Company",
      currentStage: "evidence",
    },
    {
      tenantId: primaryTenant.id,
      caseNumber: "BC-LHE-2024-0002",
      title: "HBL vs. XYZ Industries",
      caseType: "mortgage",
      status: "filed",
      litigationStatus: "active",
      priority: "medium",
      courtId: courts[1].id,
      lawyerId: lawyers[1].id,
      claimAmount: "25000000",
      sanctionedAmount: "20000000",
      outstandingPrincipal: "18000000",
      accountNumber: "9876543210",
      branchName: "Mall Road Branch",
      branchCode: "0045",
      borrowerName: "XYZ Industries Ltd",
      currentStage: "filed",
    },
  ];

  const cases: schema.Case[] = [];
  for (const c of caseData) {
    const [caseItem] = await db.insert(schema.cases).values(c).returning();
    cases.push(caseItem);
  }
  console.log(`Created ${cases.length} cases`);

  // Seed Hearings
  const hearingData = [
    { caseId: cases[0].id, hearingDate: new Date("2024-02-15"), purpose: "Evidence submission", courtRoom: "Court Room 3", judgeName: "Justice Ahmed" },
    { caseId: cases[0].id, hearingDate: new Date("2024-03-01"), purpose: "Cross examination", courtRoom: "Court Room 3", judgeName: "Justice Ahmed" },
    { caseId: cases[1].id, hearingDate: new Date("2024-02-20"), purpose: "Initial hearing", courtRoom: "Court Room 1", judgeName: "Justice Khan" },
  ];

  for (const h of hearingData) {
    await db.insert(schema.hearings).values(h);
  }
  console.log(`Created ${hearingData.length} hearings`);

  // Seed Alerts
  const alertData = [
    { tenantId: primaryTenant.id, caseId: cases[0].id, title: "Hearing Reminder", message: "Upcoming hearing on Feb 15", alertType: "hearing", alertDate: new Date("2024-02-14"), priority: "high" },
    { tenantId: primaryTenant.id, caseId: cases[1].id, title: "Document Deadline", message: "Submit documents by Feb 18", alertType: "deadline", alertDate: new Date("2024-02-17"), priority: "medium" },
  ];

  for (const a of alertData) {
    await db.insert(schema.alerts).values(a);
  }
  console.log(`Created ${alertData.length} alerts`);

  // Seed Security Policy
  const securityPolicyData = {
    tenantId: primaryTenant.id,
    minPasswordLength: 12,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    passwordExpiryDays: 90,
    passwordHistoryCount: 12,
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 30,
    sessionTimeoutMinutes: 30,
    maxConcurrentSessions: 3,
    requireMfaForPrivilegedRoles: true,
    auditLogRetentionDays: 365,
    securityEventRetentionDays: 730,
    ipWhitelistEnabled: false,
  };

  await db.insert(schema.securityPolicies).values(securityPolicyData);
  console.log("Created security policy");

  // Seed Segregation of Duties (SoD) Rules
  const sodRulesData = [
    {
      tenantId: primaryTenant.id,
      name: "Case Creation vs Approval",
      description: "Prevents same user from creating and approving cases",
      permission1Resource: "cases",
      permission1Action: "create",
      permission2Resource: "cases",
      permission2Action: "approve",
      isActive: true,
    },
    {
      tenantId: primaryTenant.id,
      name: "User Creation vs Role Assignment",
      description: "Prevents same user from creating users and modifying roles",
      permission1Resource: "users",
      permission1Action: "create",
      permission2Resource: "roles",
      permission2Action: "update",
      isActive: true,
    },
    {
      tenantId: primaryTenant.id,
      name: "Expense Creation vs Approval",
      description: "Prevents same user from creating and approving expenses",
      permission1Resource: "expenses",
      permission1Action: "create",
      permission2Resource: "expenses",
      permission2Action: "approve",
      isActive: true,
    },
    {
      tenantId: primaryTenant.id,
      name: "Recovery Entry vs Approval",
      description: "Prevents same user from recording and approving recoveries",
      permission1Resource: "recoveries",
      permission1Action: "create",
      permission2Resource: "recoveries",
      permission2Action: "approve",
      isActive: true,
    },
    {
      tenantId: primaryTenant.id,
      name: "Lawyer Onboarding vs Approval",
      description: "Prevents same user from onboarding and approving lawyers",
      permission1Resource: "lawyers",
      permission1Action: "create",
      permission2Resource: "lawyers",
      permission2Action: "approve",
      isActive: true,
    },
  ];

  for (const rule of sodRulesData) {
    await db.insert(schema.sodRules).values(rule);
  }
  console.log(`Created ${sodRulesData.length} SoD rules`);

  console.log("Database seed completed successfully!");
}

seed().catch(console.error).finally(() => process.exit());
