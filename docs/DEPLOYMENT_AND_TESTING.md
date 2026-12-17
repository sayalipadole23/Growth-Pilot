# GROWTHPILOT Testing & Deployment Guide

## 1. Automated Verification

Run the automated backend API & security integration test suite:
```bash
npm run test:server
```
This tests using an isolated in-memory MongoDB instance (`mongodb-memory-server`):
- Authentication, JWT + HTTP-only cookies, failed login logging, and RBAC `403` enforcement
- Project creation with 4 auto-subfolders + Multer file upload & permission-checked download
- Client onboarding, requirement creation, and custom `workDate` monthly organization
- AI Support Assistant troubleshooting, security guardrails, and scope guardrails
- Audit log immutability (`405` HTTP + Mongoose hook rejection) and CSV export
- API Key AES-256-GCM encryption, masked DTO output, and automatic failover on `429` quota exhaustion

Verify the React + Vite + Bootstrap 5 production bundle:
```bash
npm run build:client
```

---

## 2. Manual QA Checklist

- **Prototype Check**: Open `/prototype`, switch between Admin & User views, toggle Dark Mode, and test API failover simulation.
- **Role Isolation**: Log in as `rahul@growthpilot.io` (`User@123`) and verify Admin routes (`/admin/security-audit`, `/admin/api-keys`, `/admin/uploads`) redirect away and backend returns `403`.
- **Responsive Layout**: Verify collapsible sidebar on desktop and slide-over drawer on mobile (`< 992px`).
- **File Uploads**: Drag and drop files into Project Repository and verify preview modal + download.

---

## 3. Production Deployment Guide

### A. Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster and database user.
2. Copy the connection string into `MONGODB_URI`.

### B. Backend (Render / Railway / VPS)
1. Deploy the `server/` directory (`npm start` -> `node src/index.js`).
2. Configure environment variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<atlas-connection-string>`
   - `CLIENT_URL=https://your-frontend-domain.com`
   - `JWT_SECRET=<64-char-random-hex>`
   - `API_KEY_ENCRYPTION_SECRET=<64-char-random-hex>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (recommended for stateless cloud hosting)
3. Ensure reverse proxy forwards `X-Forwarded-For` (`trust proxy` is pre-enabled in `server/src/app.js`).

### C. Frontend (Vercel / Netlify)
1. Build `client/` (`npm run build` -> outputs `client/dist`).
2. Configure `/api/*` rewrite or `VITE_API_URL` proxy to your deployed backend URL.
