# Design Guidelines: Averox Court Case Management System

## Design Approach: Material Design System

**Rationale:** This is an information-dense, utility-focused legal case management platform requiring clear data hierarchy, efficient workflows, and multi-tenant capabilities. Material Design provides the necessary structure for complex data tables, forms, and document management while maintaining a clean, professional aesthetic.

**Key Principles:**
- Clarity and efficiency for legal professionals managing multiple cases
- Hierarchical information display for complex case data
- Scannable layouts optimized for rapid information retrieval
- Professional, trustworthy interface appropriate for banking/legal sector

## Typography

**Font Stack:** Google Fonts - Roboto (primary), Roboto Mono (case numbers/data)

**Hierarchy:**
- Page Titles: 2xl/3xl, font-semibold
- Section Headers: xl, font-semibold
- Card Titles: lg, font-medium
- Body Text: base, font-normal
- Data Labels: sm, font-medium, uppercase tracking
- Table Content: sm, font-normal
- Case Numbers/IDs: Roboto Mono, sm

## Layout System

**Spacing Units:** Tailwind units of 2, 4, 6, and 8 for consistent rhythm (p-4, gap-6, mt-8, etc.)

**Grid Structure:**
- Dashboard: 12-column grid with sidebar (16rem fixed width)
- Content Area: max-w-7xl with responsive padding
- Cards: Consistent p-6 internal padding
- Tables: Full-width within container, responsive horizontal scroll on mobile

## Component Library

### Navigation
**Sidebar Navigation (Multi-tenant):**
- Fixed left sidebar with tenant switcher at top
- Hierarchical menu: Dashboard, Cases, Calendar, Documents, Reports, Settings
- Active state indicators with subtle background treatment
- Collapsible on mobile (hamburger menu)

**Top Bar:**
- Search bar (global case search)
- Notification bell with badge counter for hearing alerts
- User profile dropdown with tenant context
- Quick actions: Add New Case, Upload Document

### Core Components

**Case Dashboard Cards:**
- Grid layout: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- Metric cards showing: Total Cases, Pending Hearings, Upcoming This Week, Critical Alerts
- Each card: icon, number (2xl), label, trend indicator

**Case List Table:**
- Sortable columns: Case Number, Title, Court Name, Judge, Status, Next Hearing, Priority
- Row actions: View, Edit, Documents, History
- Status badges with clear visual distinction
- Pagination controls at bottom
- Filters sidebar: Court Type (Lower Banking, High Court, Supreme Court), Status, Date Range, City

**Case Detail Layout:**
- Two-column layout on desktop (8-4 split)
- Main Column: Case Overview, Timeline, Hearing History, Notes
- Sidebar: Quick Stats, Key Parties, Documents, Related Cases
- Tabbed sections: Overview, Hearings, Documents, Financials, History

**Hearing Management:**
- Calendar view (month/week/day) with color-coded hearing types
- Hearing cards: Date/Time, Court, Judge, Case Title, Lawyer, Preparation Status
- Reminder indicators and alert badges
- Quick actions: Reschedule, Add Notes, Upload Documents

**Document Management:**
- Card-based document library with thumbnail previews
- Categorized folders: Pleadings, Evidence, Orders, Correspondence
- Upload zone with drag-and-drop
- Document cards: Preview, Title, Date, File Size, Actions (Download, Share, Delete)
- Version history for amended documents
- Tag system for organization

**Forms:**
- Single-column layout with max-w-2xl for optimal readability
- Field groups with subtle background separation
- Required field indicators (*)
- Inline validation messages
- Pakistani context: Court dropdowns (Lahore High Court, Karachi Banking Court, etc.), Currency (PKR), City selectors

### Data Display

**Status Indicators:**
- Badge components for case status (Filed, In Progress, Adjourned, Decided, Appeal)
- Color-coded priorities (High, Medium, Low) using background opacity
- Timeline component for case progression

**Financial Tracking:**
- Lawyer fee cards with payment status
- Court fee tracker
- Expense breakdown table
- Total litigation cost summary

### Alerts & Notifications

**Notification Center:**
- Dropdown panel from top bar
- Categorized: Hearing Reminders (24hrs, 7 days), Document Updates, Status Changes
- Action buttons within notifications
- Mark as read functionality

**Alert Cards (Dashboard):**
- Urgent hearings (within 48 hours) - elevated card with subtle warning treatment
- Pending actions required
- Document deadlines

## Responsive Strategy

**Desktop (lg:):** Full sidebar, multi-column layouts, expanded tables
**Tablet (md:):** Collapsible sidebar, 2-column grids, horizontal scroll tables
**Mobile (base):** Hidden sidebar (hamburger), single column, card-based case lists, simplified navigation

## Interaction Patterns

**Minimal Animations:**
- Sidebar collapse/expand transition
- Modal fade-in/out
- Dropdown menus smooth reveal
- NO decorative or scroll animations

**Loading States:**
- Skeleton screens for tables and card grids
- Progress indicators for document uploads
- Inline spinners for action buttons

## Multi-Tenancy Features

**Tenant Switcher:**
- Dropdown in sidebar header showing current bank name
- Quick switch between authorized tenant accounts
- Visual confirmation of active tenant context

**Tenant-Specific Branding:**
- Tenant logo display in sidebar
- Configurable accent treatments (applied by theme system, not hardcoded colors)

## Pakistani Context Elements

**Court Hierarchy:**
- Clear categorization: Banking Courts (Lahore, Karachi, Islamabad), High Courts (LHC, SHC, IHC, PHC, BHC), Supreme Court of Pakistan
- City dropdowns: Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta

**Names & Data:**
- All sample data uses Pakistani names for judges, lawyers, parties
- Currency formatting: PKR with proper comma separation
- Date format: DD/MM/YYYY (Pakistani standard)

## Critical Features Implementation

- **Global Search:** Prominent search bar in top navigation, searches across case numbers, titles, parties
- **Quick Actions:** Floating action button on mobile, toolbar on desktop for common tasks
- **Document Versioning:** Clear version history with diff indicators
- **Audit Trail:** Comprehensive case history timeline with user attribution
- **Export Functionality:** PDF reports for cases, Excel export for case lists

This design creates a professional, efficient legal case management platform optimized for Pakistani banking litigation workflows while maintaining the clean, modern aesthetic required for the Averox brand.