# Averox Legal - Court Case Management System

## Overview
A comprehensive multi-tenant SaaS court case management system designed for Pakistani banks. The system enables banks to track and manage litigation across Banking Courts, High Courts, and the Supreme Court of Pakistan.

## Tech Stack
- **Frontend**: React 18 + TypeScript, Vite, TailwindCSS, Shadcn/UI
- **Backend**: Express.js + TypeScript
- **Database**: In-memory storage (MemStorage)
- **State Management**: TanStack Query v5
- **Routing**: Wouter
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts
- **Icons**: Lucide React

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

## CRUD Implementation
All pages use TanStack Query for data fetching with useMutation for create/update operations:
- **Lawyers**: Create lawyers via dialog with form validation
- **Documents**: Upload documents with case selection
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
