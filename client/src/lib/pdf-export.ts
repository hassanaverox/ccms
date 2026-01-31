/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * PDF Export Utility
 * 
 * Generates professional PDF documents for training guides,
 * architecture documentation, and setup manuals.
 * 
 * @module lib/pdf-export
 * @author Averox Ltd Development Team
 */

import jsPDF from "jspdf";

interface PDFSection {
  title: string;
  content: string[];
  subsections?: PDFSection[];
}

interface PDFDocument {
  title: string;
  subtitle?: string;
  version: string;
  date: string;
  sections: PDFSection[];
}

const COLORS = {
  primary: [0, 128, 128] as [number, number, number],
  secondary: [100, 100, 100] as [number, number, number],
  text: [40, 40, 40] as [number, number, number],
  muted: [120, 120, 120] as [number, number, number],
  accent: [0, 100, 100] as [number, number, number],
};

const FONTS = {
  title: 24,
  subtitle: 14,
  heading1: 16,
  heading2: 14,
  heading3: 12,
  body: 10,
  small: 9,
};

class PDFGenerator {
  private doc: jsPDF;
  private y: number = 40;
  private pageWidth: number;
  private pageHeight: number;
  private margin: number = 20;
  private contentWidth: number;

  constructor() {
    this.doc = new jsPDF("p", "mm", "a4");
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.contentWidth = this.pageWidth - this.margin * 2;
  }

  private checkPageBreak(height: number = 20) {
    if (this.y + height > this.pageHeight - 30) {
      this.doc.addPage();
      this.y = 30;
      this.addPageHeader();
    }
  }

  private addPageHeader() {
    this.doc.setFontSize(8);
    this.doc.setTextColor(...COLORS.muted);
    this.doc.text("Averox Legal - Enterprise Documentation", this.margin, 15);
    this.doc.text(`Page ${this.doc.getNumberOfPages()}`, this.pageWidth - this.margin - 15, 15);
    this.doc.setDrawColor(...COLORS.primary);
    this.doc.setLineWidth(0.5);
    this.doc.line(this.margin, 18, this.pageWidth - this.margin, 18);
  }

