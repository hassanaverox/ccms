# Averox Legal - Court Case Management System

## Overview
A comprehensive multi-tenant SaaS court case management system designed for Pakistani banks. The system enables banks to track and manage litigation across Banking Courts, High Courts, and the Supreme Court of Pakistan.

## Tech Stack
- **Frontend**: React 18 + TypeScript, Vite, TailwindCSS, Shadcn/UI
- **Backend**: Express.js + TypeScript
- **Database**: In-memory storage (MemStorage)
- **File Storage**: Replit Object Storage (Google Cloud Storage backend)
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts
- **Icons**: Lucide React
- **File Upload**: Uppy v5 with presigned URL flow

## Project Structure
```
├── client/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── ui/           # Shadcn components
│   │   │   ├── app-sidebar.tsx
│   │   │   ├── status-badge.tsx
│   │   │   ├── metric-card.tsx
│   │   │   ├── hearing-card.tsx
│   │   │   ├── document-card.tsx
│   │   │   └── ...
│   │   ├── pages/            # Route pages
│   │   │   ├── dashboard.tsx
│   │   │   ├── cases.tsx
│   │   │   ├── case-detail.tsx
│   │   │   ├── calendar.tsx
│   │   │   ├── documents.tsx
│   │   │   ├── alerts.tsx
│   │   │   ├── lawyers.tsx
│   │   │   └── settings.tsx
│   │   ├── lib/              # Utilities
│   │   │   ├── utils.ts      # Helper functions (formatPKR, formatDate, etc.)
│   │   │   ├── theme-provider.tsx
│   │   │   └── queryClient.ts
│   │   └── App.tsx           # Main app with routing
├── server/
│   ├── routes.ts             # API endpoints
│   ├── storage.ts            # In-memory data storage
│   └── index.ts              # Express server setup
├── shared/
│   └── schema.ts             # Data models and types
└── design_guidelines.md      # UI/UX guidelines
```

## Features
- **Multi-Tenancy**: Support for multiple bank organizations
- **Case Management**: Full CRUD for litigation cases with enhanced claim tracking
- **Collateral Tracking**: Track securities including property, vehicles, machinery, and government securities
- **Financial Tracking**: Comprehensive expense management, fee milestones, budget tracking, and recovery monitoring
- **Workflow Stages**: Case stage history with SLA tracking capability
- **Hearing Tracking**: Calendar view with hearing schedules and status management
- **Document Management**: Upload, categorize, and version documents
- **Alert System**: Hearing reminders and deadline notifications
- **Lawyer Management**: Track panel lawyers and fees
- **Pakistani Context**: PKR currency, Pakistani courts, cities, and names

## Enhanced Data Model (2026-01-20)
### New Enums
- `facilityTypeEnum`: term_loan, running_finance, overdraft, lc_import, lc_export, bank_guarantee, lease_finance, consumer_loan, agricultural_loan
- `collateralTypeEnum`: immovable_property, movable_property, vehicle, machinery, inventory, receivables, cash_margin, bank_guarantee, government_securities, shares
- `caseStageEnum`: filing, notice_issuance, appearance, written_statement, replication, admission_denial, evidence, arguments, reserved, judgment, decree, execution, appeal, closed
- `hearingStatusEnum`: scheduled, adjourned, completed, cancelled
- `expenseCategoryEnum`: court_fee, lawyer_fee, travel, process_service, valuation_report, publication, miscellaneous

### New Tables
- **collaterals**: Case securities with type, valuation, location tracking
- **caseExpenses**: Litigation expense tracking by category
- **feeMilestones**: Lawyer fee payment schedules
- **recoveries**: Amount recovery tracking with source information
- **caseStageHistory**: Workflow stage transitions with timestamps
- **caseReassignments**: Lawyer assignment history with reason tracking (2026-01-23)

## API Endpoints
### Core Endpoints
- `GET /api/dashboard/metrics` - Dashboard statistics
- `GET /api/cases` - List all cases (with filtering)
- `GET /api/cases/:id` - Get case details with parties, hearings, documents, notes, collaterals, expenses, recoveries
- `POST /api/cases` - Create new case
- `PATCH /api/cases/:id` - Update case
- `POST /api/cases/:id/notes` - Add note to case
- `GET /api/hearings` - List all hearings
- `POST /api/hearings` - Schedule new hearing
- `GET /api/documents` - List all documents
- `POST /api/documents` - Upload document
- `GET /api/alerts` - List alerts/reminders
- `PATCH /api/alerts/:id` - Mark alert read/dismissed
- `GET /api/lawyers` - List panel lawyers
- `POST /api/lawyers` - Add new lawyer
- `GET /api/tenants` - List all tenants

