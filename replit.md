# Averox Legal - Court Case Management System

## Overview
Averox Legal is a comprehensive multi-tenant SaaS court case management system tailored for Pakistani banks. Its primary purpose is to enable financial institutions to efficiently track and manage litigation cases across various Pakistani judicial tiers, including Banking Courts, High Courts, and the Supreme Court. The system aims to streamline legal operations, enhance financial tracking for litigation, and provide robust document management and workflow capabilities specifically designed for the Pakistani legal context. Key capabilities include multi-tenancy, full CRUD for cases with enhanced financial and collateral tracking, hearing management, document handling, alerts, lawyer management, and a comprehensive Role-Based Access Control (RBAC) system.

## User Preferences
- Pakistani date format: DD/MM/YYYY
- Currency: PKR with comma separators
- Courts: Banking Courts, High Courts (LHC, SHC, IHC, PHC, BHC), Supreme Court, Civil Courts
- Court city: Free text entry (not restricted to predefined list)

## System Architecture
The application is built with a client-server architecture. The frontend is developed using React 18 with TypeScript, Vite, TailwindCSS, and Shadcn/UI, focusing on a modern, responsive user interface. State management is handled by TanStack Query v5, and Wouter is used for routing. Forms are managed with React Hook Form and Zod for validation. The backend is an Express.js server developed in TypeScript. Data is stored in an in-memory solution (MemStorage) for this project.

**Key Architectural Decisions & Features:**
-   **Multi-Tenancy**: The system supports multiple bank organizations with strict data isolation. Every API route uses session-based tenant identification (`requireTenantId()`) and ownership verification via helper functions (`verifyCaseOwnership`, `verifyLawyerOwnership`, `verifyAlertOwnership`, `verifyRoleOwnership`, `verifyDepartmentOwnership`, `verifyRegionOwnership`, `verifyCityOwnership`, `verifyUserOwnership`, `verifyCollateralOwnership`, `verifyExpenseOwnership`, `verifyMilestoneOwnership`, `verifyRecoveryOwnership`). Unauthenticated requests return 401, and cross-tenant access attempts return 403.
-   **Case Management**: Comprehensive CRUD operations for litigation cases, including detailed claim tracking, collateral management (property, vehicles, securities), and financial tracking (expenses, fee milestones, recoveries).
-   **Workflow & Tracking**: Cases progress through defined stages (e.g., filing, evidence, judgment) with history tracking. Hearings are managed via a calendar view, and an alert system provides reminders and notifications.
-   **Document Management**: Allows upload, categorization, and versioning of documents with optional compression and encryption. When compression or encryption is enabled, files are processed server-side via `/api/uploads/process` before being stored in object storage. When neither is enabled, direct presigned URL uploads are used.
-   **Storage Settings**: Admin-configurable options accessible via Admin Settings → Storage tab:
    - Document compression (enable/disable, quality 20-100%) - uses Sharp for images (JPEG/PNG/WebP) and PDF-lib for PDFs
    - Document encryption (enable/disable) - uses AES-256-GCM with per-file salt and secure key derivation via scrypt
    - Maximum upload size limits
    - Settings are enforced server-side for security (client cannot bypass)
