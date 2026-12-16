# WorkSpace AI – Project, Client & Content Management Platform

A full-stack SaaS platform built with **React, Tailwind CSS, Recharts, Node.js, Express, MongoDB, Cloudinary, OpenAI (Text & Vision), and FFmpeg** for managing projects, clients, curated admin uploads, monthly reports, and AI-powered creative content generation.

## Features

- **Role-Based Authentication (Admin & User)** with JWT and bcrypt password hashing.
- **Main Dashboard** with KPI cards, monthly project statistics charts, status breakdown, and live activity feed.
- **My Projects & All Projects**: Automatic `Projects / <Year> / <Month> / <Project Folder>` organization, file uploads, preview modal, notes, and status tracking.
- **Admin Uploads**: `Admin Uploads / <Year> / <Month> / [Custom Folders]` with tagging, moving, searching, and granular file sharing with specific users.
- **Client Onboarding & CRM**: Client registration with automatic creation of 6 subfolders (`Client Details`, `Requirements`, `Reference Files`, `Project Files`, `Final Deliverables`, `Feedback`), requirement tracker, communication logs, and revision feedback.
- **Creative AI Assistant**: Real OpenAI API integration for topic/keyword strategy + FFmpeg video frame extraction sent to OpenAI Vision for video analysis, with chat history, copy, regenerate, and save-to-project/client.
- **Monthly Reports**: Year & month filters, user-wise completion tables, charts, and downloadable **PDF** and **Excel** exports.
- **Global Search & Notifications**: Search across projects, clients, files, folders, and AI keywords; real-time notification bell and admin announcements.

## Environment Setup

1. Copy `server/.env.example` to `server/.env` and configure your credentials:
   - `MONGODB_URI`: Your MongoDB connection string (local or MongoDB Atlas)
   - `JWT_SECRET`: Secret key for signing JWT tokens
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary cloud storage credentials (falls back to persistent disk storage in `server/uploads/` if left blank)
   - `OPENAI_API_KEY`: Your OpenAI API key for Creative AI Assistant and Vision Video Analysis

2. Install dependencies:
   ```bash
   cd client && npm install
   cd ../server && npm install
   ```

3. Seed demo data (creates Admin & User demo accounts, sample projects, client folders, and notifications):
   ```bash
   npm run seed
   ```

   Demo credentials created by `seedData.js`:
   - **Admin**: `admin@workspaceai.com` / `Admin@123`
   - **User**: `alex@workspaceai.com` / `User@123`

4. Start development servers:
   ```bash
   # Terminal 1 (Backend on http://localhost:5000)
   npm run dev:server

   # Terminal 2 (Frontend on http://localhost:5173)
   npm run dev:client
   ```

5. Run automated backend integration tests:
   ```bash
   npm run test:server
   ```