  private addFooter() {
    const pageCount = this.doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      this.doc.setPage(i);
      this.doc.setFontSize(8);
      this.doc.setTextColor(...COLORS.muted);
      this.doc.text(
        "Copyright (c) 2024 Averox Ltd. All rights reserved. | Confidential",
        this.pageWidth / 2,
        this.pageHeight - 10,
        { align: "center" }
      );
    }
  }

  public createCoverPage(title: string, subtitle: string, version: string, date: string) {
    this.doc.setFillColor(...COLORS.primary);
    this.doc.rect(0, 0, this.pageWidth, 80, "F");

    this.doc.setFontSize(28);
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFont("helvetica", "bold");
    this.doc.text("AVEROX LEGAL", this.pageWidth / 2, 35, { align: "center" });

    this.doc.setFontSize(12);
    this.doc.setFont("helvetica", "normal");
    this.doc.text("Court Case Management System", this.pageWidth / 2, 48, { align: "center" });

    this.doc.setFontSize(24);
    this.doc.setTextColor(...COLORS.text);
    this.doc.setFont("helvetica", "bold");
    this.doc.text(title, this.pageWidth / 2, 110, { align: "center" });

    if (subtitle) {
      this.doc.setFontSize(14);
      this.doc.setTextColor(...COLORS.secondary);
      this.doc.setFont("helvetica", "normal");
      this.doc.text(subtitle, this.pageWidth / 2, 125, { align: "center" });
    }

    this.doc.setFontSize(11);
    this.doc.setTextColor(...COLORS.muted);
    this.doc.text(`Version ${version}`, this.pageWidth / 2, 150, { align: "center" });
    this.doc.text(date, this.pageWidth / 2, 158, { align: "center" });

    this.doc.setFontSize(10);
    this.doc.text("Prepared for Pakistani Banking Institutions", this.pageWidth / 2, 200, { align: "center" });

    this.doc.setFillColor(...COLORS.primary);
    this.doc.rect(0, this.pageHeight - 30, this.pageWidth, 30, "F");
    this.doc.setFontSize(9);
    this.doc.setTextColor(255, 255, 255);
    this.doc.text("Averox Ltd | Enterprise Legal Solutions", this.pageWidth / 2, this.pageHeight - 15, { align: "center" });
  }

  public addTableOfContents(sections: PDFSection[]) {
    this.doc.addPage();
    this.y = 40;
    this.addPageHeader();

    this.doc.setFontSize(FONTS.heading1);
    this.doc.setTextColor(...COLORS.primary);
    this.doc.setFont("helvetica", "bold");
    this.doc.text("Table of Contents", this.margin, this.y);
    this.y += 15;

    this.doc.setFontSize(FONTS.body);
    this.doc.setTextColor(...COLORS.text);
    this.doc.setFont("helvetica", "normal");

    sections.forEach((section, index) => {
      this.checkPageBreak(8);
      this.doc.text(`${index + 1}. ${section.title}`, this.margin, this.y);
      this.y += 7;

      if (section.subsections) {
        section.subsections.forEach((sub, subIndex) => {
          this.checkPageBreak(6);
          this.doc.setTextColor(...COLORS.muted);
          this.doc.text(`    ${index + 1}.${subIndex + 1} ${sub.title}`, this.margin + 5, this.y);
          this.y += 5;
        });
        this.doc.setTextColor(...COLORS.text);
      }
    });
  }

  public addSection(section: PDFSection, level: number = 1) {
    this.checkPageBreak(25);

    const fontSize = level === 1 ? FONTS.heading1 : level === 2 ? FONTS.heading2 : FONTS.heading3;
    
    this.doc.setFontSize(fontSize);
    this.doc.setTextColor(...COLORS.primary);
    this.doc.setFont("helvetica", "bold");
    this.doc.text(section.title, this.margin, this.y);
    this.y += fontSize * 0.5 + 3;

    if (level === 1) {
      this.doc.setDrawColor(...COLORS.primary);
      this.doc.setLineWidth(0.5);
      this.doc.line(this.margin, this.y, this.margin + 50, this.y);
      this.y += 8;
    }

    this.doc.setFontSize(FONTS.body);
    this.doc.setTextColor(...COLORS.text);
    this.doc.setFont("helvetica", "normal");

    section.content.forEach((paragraph) => {
      const lines = this.doc.splitTextToSize(paragraph, this.contentWidth);
      lines.forEach((line: string) => {
        this.checkPageBreak(6);
        this.doc.text(line, this.margin, this.y);
        this.y += 5;
      });
      this.y += 3;
    });

    if (section.subsections) {
      section.subsections.forEach((sub) => {
        this.addSection(sub, level + 1);
      });
    }

    this.y += 5;
  }

  public addBulletList(items: string[], indent: number = 0) {
    this.doc.setFontSize(FONTS.body);
    this.doc.setTextColor(...COLORS.text);

    items.forEach((item) => {
      this.checkPageBreak(6);
      this.doc.text("•", this.margin + indent, this.y);
      const lines = this.doc.splitTextToSize(item, this.contentWidth - indent - 5);
      lines.forEach((line: string, i: number) => {
        if (i > 0) this.checkPageBreak(5);
        this.doc.text(line, this.margin + indent + 5, this.y);
        this.y += 5;
      });
    });
    this.y += 3;
  }

  public addTable(headers: string[], rows: string[][]) {
    const colWidth = this.contentWidth / headers.length;
    const rowHeight = 8;

    this.checkPageBreak(rowHeight * (rows.length + 1) + 10);

    this.doc.setFillColor(...COLORS.primary);
    this.doc.rect(this.margin, this.y, this.contentWidth, rowHeight, "F");
    
    this.doc.setFontSize(FONTS.small);
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFont("helvetica", "bold");
    
    headers.forEach((header, i) => {
      this.doc.text(header, this.margin + i * colWidth + 2, this.y + 5);
    });
    this.y += rowHeight;

    this.doc.setTextColor(...COLORS.text);
    this.doc.setFont("helvetica", "normal");

    rows.forEach((row, rowIndex) => {
      this.checkPageBreak(rowHeight);
      
      if (rowIndex % 2 === 0) {
        this.doc.setFillColor(245, 245, 245);
        this.doc.rect(this.margin, this.y, this.contentWidth, rowHeight, "F");
      }

      row.forEach((cell, i) => {
        const truncated = cell.length > 25 ? cell.substring(0, 22) + "..." : cell;
        this.doc.text(truncated, this.margin + i * colWidth + 2, this.y + 5);
      });
      this.y += rowHeight;
    });

    this.y += 5;
  }

  public addCodeBlock(code: string) {
    this.checkPageBreak(30);
    
    this.doc.setFillColor(245, 245, 245);
    const lines = code.split("\n");
    const blockHeight = lines.length * 4 + 6;
    this.doc.rect(this.margin, this.y, this.contentWidth, blockHeight, "F");

    this.doc.setFontSize(8);
    this.doc.setTextColor(60, 60, 60);
    this.doc.setFont("courier", "normal");

    this.y += 5;
    lines.forEach((line) => {
      this.doc.text(line, this.margin + 3, this.y);
      this.y += 4;
    });
    this.y += 5;

    this.doc.setFont("helvetica", "normal");
  }

  public addNote(text: string, type: "info" | "warning" | "tip" = "info") {
    this.checkPageBreak(20);

    const bgColor: [number, number, number] = 
      type === "warning" ? [255, 243, 205] : 
      type === "tip" ? [209, 250, 229] : [219, 234, 254];
    
    const textColor: [number, number, number] = 
      type === "warning" ? [133, 100, 4] : 
      type === "tip" ? [6, 95, 70] : [30, 64, 175];

    const label = type === "warning" ? "Warning:" : type === "tip" ? "Tip:" : "Note:";

    const lines = this.doc.splitTextToSize(`${label} ${text}`, this.contentWidth - 10);
    const boxHeight = lines.length * 5 + 8;

    this.doc.setFillColor(...bgColor);
    this.doc.rect(this.margin, this.y, this.contentWidth, boxHeight, "F");

    this.doc.setFontSize(FONTS.small);
    this.doc.setTextColor(...textColor);
    this.doc.setFont("helvetica", "bold");
    this.doc.text(label, this.margin + 5, this.y + 6);
    
    this.doc.setFont("helvetica", "normal");
    const labelWidth = this.doc.getTextWidth(label);
    
    lines.forEach((line: string, i: number) => {
      const xPos = i === 0 ? this.margin + 5 + labelWidth + 2 : this.margin + 5;
      const yPos = this.y + 6 + i * 5;
      const adjustedLine = i === 0 ? line.replace(`${label} `, "") : line;
      this.doc.text(adjustedLine, xPos, yPos);
    });

    this.y += boxHeight + 5;
  }

  public generate(): jsPDF {
    this.addFooter();
    return this.doc;
  }

  public save(filename: string) {
    this.addFooter();
    this.doc.save(filename);
  }

  public startNewPage() {
    this.doc.addPage();
    this.y = 40;
    this.addPageHeader();
  }
}