### Financial & Collateral Endpoints (New)
- `GET /api/cases/:caseId/collaterals` - List case collaterals
- `POST /api/cases/:caseId/collaterals` - Add collateral
- `PATCH /api/collaterals/:id` - Update collateral
- `DELETE /api/collaterals/:id` - Remove collateral
- `GET /api/cases/:caseId/expenses` - List case expenses
- `POST /api/cases/:caseId/expenses` - Add expense
- `PATCH /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Remove expense
- `GET /api/cases/:caseId/milestones` - List fee milestones
- `POST /api/cases/:caseId/milestones` - Add milestone
- `PATCH /api/milestones/:id` - Update milestone
- `GET /api/cases/:caseId/recoveries` - List recoveries
- `POST /api/cases/:caseId/recoveries` - Add recovery
- `PATCH /api/recoveries/:id` - Update recovery
- `GET /api/cases/:caseId/stage-history` - Get case stage history
- `POST /api/cases/:caseId/stage-history` - Record stage transition

### Case Reassignment Endpoints (2026-01-23)
- `GET /api/cases/:caseId/reassignments` - Get case reassignment history
- `POST /api/cases/:caseId/reassign` - Reassign case to new lawyer with reason

### RBAC Endpoints (2026-01-23)
#### Roles
- `GET /api/roles` - List all roles
- `GET /api/roles/:id` - Get role with permissions
- `POST /api/roles` - Create new role
- `PATCH /api/roles/:id` - Update role
- `DELETE /api/roles/:id` - Delete role (non-system roles only)
- `GET /api/roles/:id/permissions` - Get role's permissions
- `PUT /api/roles/:id/permissions` - Set role's permissions
- `GET /api/roles/:id/field-permissions` - Get role's field permissions
- `PUT /api/roles/:id/field-permissions` - Set role's field permissions

#### Departments
- `GET /api/departments` - List departments
- `GET /api/departments/:id` - Get department
- `POST /api/departments` - Create department
- `PATCH /api/departments/:id` - Update department
- `DELETE /api/departments/:id` - Delete department

#### Regions & Cities
- `GET /api/regions` - List regions
- `POST /api/regions` - Create region
- `PATCH /api/regions/:id` - Update region
- `DELETE /api/regions/:id` - Delete region
- `GET /api/cities` - List all cities with region info
- `GET /api/regions/:regionId/cities` - List cities in region
- `POST /api/cities` - Create city
- `PATCH /api/cities/:id` - Update city
- `DELETE /api/cities/:id` - Delete city

#### Users
- `GET /api/users` - List users with details
- `GET /api/users/:id` - Get user with full details
- `POST /api/users` - Create user
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `GET /api/users/:id/regions` - Get user's assigned regions
- `PUT /api/users/:id/regions` - Set user's assigned regions
- `GET /api/users/:id/cities` - Get user's assigned cities
- `PUT /api/users/:id/cities` - Set user's assigned cities
- `GET /api/users/:id/permissions` - Get user's effective permissions
- `GET /api/auth/me` - Get current authenticated user

## Enhanced Features (2026-01-23)
### Case Reassignment
- Reassign cases to different lawyers with mandatory reason selection
- Available reasons: Workload Balancing, Specialization Required, Conflict of Interest, Lawyer Unavailable, Client Request, Performance Issue, Case Escalation, Geographic Convenience, Other
- Full reassignment history tracked and displayed in case details

### Enhanced Case Search & Filtering
- Search by case number, title, judge name, lawyer name, account number
- Filter by: Status, Case Type, Court Type, Assigned Lawyer, City, Priority
- Dynamic city filter based on existing case data
- Active filter count badge and clear all filters option

### Role-Based Access Control (RBAC) (2026-01-23)
- **Users**: Full user management with role/department assignment
- **Roles**: 5 hierarchical system roles (super_admin=100, admin=80, manager=60, user=40, viewer=20)
- **Permissions**: 13 resources × 6 actions (create, read, update, delete, export, approve)
- **Departments**: Organizational units (Legal, Recovery, Credit, Compliance, Operations)
- **Regions & Cities**: Geographic access control (5 Pakistani provinces, 10+ cities)
- **Field-Level Visibility**: 3 levels (visible, masked, hidden) for sensitive fields
- **Sensitive Fields**: claimAmount, lawyerFee, lawyerFeePaid, sanctionedAmount, outstandingPrincipal, accountNumber
- **Super Admin Bypass**: Super Admin role always sees all fields (security by design) - field permissions apply to other roles

### Lawyer Onboarding & Approval Workflow (2026-01-23)
- **Enhanced Lawyer Schema**: 20+ fields including status, region, CNIC, reference info, expertise, delisting tracking
- **Lawyer Statuses**: pending (awaiting approval), active, inactive, delisted
- **Lawyer Regions**: central, north, south, head_office (Pakistani bank regions)
- **Configurable User-Based Approval Workflow**:
  - Select specific approving users from dropdown during lawyer creation
  - Default 3 approval steps (Regional Head, Legal Head, Compliance Head) - fully customizable
  - Add/remove approval steps dynamically with custom labels
  - Sequential approval flow: Step 1 must approve before Step 2 can act
  - Each approver sees pending approvals in their "Pending Approvals" page
  - Workflow auto-updates lawyer status to 'active' when all approvals complete
  - Status set to 'inactive' if any approval is rejected
- **My Pending Approvals Page** (`/pending-approvals`):
  - Each user sees only approvals assigned to them that are ready for action
  - Approve/Reject with optional remarks
  - Shows lawyer details (name, firm, region, specialization)
- **Delisting Capability**: Delist active lawyers with reason selection and remarks tracking
  - Delisting reasons: performance_issues, compliance_violation, conflict_of_interest, fee_disputes, unavailability, misconduct, client_request, voluntary_exit, other
- **Lawyer Documents**: Upload documents during onboarding (cnic_copy, bar_council_certificate, degree, experience_letter, reference_letter, other)
- **UI Features**:
  - Enhanced onboarding form with approval chain configuration section
  - Status and region filters on lawyers page
  - Lawyer profile view with tabs (Details, Approval Status, Documents)
  - Sequential approval display with step numbers and waiting states
  - Delisting dialog with reason selection

#### Lawyer Endpoints
- `GET /api/lawyers` - List lawyers with approvals and documents
- `POST /api/lawyers` - Create new lawyer with optional approvalChain configuration
- `PATCH /api/lawyers/:id` - Update lawyer
- `POST /api/lawyers/:id/delist` - Delist a lawyer with reason
- `GET /api/lawyers/:id/approvals` - Get approval workflow status
- `POST /api/lawyers/:id/approvals` - Submit approval decision
- `GET /api/lawyers/:id/documents` - Get lawyer documents
- `POST /api/lawyers/:id/documents` - Upload lawyer document
- `GET /api/users/:userId/pending-approvals` - Get pending approvals for a specific user

### Admin Settings Page
- Navigate to `/admin-settings` from sidebar
- 4 tabs: Users, Roles & Permissions, Departments, Regions & Cities
- Full CRUD operations for all RBAC entities
- Field permissions configuration per role
- Region/city assignment for users

### Document Management with Object Storage
- **File Upload Flow**: Two-step presigned URL upload
  1. POST /api/uploads/request-url with file metadata (name, size, contentType)
  2. PUT directly to presigned URL with file binary
- **File Serving**: GET /objects/uploads/:objectId serves files from storage
- **Document Records**: Store filePath (object path), fileName, fileSize, fileType in database
- **UI Features**: Click-to-upload area, progress indicator, view/download functionality

## CRUD Implementation
All pages use TanStack Query for data fetching with useMutation for create/update operations:
- **Lawyers**: Create lawyers via dialog with configurable approval chain
- **Documents**: Upload actual files to cloud storage with case selection
- **Case Notes**: Add notes from case detail page
- **Alerts**: Mark as read/dismissed via mutations
All mutations invalidate relevant query cache and show toast notifications for success/error

## Running the Project
The application runs on port 5000. Use `npm run dev` to start.

## Design System
- **Primary Color**: Teal/Green (HSL 155 65% 28%)
- **Theme**: Light and dark mode support
- **Font**: Roboto (primary), Roboto Mono (case numbers)
- **Border Radius**: Small (rounded-md)

## User Preferences
- Pakistani date format: DD/MM/YYYY
- Currency: PKR with comma separators
- Courts: Banking Courts, High Courts (LHC, SHC, IHC, PHC, BHC), Supreme Court, Civil Courts
- Court city: Free text entry (not restricted to predefined list)
