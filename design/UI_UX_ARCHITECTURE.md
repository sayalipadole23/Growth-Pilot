# GROWTHPILOT – UI/UX Design System, Wireframes & Screen Navigation

> **Tagline:** *"Organize Smarter. Work Better. Grow Faster."*  
> **Design Philosophy:** Enterprise SaaS workspace clarity combining deep navy structure, electric blue action hierarchy, violet intelligence accents, Bootstrap 5 responsive grids, and full Light/Dark mode parity.

---

## 1. Brand Identity & Design Tokens

### Color Palette
| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--gp-navy` | `#0B1437` | `#0B1437` | Collapsible sidebar, login hero, brand anchor |
| `--gp-blue` | `#2563EB` | `#3B82F6` | Primary CTAs, active indicators, links |
| `--gp-violet` | `#7C3AED` | `#8B5CF6` | AI Support Assistant, key highlights, gradients |
| `--gp-bg` | `#F4F7FE` | `#070D24` | Application canvas background |
| `--gp-surface` | `#FFFFFF` | `#0F1836` | Cards, topbar, modals, tables |
| `--gp-surface-alt` | `#F8FAFC` | `#162044` | Dropzones, nested tiles, table headers |
| `--gp-border` | `#E2E8F0` | `#24315A` | Subtle card & row dividers |
| `--gp-emerald` | `#10B981` | `#34D399` | Completed projects, active API keys, success logs |
| `--gp-amber` | `#F59E0B` | `#FBBF24` | Pending items, warnings, rate-limited keys |
| `--gp-rose` | `#EF4444` | `#F87171` | Failed logins, security alerts, exhausted keys |

### Typography
- **UI Sans:** `Plus Jakarta Sans` (400, 500, 600, 700, 800)
- **Audit / Key / Code Mono:** `JetBrains Mono` (400, 500, 600)

---

## 2. Screen Navigation Flow (Role-Based)

```mermaid
flowchart LR
    Login["/login\nEmail, Password,\nRemember Me, Forgot Password"] -->|ADMIN JWT| AdminDash["/admin/dashboard\n8 KPIs, Analytics, Security Alerts"]
    Login -->|USER JWT| UserDash["/dashboard\nWelcome, My KPIs, Deadlines"]

    subgraph Admin["ADMIN Workspace Modules"]
      AdminDash --> RepoA["/repository\nGoogle Drive Tree"]
      AdminDash --> ClientsA["/clients\nClient Onboarding & CRM"]
      AdminDash --> MonthlyA["/monthly\n12-Month Workspace & Calendar"]
      AdminDash --> UploadsA["/admin/uploads\nAdmin Upload Manager"]
      AdminDash --> AuditA["/admin/security-audit\nSecurity & Audit Center"]
      AdminDash --> KeysA["/admin/api-keys\nAPI Key Manager & Failover"]
      AdminDash --> AIA["/ai-support\nGROWTHPILOT AI Support"]
      AdminDash --> NotifA["/notifications\nNotification Center"]
      AdminDash --> SetA["/settings\n9-Tab Admin Settings"]
    end

    subgraph User["USER Workspace Modules"]
      UserDash --> RepoU["/repository\nAssigned & Personal Projects"]
      UserDash --> ClientsU["/clients\nAssigned Client Requirements"]
      UserDash --> MonthlyU["/monthly\nMy Monthly Workspace"]
      UserDash --> AIU["/ai-support\nGROWTHPILOT AI Support"]
      UserDash --> NotifU["/notifications\nMy Notifications"]
      UserDash --> SetU["/settings\n5-Tab User Settings"]
    end

    Fab["Floating AI Support Widget\nContext-Aware Across All Screens"] -.-> AIA
    Fab -.-> AIU
```

---

## 3. Screen Wireframes (All Core Modules)

### Screen 1: Login & Recovery (`/login`)
```
+-----------------------------------------------------------------------+
|  [LEFT HERO - Navy->Violet Gradient]   |  [RIGHT CARD - White/Dark]   |
|  [Logo] GROWTHPILOT                    |  Sign in to GROWTHPILOT      |
|  "Organize Smarter. Work Better.       |  Email: [_________________]  |
|   Grow Faster."                        |  Password: [______________]  |
|                                        |  [x] Remember Me  Forgot?    |
|  * Role-Isolated Dashboards            |  [     Sign In ->       ]    |
|  * Google Drive Project Repository     |                              |
|  * Security Audit & API Failover       |  Demo Quick Fill:            |
|  * GROWTHPILOT AI Support              |  [Admin Demo]  [User Demo]   |
+-----------------------------------------------------------------------+
```

### Screen 2: Admin Dashboard (`/admin/dashboard`)
```
+--------+--------------------------------------------------------------+
| SIDEBAR| TOPBAR: [Search...] [Month/Year Filter] [Theme] [Bell] [Av]  |
| [Logo] +--------------------------------------------------------------+
| Dash   | [Users] [Active] [Projects] [Active] [Done] [Pend] [Cli][Fil]|
| Repo   +--------------------------------------------------------------+
| Clients| [Monthly Activity Analytics (Bar/Area)] | [Completion Pie]   |
| Monthly+--------------------------------------------------------------+
| Uploads| [User Activity Overview] | [Recent Login Activities]         |
| Audit  +--------------------------------------------------------------+
| APIKey | [Recent Uploaded Docs] | [Recent Clients] | [Security Alerts]|
| AI Sup +--------------------------------------------------------------+
| Config |                                              [AI FAB Button] |
+--------+--------------------------------------------------------------+
```