-   **Document Encryption**: When enabled, documents are encrypted with AES-256-GCM encryption using a unique salt per file. Encryption key is derived from `DOCUMENT_ENCRYPTION_KEY` or `SESSION_SECRET` environment variable. Encrypted files are automatically decrypted when downloaded via `/objects/uploads/:objectId`.
-   **Lawyer Management**: Functionality to track panel lawyers, including their fees, and an onboarding and approval workflow with configurable, sequential approval steps and delisting capabilities.
-   **Role-Based Access Control (RBAC)**: A granular access control system providing user, role, department, region, and city management. It includes 5 hierarchical system roles, permissions across 13 resources and 6 actions, and field-level visibility controls for sensitive data, with a super_admin bypass for full access.
-   **Enhanced Search & Filtering**: Advanced search capabilities by case number, title, judge, lawyer, and account number, with dynamic filtering options based on various case attributes.
-   **Email Service**: Integrated email notifications for various system events, including password resets and user/lawyer approval workflows, leveraging Nodemailer with configurable SMTP settings.
-   **Security Management (Super Admin)**: Comprehensive security administration accessible via Admin Settings → Security:
    - **Security Dashboard**: Real-time metrics for security events, failed logins, active lockouts, sessions
    - **Audit Logs**: Complete audit trail with filtering and export capabilities
    - **Security Events**: Track and acknowledge security-related events
    - **Security Policies**: Configurable password policies, lockout settings, session management, MFA requirements
    - **Segregation of Duties (SoD)**: Create and manage SoD rules to prevent conflicting permissions
    - **Session Management**: View and terminate active user sessions
    - **Account Lockouts**: View and unlock locked accounts
    - **SIEM Integration**: Configure webhooks to forward security events to external SIEM solutions
-   **SIEM Integration**: Enterprise-grade integration with Security Information and Event Management systems:
    - **Webhook Configuration**: Create webhooks with custom authentication (Bearer, Basic, API Key)
    - **Export Formats**: JSON, CEF (Common Event Format), Syslog (RFC 5424)
    - **Severity Filtering**: Filter events by severity level before forwarding
    - **Webhook Testing**: Test connectivity to SIEM endpoints
    - **Delivery Tracking**: Monitor webhook delivery status and failures
-   **Case Drafting System**: Enterprise-grade document drafting with collaboration and workflow:
    - **Advanced Rich Text Editor**: TipTap-based Word-like editor with comprehensive formatting:
      - Font family selector (Inter, Arial, Times New Roman, Georgia, Courier New, Verdana, Roboto)
      - Font size selector (10px to 48px)
      - Heading levels (H1, H2, H3, Normal Text)
      - Text formatting (Bold, Italic, Underline, Strikethrough, Subscript, Superscript)
      - Text color picker (13 colors) and highlight color picker (8 colors)
      - Lists (bullet and numbered), blockquotes, and inline code
      - Text alignment (left, center, right, justify)
      - Link insertion and table insertion
      - Undo/Redo functionality
      - Zoom controls (in/out/reset, 50%-200%)
    - **Document Export**: Export documents with formatting preserved:
      - Export to Word (.docx) with headings, bold, italic, lists, and alignment
      - Export to PDF with visual layout
      - Print functionality
    - **Collaboration Panel**: Always-visible sidebar showing:
      - Team members with permission badges (Edit, Approve, Sign)
      - Approval status with dates
      - Signature progress tracking
      - Comments preview with quick access to full comments
    - **Version Control**: Automatic version history with ability to view and restore previous versions
    - **Threaded Comments**: Comments with threading support for collaborative review
    - **Approval Workflow**: Submit drafts for review with sequential approval process (submit→under_review→approved/rejected)
    - **Status Tracking**: Draft statuses include draft, submitted, under_review, approved, rejected, signed, finalized
-   **Built-in eSigning Solution**: Native electronic signature capabilities (NOT third-party integration):
    - **Signature Types**: Drawn (signature pad), typed (text-based), uploaded (image)
    - **Digital Certificates**: Support for X.509 certificates with validity tracking
    - **Certificate Validation**: Signatures validate certificate is active and within valid dates
    - **Certificate Management**: Super admin can manage signing certificates (Admin Settings → Digital Certificates)
    - **Multi-tenant Support**: Certificates are tenant-scoped for data isolation

**UI/UX Design:**
-   **Color Scheme**: Primary colors are based on Teal/Green (HSL 155 65% 28%).
-   **Theming**: Supports both light and dark modes.
-   **Typography**: Uses Roboto as the primary font and Roboto Mono for case numbers.
-   **Components**: Leverages Shadcn/UI for a consistent and modern component library with small border radii (`rounded-md`).

## Project Structure

The codebase is organized into modular components with comprehensive developer documentation:

### Server Structure (`server/`)
```
server/
├── index.ts                 # Express server entry point
├── db.ts                    # Database connection
├── dbStorage.ts             # Database storage implementation
├── storage.ts               # Storage interface definition
├── middleware/
│   └── auth.ts              # Authentication/authorization helpers
├── routes/
│   ├── index.ts             # Route aggregator
│   ├── authRoutes.ts        # Login, logout, registration
│   ├── caseRoutes.ts        # Case CRUD, hearings, parties, notes
│   ├── lawyerRoutes.ts      # Lawyer onboarding and approvals
│   ├── documentRoutes.ts    # Document upload/download
│   ├── alertRoutes.ts       # Notifications and reminders
│   ├── financialRoutes.ts   # Collaterals, expenses, milestones, recoveries
│   ├── adminRoutes.ts       # RBAC, users, departments, regions
│   ├── dashboardRoutes.ts   # Metrics and search
│   ├── emailRoutes.ts       # SMTP testing
│   ├── securityRoutes.ts    # Audit logs, MFA, security policies
│   ├── draftRoutes.ts       # Case drafts CRUD, versions, comments, workflow, signatures
│   └── certificateRoutes.ts # Digital certificate management (super admin)
├── services/
│   ├── auditService.ts      # Audit logging
│   ├── mfaService.ts        # Multi-factor authentication
│   ├── securityPolicyService.ts  # Security policy management
│   └── sessionService.ts    # Session management
├── object_storage/
│   ├── index.ts             # Object storage exports
│   ├── objectStorage.ts     # Storage client wrapper
│   ├── objectAcl.ts         # Access control policies
│   └── routes.ts            # Upload/download routes
└── utils/
    ├── documentProcessor.ts # Compression/encryption
    └── emailService.ts      # Email notifications
```

### Client Structure (`client/src/`)
```
client/src/
├── App.tsx                  # Main application entry
├── main.tsx                 # React root
├── pages/
│   ├── dashboard.tsx        # Main dashboard
│   ├── cases.tsx            # Case listing
│   ├── case-detail.tsx      # Case details view
│   ├── case-form.tsx        # Case create/edit
│   ├── calendar.tsx         # Hearing calendar
│   ├── documents.tsx        # Document management
│   ├── drafts.tsx           # Case drafts listing with filtering
│   ├── draft-editor.tsx     # Rich text editor with version history, comments, workflow
│   ├── alerts.tsx           # Notifications
│   ├── lawyers.tsx          # Lawyer management
│   ├── pending-approvals.tsx # Approval workflow
│   ├── settings.tsx         # User settings
│   ├── admin-settings.tsx   # Admin configuration (includes Digital Certificates tab)
│   ├── login.tsx            # Authentication
│   ├── reset-password.tsx   # Password recovery
│   └── training.tsx         # User training
├── components/
│   ├── app-sidebar.tsx      # Navigation sidebar
│   ├── ui/                  # Shadcn/UI components
│   └── ...                  # Feature components
└── lib/
    ├── queryClient.ts       # TanStack Query setup
    ├── utils.ts             # Utility functions
    ├── use-permissions.ts   # Permission hooks
    └── theme-provider.tsx   # Theme management
```

### Shared (`shared/`)
```
shared/
└── schema.ts                # Drizzle ORM schema definitions
```

## Branding
All source files include Averox Ltd copyright headers in the format:
```
/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 */
```

## External Dependencies
-   **Averox Object Storage**: Utilized for storing documents and files (Google Cloud Storage backend).
-   **Nodemailer**: For sending emails and handling SMTP communications.
-   **TanStack Query v5**: For data fetching, caching, and synchronization in the frontend.
-   **Wouter**: Frontend routing library.
-   **React Hook Form & Zod**: For form management and validation.
-   **Recharts**: For displaying charts and data visualizations.
-   **Lucide React**: For icons.
-   **Uppy v5**: File upload library, specifically for its presigned URL upload capabilities.
-   **TipTap**: Rich text editor framework for the case drafting system with extensions for formatting, lists, links, tables, and text alignment.