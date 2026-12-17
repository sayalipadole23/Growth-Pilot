# GROWTHPILOT
**Smart Project Management, Client Collaboration & Secure Workspace Platform**  
> *"Organize Smarter. Work Better. Grow Faster."*

GROWTHPILOT is a full-stack MERN + Bootstrap 5 enterprise SaaS workspace where Admins and Users manage projects in a Google Drive-style repository, onboard clients and track requirements, organize records across a 12-month calendar workspace, monitor immutable security audit logs, manage encrypted Gemini/LLM API keys with automatic failover, and resolve platform issues with the integrated GROWTHPILOT AI Support Assistant.

---

## Core Modules & Features

1. **Role-Based Authentication & Session Security**
   - JWT + HTTP-only cookies (`gp_token`) + `bcryptjs` hashing + `helmet` + `express-rate-limit` + `express-validator`.
   - Separate **ADMIN** and **USER** experiences, Remember Me, Forgot/Reset Password, account lockout, and active session revocation.
2. **Role-Isolated Dashboards**
   - **Admin Dashboard**: 8 KPIs, Date/Month/Year filters, Recharts Monthly Activity & Completion charts, User Activity, Recent Logins, Recently Uploaded Documents, Recent Clients, System Security Alerts.
   - **User Dashboard**: Welcome banner, My Total/Active/Completed Projects, Pending Tasks, Monthly Work Summary, Project Deadlines, Recent Activities & Documents, Notifications.
3. **Google Drive-Style Project Repository**
   - 4 structured root trees: `My Projects` (auto-creating `Source Code`, `Documentation`, `Screenshots`, `Reports`), `Admin Resources`, `Client Workspace`, and `Monthly Workspace`.
   - Drag-and-drop multi-file uploads, create/rename/delete folders & files, preview modal, download, search, filter, and sort.
4. **Client Onboarding & Requirement Management**
   - Full client intake profile, status workflow (`New`, `Onboarding`, `Requirements Received`, `In Progress`, `Under Review`, `Completed`), requirements tracker, reference docs/images/videos upload, meeting notes, user assignments, and client history.
5. **Monthly Workspace**
   - 12-month workspace tabs (`January`–`December`), custom `workDate` automatic filing, Calendar View, Monthly Progress charts, and PDF / Excel report exports.
6. **GROWTHPILOT AI Support Assistant**
   - Dedicated application-only technical support chatbot (floating widget + full `/ai-support` page) powered by configurable Gemini/LLM APIs with grounded troubleshooting fallback, chat history, feedback, and escalation to Admin.
   - Strictly rejects off-topic content generation and sensitive secret/data requests.
7. **Security & Audit Center (Admin Only)**
   - Immutable `auditLogs` (`LOG-...`, `USR-...`), IP extraction (`trust proxy`), Device/Browser telemetry, suspicious login detection, filtering, pagination, and CSV export.
8. **API Key Manager & Automatic Failover (Admin Only)**
   - AES-256-GCM encrypted key storage, masked display (`AIza****1234`), priority queue, connection testing, automatic switching on quota/rate-limit (`429` / `RESOURCE_EXHAUSTED`), `Retry-After` cooldowns, usage logs, and Admin alerts.
9. **Admin Upload Management, Notifications & Role-Separated Settings**
   - 9 Admin Settings tabs (including User Management CRUD) and 5 User Settings tabs (including Light/Dark theme).

---

## UI/UX Design, Wireframes & Clickable Prototype

- **Design Blueprint & Screen Navigation**: [`design/UI_UX_ARCHITECTURE.md`](./design/UI_UX_ARCHITECTURE.md)
- **Editable Excalidraw Wireframes**: [`design/growthpilot-wireframes.excalidraw`](./design/growthpilot-wireframes.excalidraw)
- **Interactive Clickable Prototype**: Start the client and open `http://localhost:5173/prototype` to switch between Admin & User views, test Light/Dark mode, and click through all 12+ screens.

---

## Local Setup & Running

1. **Configure Environment**
   ```bash
   cp server/.env.example server/.env
   ```
   Set `JWT_SECRET`, `API_KEY_ENCRYPTION_SECRET`, and `MONGODB_URI` (if MongoDB is not running locally on `27017`, the server automatically starts a persistent embedded MongoDB in `server/.mongodb-data`).

2. **Install Dependencies**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

3. **Seed Demo Data**
   ```bash
   npm run seed
   ```
   **Demo Credentials:**
   - **Admin:** `admin@growthpilot.io` / `Admin@123`
   - **User:** `rahul@growthpilot.io` / `User@123`

4. **Start Development Servers (Both Backend & Frontend Together)**
   ```bash
   npm run dev
   ```
   Or start them separately:
   ```bash
   # Terminal 1 – Backend API (http://localhost:5000)
   npm run dev:server

   # Terminal 2 – React + Vite Frontend (http://localhost:5173)
   npm run dev:client
   ```

5. **Run Automated Tests & Production Build**
   ```bash
   npm run test:server
   npm run build:client
   ```

---

## Documentation Index

- [REST API Documentation](./docs/API_DOCUMENTATION.md)
- [Testing & Deployment Guide](./docs/DEPLOYMENT_AND_TESTING.md)
- [UI/UX Architecture & Wireframes](./design/UI_UX_ARCHITECTURE.md)