### Screen 3: User Dashboard (`/dashboard`)
```
+--------+--------------------------------------------------------------+
| SIDEBAR| TOPBAR: [Search...] [Theme] [Bell (Unread)] [User Avatar]    |
| MyDash +--------------------------------------------------------------+
| MyRepo | [Welcome Back Banner + Quick Actions: New Project / AI Help] |
| Client +--------------------------------------------------------------+
| Monthly| [My Projects] [Active] [Completed] [Pending Tasks]           |
| AI Sup +--------------------------------------------------------------+
| Notif  | [Monthly Work Summary Chart] | [Upcoming Project Deadlines]  |
| Config +--------------------------------------------------------------+
|        | [Recent Activities Feed]     | [Recent Accessible Documents] |
+--------+--------------------------------------------------------------+
```

### Screen 4: Google Drive-Style Project Repository (`/repository`)
```
+-----------------------------------------------------------------------+
| Root Tree Sidebar       | Breadcrumb: GROWTHPILOT > My Projects > P1  |
| > My Projects           | [+ New Folder] [Upload Files] [Sort/Filter] |
|   > Project 1           +---------------------------------------------+
|     - Source Code       | [Drag & Drop Zone: Drop files here...]      |
|     - Documentation     +---------------------------------------------+
|     - Screenshots       | [Subfolder Cards: Source Code, Docs, ...]   |
|     - Reports           +---------------------------------------------+
| > Admin Resources       | File Table: Name | Type | Size | Uploader | |
| > Client Workspace      | Date | Actions (Preview/Download/Rename/Del)|
| > Monthly Workspace     |                                             |
+-----------------------------------------------------------------------+
```

### Screen 5: Client Onboarding & Requirement Management (`/clients`)
```
+-----------------------------------------------------------------------+
| [+ Onboard Client]  [Search Client/Company]  [Status Filter: All v]   |
+-----------------------------------------------------------------------+
| Client List (Left)                | Selected Client Workspace (Right) |
| - Northstar [In Progress]         | Profile: Contact, Email, Budget,  |
| - Bloom & Co [Requirements Recv]  | Deadline, Tech Stack, Status [v]  |
| - Arc & Oak [Onboarding]          | Tabs: [Requirements] [Files/Media]|
|                                   |       [Meeting Notes] [History]   |
|                                   | Assigned Users: [Alex] [Maya] [+] |
+-----------------------------------------------------------------------+
```

### Screen 6: Monthly Workspace (`/monthly`)
```
+-----------------------------------------------------------------------+
| Year: [2026 v]  Month: [December v]  View: [Grid | Calendar] [+Record]|
+-----------------------------------------------------------------------+
| 12-Month Strip: [Jan][Feb][Mar]...[Nov][DEC *]                        |
+-----------------------------------------------------------------------+
| [Created: 4] [Completed: 2] [Client Acts: 5] [Files: 18] [Notes: 6]   |
+-----------------------------------------------------------------------+
| Calendar View / Monthly Activity Feed | Monthly Progress Recharts     |
+-----------------------------------------------------------------------+
```

### Screen 7: GROWTHPILOT AI Support Assistant (`/ai-support` + Floating Drawer)
```
+-----------------------------------------------------------------------+
| History Sidebar     | Header: GROWTHPILOT AI Support [Context: Repo]  |
| [+ New Ticket/Chat] |-------------------------------------------------|
| - Upload 413 Error  | Suggested: [Why is file upload failing?]         |
| - 401 Session Help  |            [Why can't I access a project?]      |
| - Client Permissions|-------------------------------------------------|
|                     | AI Bubble: Step-by-step fix...                  |
| [Clear] [Export]    | [Copy] [Helpful] [Not Helpful] [Report Issue]   |
|                     |-------------------------------------------------|
|                     | [Ask about GROWTHPILOT modules or errors...] -> |
+-----------------------------------------------------------------------+
```

### Screen 8: Security & Audit Center (`/admin/security-audit`)
```
+-----------------------------------------------------------------------+
| [Login Attempts][Success][Failed][Active Sessions][Logouts][Suspicious]|
+-----------------------------------------------------------------------+
| Filters: [User ID][Name][Activity Type][IP][Date Range][Status][CSV]  |
+-----------------------------------------------------------------------+
| Log ID  | User ID | Name | Role | Activity | IP | Device | Time | Stat|
| LOG-001 | USR-102 | Rahul| USER | LOGIN    | .. | Chrome | ...  | OK  |
| (Immutable server-side records; no edit/delete actions exposed)       |
+-----------------------------------------------------------------------+
```

### Screen 9: API Key Manager & Failover (`/admin/api-keys`)
```
+-----------------------------------------------------------------------+
| [+ Add Authorized API Key]   [Failover Policy: Priority Queue Active] |
+-----------------------------------------------------------------------+
| Provider | Label | Masked Key | Priority | Status | Last Used | Error |
| Gemini   | Primary | AIza****9F2A | #1  | ACTIVE | 2m ago    | None  |
| Gemini   | Backup1 | AIza****3K8Q | #2  | BACKUP | 1d ago    | None  |
| Actions: [Test Connection] [Activate/Pause] [Move Priority] [Remove]  |
+-----------------------------------------------------------------------+
| Failover & API Usage Activity History (Retry-After & Switch Events)   |
+-----------------------------------------------------------------------+
```

### Screen 10: Admin & User Settings (`/settings`)
- **Admin Tabs (9):** General, User Management, Security Settings, API Key Manager, File Storage, Notification Settings, Audit Log Config, Session Management, System Preferences.
- **User Tabs (5):** Personal Profile, Change Password, Notification Preferences, Theme Selection (Light/Dark), Session Management.
