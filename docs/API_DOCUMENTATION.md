# GROWTHPILOT REST API Documentation

Base URL: `/api`  
Authentication: HTTP-only cookie (`gp_token`) or `Authorization: Bearer <jwt>` header.

---

## 1. Health & Auth (`/api/health`, `/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | API health & service metadata |
| POST | `/api/auth/register` | Public | Register a new `USER` account |
| POST | `/api/auth/login` | Public | Authenticate user, issue JWT cookie, create `UserSession`, write `AuditLog` |
| POST | `/api/auth/logout` | Auth | Revoke current session, clear cookie, write `LOGOUT` audit log |
| POST | `/api/auth/forgot-password` | Public | Issue password reset token |
| POST | `/api/auth/reset-password` | Public | Reset password using token |
| GET | `/api/auth/me` | Auth | Get current authenticated profile |
| PUT | `/api/auth/profile` | Auth | Update personal profile, theme, and notification preferences |
| PUT | `/api/auth/change-password` | Auth | Change password after verifying current password |
| GET | `/api/auth/sessions` | Auth | List active/recent user sessions (`?all=true` for Admin) |
| DELETE | `/api/auth/sessions/:sessionId` | Auth | Revoke an active session |

## 2. User Management (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users/assignable` | Auth | Minimal list of active users for project/client assignment |
| GET | `/api/users` | Admin | Search & list all users |
| POST | `/api/users` | Admin | Create new `ADMIN` or `USER` account (audited) |
| PATCH | `/api/users/:id` | Admin | Update user role, status, or metadata (audited) |
| DELETE | `/api/users/:id` | Admin | Delete user account (cannot delete self; audited) |

## 3. Dashboards (`/api/dashboard`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/dashboard/admin` | Admin | 8 KPIs, monthly analytics, completion chart, recent logins, files, clients, alerts (`?year=&month=&startDate=&endDate=`) |
| GET | `/api/dashboard/user` | Auth | Personal KPIs, deadlines, pending tasks, monthly summary, recent activities & documents |

## 4. Projects & Repository (`/api/projects`, `/api/repository`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/projects` | Auth | List authorized projects (all for Admin; owned/member for User) |
| POST | `/api/projects` | Auth | Create project + 4 auto-subfolders (`Source Code`, `Documentation`, `Screenshots`, `Reports`) |
| PATCH | `/api/projects/:id` | Auth | Update project status, progress, deadline, or members |
| DELETE | `/api/projects/:id` | Owner/Admin | Delete project, folders, and files |
| GET | `/api/repository/browse` | Auth | Browse folders/files across `My Projects`, `Admin Resources`, `Client Workspace`, `Monthly Workspace` |
| POST | `/api/repository/folders` | Auth | Create folder/subfolder |
| PATCH | `/api/repository/folders/:id` | Owner/Admin | Rename folder |
| DELETE | `/api/repository/folders/:id` | Owner/Admin | Delete non-system folder |
| POST | `/api/repository/files/upload` | Auth | Multi-file upload (Multer) with custom `workDate` |
| PATCH | `/api/repository/files/:id` | Owner/Admin | Rename file |
| DELETE | `/api/repository/files/:id` | Owner/Admin | Delete file from storage & DB |
| GET | `/api/repository/files/:id/download` | Auth | Permission-checked file download (audited) |

## 5. Client Onboarding & Requirements (`/api/clients`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/clients` | Auth | List clients (all for Admin; assigned for User) |
| GET | `/api/clients/:id` | Assigned/Admin | Full client profile, requirements, files, notes, history |
| POST | `/api/clients` | Admin | Onboard new client, create Client Workspace folders & linked project |
| PATCH | `/api/clients/:id` | Assigned/Admin | Update client status, progress, budget, or assigned users |
| POST | `/api/clients/:id/requirements` | Assigned/Admin | Add client requirement |
| PATCH | `/api/clients/:id/requirements/:reqId` | Assigned/Admin | Update requirement status or priority |
| POST | `/api/clients/:id/notes` | Assigned/Admin | Record meeting note & auto-file into Monthly Workspace |
| POST | `/api/clients/:id/files` | Assigned/Admin | Upload reference files/images/videos/deliverables |

## 6. Monthly Workspace (`/api/monthly`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/monthly` | Auth | Get month-wise summary, created/completed projects, files, tasks, notes, calendar events, annual chart |
| POST | `/api/monthly/records` | Auth | Add monthly note/report/milestone filed automatically by `workDate` |
| POST | `/api/monthly/tasks` | Auth | Create monthly task/deadline |
| PATCH | `/api/monthly/tasks/:id` | Auth | Toggle/update task status |

## 7. Admin Uploads (`/api/admin-uploads`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/admin-uploads` | Auth | View shared/assigned Admin resources |
| POST | `/api/admin-uploads` | Admin | Upload multi-files with category, month, and user permissions |
| PATCH | `/api/admin-uploads/:id/permissions` | Admin | Update user access permissions |
| DELETE | `/api/admin-uploads/:id` | Admin | Delete Admin resource |

## 8. AI Support Assistant (`/api/ai`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/ai/conversations` | Auth | List user's support chat history |
| GET | `/api/ai/conversations/:id/messages` | Auth | Read conversation messages |
| POST | `/api/ai/chat` | Auth | Send troubleshooting prompt (uses API Key Failover + security/scope guardrails) |
| PATCH | `/api/ai/messages/:id/feedback` | Auth | Record `helpful` or `not_helpful` feedback |
| POST | `/api/ai/messages/:id/report` | Auth | Escalate unresolved issue to Admin notifications & audit log |
| DELETE | `/api/ai/conversations/:id` | Auth | Clear conversation |

## 9. Security & Audit Center (`/api/audit` – Admin Only)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/audit/summary` | Admin | Login attempts, success/failed counts, active sessions, logouts, suspicious count |
| GET | `/api/audit/logs` | Admin | Paginated, filterable audit logs (`userId`, `userName`, `activityType`, `ipAddress`, `status`, dates) |
| GET | `/api/audit/export/csv` | Admin | Export filtered audit logs as CSV |
| ALL | `/api/audit/logs/:id?` | Admin | Returns `405 Method Not Allowed` (enforces immutability) |

## 10. API Key Manager (`/api/api-keys` – Admin Only)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/api-keys` | Admin | List masked API keys & health metadata (never raw/encrypted keys) |
| GET | `/api/api-keys/usage-logs` | Admin | View API usage, rate-limit, and automatic failover switch history |
| POST | `/api/api-keys` | Admin | Encrypt (AES-256-GCM) and save authorized provider API key |
| PATCH | `/api/api-keys/:id` | Admin | Update label, priority, model, or active status |
| POST | `/api/api-keys/:id/test` | Admin | Live connection test against configured provider |
| POST | `/api/api-keys/:id/reset-cooldown` | Admin | Clear temporary rate-limit/exhausted cooldown |
| DELETE | `/api/api-keys/:id` | Admin | Remove API key configuration |

## 11. Notifications, Settings & Search
- `/api/notifications`: `GET /`, `PATCH /:id/read`, `PATCH /read-all`, `POST /announce` (Admin)
- `/api/settings`: `GET /`, `PUT /admin` (Admin)
- `/api/search`: `GET /?q=`