export function generateUserGuidePDF() {
  const pdf = new PDFGenerator();
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  pdf.createCoverPage(
    "End User Training Guide",
    "Complete Guide for Legal Officers and Case Managers",
    "2.0",
    today
  );

  const sections: PDFSection[] = [
    {
      title: "Getting Started",
      content: [],
      subsections: [
        { title: "Logging Into the System", content: [] },
        { title: "Navigation Overview", content: [] },
        { title: "Dashboard Features", content: [] },
      ]
    },
    {
      title: "Case Management",
      content: [],
      subsections: [
        { title: "Creating New Cases", content: [] },
        { title: "Searching Cases", content: [] },
        { title: "Case Stages", content: [] },
      ]
    },
    {
      title: "Hearings & Calendar",
      content: [],
      subsections: [
        { title: "Scheduling Hearings", content: [] },
        { title: "Recording Outcomes", content: [] },
      ]
    },
    {
      title: "Documents & Files",
      content: [],
      subsections: [
        { title: "Uploading Documents", content: [] },
        { title: "Document Categories", content: [] },
      ]
    },
    {
      title: "Alerts & Notifications",
      content: [],
      subsections: [
        { title: "Creating Alerts", content: [] },
        { title: "Managing Reminders", content: [] },
      ]
    },
  ];

  pdf.addTableOfContents(sections);

  pdf.startNewPage();
  pdf.addSection({
    title: "1. Getting Started",
    content: [
      "Welcome to Averox Legal, the comprehensive court case management system designed specifically for Pakistani banking institutions. This guide will help you navigate and utilize all features effectively."
    ],
    subsections: [
      {
        title: "1.1 Logging Into the System",
        content: [
          "Step 1: Open your web browser and navigate to the Averox Legal URL provided by your administrator.",
          "Step 2: Enter your Username (provided by IT department).",
          "Step 3: Enter your Password (change immediately on first login).",
          "Step 4: Click Login to access the Dashboard."
        ]
      },
      {
        title: "1.2 Navigation Overview",
        content: [
          "The main navigation sidebar provides access to all system modules:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Dashboard - Overview of cases, statistics, and quick actions",
    "Cases - Create, view, and manage litigation cases",
    "Calendar - Hearing schedule and court dates",
    "Lawyers - Panel lawyers and assignments",
    "Documents - Upload and manage case documents",
    "Alerts - Notifications and reminders",
    "Reports - Generate and export reports"
  ]);

  pdf.addNote("Always log out when leaving your workstation to maintain security.", "warning");

  pdf.startNewPage();
  pdf.addSection({
    title: "2. Case Management",
    content: [
      "The Case Management module is the core of Averox Legal. It allows you to track all litigation cases from filing through judgment."
    ],
    subsections: [
      {
        title: "2.1 Creating a New Case",
        content: [
          "To create a new case, follow these steps:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Click the 'New Case' button on the Cases page or Dashboard",
    "Enter the Case Number (e.g., BC/2024/001)",
    "Select the Court Type: Banking Court, High Court, Supreme Court, or Civil Court",
    "Enter the Court City where the case is filed",
    "Add the Claim Amount in PKR",
    "Select the Case Stage from the dropdown",
    "Assign a Panel Lawyer from the available lawyers",
    "Add case parties (Plaintiff/Defendant information)",
    "Click 'Create Case' to save"
  ]);

  pdf.addTable(
    ["Field", "Description", "Required"],
    [
      ["Case Number", "Unique identifier (e.g., BC/2024/001)", "Yes"],
      ["Title", "Brief case description", "Yes"],
      ["Court Type", "Banking/High/Supreme/Civil Court", "Yes"],
      ["Claim Amount", "Amount in PKR", "Yes"],
      ["Filed Date", "Date case was filed", "Yes"],
      ["Assigned Lawyer", "Panel lawyer handling case", "No"],
    ]
  );

  pdf.startNewPage();
  pdf.addSection({
    title: "3. Hearings & Calendar",
    content: [
      "The Calendar module helps you manage court hearing schedules efficiently."
    ],
    subsections: [
      {
        title: "3.1 Scheduling a Hearing",
        content: [
          "Navigate to the Calendar page from the sidebar.",
          "Click on the date you want to schedule a hearing.",
          "Fill in the hearing details including case, time, and purpose.",
          "Set reminders if needed.",
          "Click Save to create the hearing."
        ]
      },
      {
        title: "3.2 Recording Hearing Outcomes",
        content: [
          "After each hearing, update the outcome in the system:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Open the hearing from the Calendar or Case details",
    "Select the Outcome: Adjourned, Arguments, Evidence, Judgment, etc.",
    "Enter notes about what transpired",
    "If adjourned, set the next hearing date",
    "Save the updates"
  ]);

  pdf.addNote("Recording hearing outcomes promptly ensures accurate case tracking and reporting.", "tip");

  pdf.startNewPage();
  pdf.addSection({
    title: "4. Document Management",
    content: [
      "Upload and organize all case-related documents securely in the system."
    ],
    subsections: [
      {
        title: "4.1 Uploading Documents",
        content: [
          "Access the Documents section from the case detail page or main Documents page.",
          "Click 'Upload Document' and select files from your computer.",
          "Choose the document category (Plaint, Evidence, Order, etc.).",
          "Add a description and tags if needed.",
          "Click Upload to save the document."
        ]
      },
      {
        title: "4.2 Document Categories",
        content: [
          "Documents are organized into the following categories:"
        ]
      }
    ]
  });

  pdf.addTable(
    ["Category", "Description", "Examples"],
    [
      ["Plaint", "Initial filing documents", "Written Statement, Plaint"],
      ["Evidence", "Supporting evidence", "Bank Statements, Agreements"],
      ["Court Orders", "Orders from the court", "Stay Orders, Judgments"],
      ["Correspondence", "Communications", "Notices, Letters"],
      ["Financial", "Financial documents", "Recovery Receipts, Fee Notes"],
    ]
  );

  pdf.startNewPage();
  pdf.addSection({
    title: "5. Alerts & Notifications",
    content: [
      "Stay on top of important deadlines and events with the Alerts system."
    ],
    subsections: [
      {
        title: "5.1 Creating Alerts",
        content: [
          "Alerts can be created manually or are generated automatically by the system.",
          "To create a manual alert:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Navigate to the Alerts page",
    "Click 'Create Alert'",
    "Select the Alert Type: Hearing, Deadline, Follow-up, etc.",
    "Choose the Priority: High, Medium, or Low",
    "Set the Due Date and Time",
    "Link to a specific case if applicable",
    "Add notes or instructions",
    "Save the alert"
  ]);

  pdf.addNote("Check your alerts daily at the start of your work day to stay organized.", "tip");

  pdf.save("Averox_Legal_User_Guide.pdf");
}

export function generateAdminGuidePDF() {
  const pdf = new PDFGenerator();
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  pdf.createCoverPage(
    "Administrator Guide",
    "System Configuration and User Management",
    "2.0",
    today
  );

  const sections: PDFSection[] = [
    {
      title: "User Management",
      content: [],
      subsections: [
        { title: "Creating Users", content: [] },
        { title: "Role Assignment", content: [] },
        { title: "Deactivating Users", content: [] },
      ]
    },
    {
      title: "Role-Based Access Control",
      content: [],
      subsections: [
        { title: "System Roles", content: [] },
        { title: "Custom Permissions", content: [] },
        { title: "Field-Level Security", content: [] },
      ]
    },
    {
      title: "Organization Setup",
      content: [],
      subsections: [
        { title: "Departments", content: [] },
        { title: "Regions & Cities", content: [] },
      ]
    },
    {
      title: "Lawyer Management",
      content: [],
      subsections: [
        { title: "Onboarding Lawyers", content: [] },
        { title: "Approval Workflow", content: [] },
      ]
    },
    {
      title: "System Settings",
      content: [],
      subsections: [
        { title: "Storage Configuration", content: [] },
        { title: "Email Settings", content: [] },
        { title: "Security Policies", content: [] },
      ]
    },
  ];

  pdf.addTableOfContents(sections);

  pdf.startNewPage();
  pdf.addSection({
    title: "1. User Management",
    content: [
      "As an administrator, you are responsible for managing user accounts, permissions, and access to the system."
    ],
    subsections: [
      {
        title: "1.1 Creating New Users",
        content: [
          "Navigate to Admin Settings > Users to manage user accounts.",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Click 'Add User' to create a new account",
    "Enter the user's full name and email address",
    "Create a unique username (typically employee ID)",
    "Set a temporary password (user must change on first login)",
    "Assign a Role from the dropdown (defines permissions)",
    "Select the user's Department",
    "Set the user's Region and City if applicable",
    "Click Create to save the new user"
  ]);

  pdf.addNote("Always use the employee's official bank email address for account creation.", "info");

  pdf.startNewPage();
  pdf.addSection({
    title: "2. Role-Based Access Control (RBAC)",
    content: [
      "Averox Legal uses a comprehensive RBAC system to control access to features and data."
    ],
    subsections: [
      {
        title: "2.1 System Roles",
        content: [
          "The system includes five hierarchical roles:"
        ]
      }
    ]
  });

  pdf.addTable(
    ["Role", "Level", "Description"],
    [
      ["Super Admin", "5", "Full system access, all permissions"],
      ["Admin", "4", "Manage users, settings, and all cases"],
      ["Manager", "3", "Supervise cases in assigned region"],
      ["Officer", "2", "Handle assigned cases and documents"],
      ["Viewer", "1", "Read-only access to assigned cases"],
    ]
  );

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "2.2 Permission Matrix",
        content: [
          "Permissions are defined across 13 resources and 6 actions:"
        ]
      }
    ]
  });

  pdf.addTable(
    ["Resource", "Create", "Read", "Update", "Delete", "Export", "Approve"],
    [
      ["Cases", "Yes", "Yes", "Yes", "Admin+", "Yes", "-"],
      ["Hearings", "Yes", "Yes", "Yes", "Admin+", "-", "-"],
      ["Documents", "Yes", "Yes", "Yes", "Admin+", "Yes", "-"],
      ["Lawyers", "Admin+", "Yes", "Admin+", "Admin+", "-", "Admin+"],
      ["Users", "Admin+", "Admin+", "Admin+", "Super", "-", "-"],
    ]
  );

  pdf.addNote("Field-level visibility controls can restrict access to sensitive data like claim amounts.", "warning");

  pdf.startNewPage();
  pdf.addSection({
    title: "3. Organization Setup",
    content: [
      "Configure your organizational structure to enable proper data segregation and reporting."
    ],
    subsections: [
      {
        title: "3.1 Departments",
        content: [
          "Departments represent functional units within the legal team.",
          "Navigate to Admin Settings > Departments to manage."
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Create departments like 'Recovery', 'Litigation', 'Compliance'",
    "Assign a department head for each department",
    "Users can only view cases from their department unless granted higher permissions",
    "Reports can be filtered by department"
  ]);

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "3.2 Regions and Cities",
        content: [
          "Geographic organization allows for regional case management.",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Regions: Punjab, Sindh, KPK, Balochistan, Islamabad, etc.",
    "Cities: Free-text entry for court locations",
    "Users can be assigned to specific regions",
    "Cases are tagged with court city for filtering"
  ]);

  pdf.startNewPage();
  pdf.addSection({
    title: "4. Lawyer Management",
    content: [
      "Manage your panel of external lawyers who handle litigation cases."
    ],
    subsections: [
      {
        title: "4.1 Onboarding New Lawyers",
        content: [
          "The lawyer onboarding process includes verification and approval steps:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Lawyers submit their profile with credentials",
    "Administrator reviews documentation",
    "Verification of bar council enrollment",
    "Fee structure agreement",
    "Multi-level approval workflow",
    "Active status granted after approval"
  ]);

  pdf.addNote("Only approved lawyers can be assigned to cases.", "info");

  pdf.startNewPage();
  pdf.addSection({
    title: "5. System Settings",
    content: [
      "Configure system-wide settings from the Admin Settings page."
    ],
    subsections: [
      {
        title: "5.1 Storage Configuration",
        content: [
          "Configure document storage and processing options:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Document Compression: Enable/disable, set quality (20-100%)",
    "Document Encryption: AES-256-GCM encryption for sensitive files",
    "Maximum Upload Size: Set file size limits",
    "Allowed File Types: Configure accepted document formats"
  ]);

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "5.2 Security Policies",
        content: [
          "Configure security settings to meet your organization's requirements:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Password Policy: Minimum length, complexity requirements",
    "Session Timeout: Auto-logout after inactivity period",
    "Multi-Factor Authentication: Enable for sensitive roles",
    "Audit Logging: Track all user actions",
    "IP Restrictions: Limit access to specific networks"
  ]);

  pdf.addNote("Regular security audits are recommended. Contact support@averox.com for compliance reviews.", "warning");

  pdf.save("Averox_Legal_Administrator_Guide.pdf");
}

export function generateTechnicalDocsPDF() {
  const pdf = new PDFGenerator();
  const today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  pdf.createCoverPage(
    "Technical Documentation",
    "API Reference, Architecture & Deployment Guide",
    "2.0",
    today
  );

  const sections: PDFSection[] = [
    {
      title: "System Architecture",
      content: [],
      subsections: [
        { title: "Technology Stack", content: [] },
        { title: "Component Overview", content: [] },
      ]
    },
    {
      title: "API Reference",
      content: [],
      subsections: [
        { title: "Authentication", content: [] },
        { title: "Cases API", content: [] },
        { title: "Users API", content: [] },
      ]
    },
    {
      title: "Database Schema",
      content: [],
      subsections: [
        { title: "Core Tables", content: [] },
        { title: "Relationships", content: [] },
      ]
    },
    {
      title: "Security Implementation",
      content: [],
      subsections: [
        { title: "Authentication Flow", content: [] },
        { title: "Encryption", content: [] },
        { title: "Multi-Tenancy", content: [] },
      ]
    },
    {
      title: "Deployment Guide",
      content: [],
      subsections: [
        { title: "Prerequisites", content: [] },
        { title: "Installation Steps", content: [] },
        { title: "Configuration", content: [] },
      ]
    },
  ];

  pdf.addTableOfContents(sections);

  pdf.startNewPage();
  pdf.addSection({
    title: "1. System Architecture",
    content: [
      "Averox Legal is built on a modern, scalable architecture designed for enterprise deployment."
    ],
    subsections: [
      {
        title: "1.1 Technology Stack",
        content: [
          "The system utilizes the following technologies:"
        ]
      }
    ]
  });

  pdf.addTable(
    ["Layer", "Technology", "Version"],
    [
      ["Frontend", "React with TypeScript", "18.x / 5.x"],
      ["Build Tool", "Vite", "5.x"],
      ["Styling", "TailwindCSS + Shadcn/UI", "3.x"],
      ["Backend", "Express.js", "4.x"],
      ["Database", "PostgreSQL with Drizzle ORM", "15+ / Latest"],
      ["Runtime", "Node.js", "20.x LTS"],
      ["State Management", "TanStack Query", "5.x"],
      ["Routing", "Wouter", "Latest"],
    ]
  );

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "1.2 Directory Structure",
        content: [
          "The codebase is organized as follows:"
        ]
      }
    ]
  });

  pdf.addCodeBlock(`project/
├── client/               # Frontend React application
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── pages/        # Route pages
│   │   ├── lib/          # Utilities and hooks
│   │   └── assets/       # Static assets
├── server/               # Backend Express server
│   ├── routes/           # API route handlers
│   ├── middleware/       # Auth, validation
│   ├── services/         # Business logic
│   └── utils/            # Helper functions
└── shared/               # Shared types and schemas`);

  pdf.startNewPage();
  pdf.addSection({
    title: "2. API Reference",
    content: [
      "All API endpoints are RESTful and return JSON responses."
    ],
    subsections: [
      {
        title: "2.1 Authentication",
        content: [
          "Session-based authentication using secure HTTP-only cookies."
        ]
      }
    ]
  });

  pdf.addCodeBlock(`POST /api/auth/login
Content-Type: application/json

Request:
{
  "username": "user@bank.com",
  "password": "securePassword123"
}

Response (200 OK):
{
  "user": {
    "id": "uuid",
    "username": "user@bank.com",
    "fullName": "John Doe",
    "role": { "name": "Officer", "level": 2 }
  },
  "permissions": ["cases:read", "cases:create", ...]
}`);

  pdf.addTable(
    ["Endpoint", "Method", "Description"],
    [
      ["/api/auth/login", "POST", "Authenticate user"],
      ["/api/auth/logout", "POST", "End user session"],
      ["/api/auth/me", "GET", "Get current user"],
      ["/api/auth/change-password", "POST", "Update password"],
    ]
  );

  pdf.startNewPage();
  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "2.2 Cases API",
        content: [
          "Manage litigation cases with full CRUD operations."
        ]
      }
    ]
  });

  pdf.addTable(
    ["Endpoint", "Method", "Description"],
    [
      ["/api/cases", "GET", "List all cases (paginated)"],
      ["/api/cases", "POST", "Create new case"],
      ["/api/cases/:id", "GET", "Get case details"],
      ["/api/cases/:id", "PUT", "Update case"],
      ["/api/cases/:id", "DELETE", "Delete case"],
      ["/api/cases/:id/hearings", "GET", "Get case hearings"],
      ["/api/cases/:id/documents", "GET", "Get case documents"],
    ]
  );

  pdf.addCodeBlock(`GET /api/cases?page=1&limit=20&status=active

Response:
{
  "data": [
    {
      "id": "uuid",
      "caseNumber": "BC/2024/001",
      "title": "Bank vs. Borrower",
      "courtType": "banking_court",
      "claimAmount": 5000000,
      "status": "active",
      ...
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150
  }
}`);

  pdf.startNewPage();
  pdf.addSection({
    title: "3. Database Schema",
    content: [
      "PostgreSQL database with Drizzle ORM for type-safe queries."
    ],
    subsections: [
      {
        title: "3.1 Core Tables",
        content: [
          "Primary data tables:"
        ]
      }
    ]
  });

  pdf.addTable(
    ["Table", "Description", "Key Fields"],
    [
      ["tenants", "Bank organizations", "id, name, settings"],
      ["users", "System users", "id, username, email, roleId"],
      ["roles", "User roles", "id, name, level, permissions"],
      ["cases", "Litigation cases", "id, caseNumber, tenantId"],
      ["hearings", "Court hearings", "id, caseId, date, outcome"],
      ["documents", "Case documents", "id, caseId, category"],
      ["lawyers", "Panel lawyers", "id, name, barNumber"],
      ["alerts", "Notifications", "id, type, priority, dueDate"],
    ]
  );

  pdf.addNote("All tables include tenantId for multi-tenant data isolation.", "info");

  pdf.startNewPage();
  pdf.addSection({
    title: "4. Security Implementation",
    content: [
      "Enterprise-grade security features protect sensitive legal data."
    ],
    subsections: [
      {
        title: "4.1 Document Encryption",
        content: [
          "Documents are encrypted using AES-256-GCM encryption:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Algorithm: AES-256-GCM (Galois/Counter Mode)",
    "Key Derivation: scrypt with unique salt per file",
    "IV: Random 12-byte initialization vector",
    "Authentication: Built-in with GCM mode",
    "Key Source: DOCUMENT_ENCRYPTION_KEY or SESSION_SECRET"
  ]);

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "4.2 Multi-Tenancy",
        content: [
          "Complete data isolation between bank organizations:",
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Session-based tenant identification",
    "All queries automatically filtered by tenantId",
    "Ownership verification on every request",
    "Cross-tenant access attempts return 403 Forbidden"
  ]);

  pdf.startNewPage();
  pdf.addSection({
    title: "5. Deployment Guide",
    content: [
      "Instructions for deploying Averox Legal in production environments."
    ],
    subsections: [
      {
        title: "5.1 Prerequisites",
        content: [
          "Ensure the following are installed:"
        ]
      }
    ]
  });

  pdf.addBulletList([
    "Node.js 20.x LTS or higher",
    "PostgreSQL 15 or higher",
    "SMTP server for email notifications",
    "SSL certificate for HTTPS",
    "Object storage bucket (GCS or S3-compatible)"
  ]);

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "5.2 Environment Variables",
        content: [
          "Configure the following environment variables:"
        ]
      }
    ]
  });

  pdf.addCodeBlock(`DATABASE_URL=postgresql://user:pass@host:5432/db
SESSION_SECRET=your-secure-secret-key
NODE_ENV=production
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=notifications@bank.com
SMTP_PASS=smtp-password
DOCUMENT_ENCRYPTION_KEY=32-byte-hex-key`);

  pdf.addSection({
    title: "",
    content: [],
    subsections: [
      {
        title: "5.3 Installation Steps",
        content: []
      }
    ]
  });

  pdf.addCodeBlock(`# Clone repository
git clone https://github.com/averox/averox-legal.git

# Install dependencies
npm install

# Run database migrations
npm run db:push

# Build for production
npm run build

# Start production server
npm start`);

  pdf.addNote("Contact support@averox.com for enterprise deployment assistance.", "info");

  pdf.save("Averox_Legal_Technical_Documentation.pdf");
}

export function generateAllDocsPDF() {
  generateUserGuidePDF();
  generateAdminGuidePDF();
  generateTechnicalDocsPDF();
}
