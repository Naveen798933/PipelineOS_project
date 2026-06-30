# PipelineOS — Production-Ready Enterprise CRM

PipelineOS is a premium full-stack Enterprise CRM system. It features JWT auth rotation with secure cookies, centralized Role-Based Access Control (RBAC), leads tracking, an interactive Kanban deals pipeline with HTML5 drag-and-drop, interactive reports/aggregations, Winston logging, and comprehensive database sanitization.

---

## Folder Directory Structure

The project is structured as a monorepo containing distinct, decoupled backend and frontend code bases:

```
/ (workspace root)
  ├── backend/                 # Node.js + Express + TypeScript API Server
  │   ├── package.json
  │   ├── tsconfig.json
  │   ├── .env.example
  │   ├── scripts/             # Data Seed script (seed.ts)
  │   └── src/
  │       ├── config/          # DB connections, Env configurations
  │       ├── models/          # Mongoose collections schemas
  │       ├── validators/      # Zod request validators
  │       ├── controllers/     # Controller handlers (slims triggers)
  │       ├── services/        # Centralized business logic
  │       ├── repositories/    # Database queries isolation layers
  │       ├── routes/          # Express paths mount points
  │       ├── middlewares/     # JWT Auth, RBAC, Rate Limits, Error Handlers
  │       └── utils/           # JWT cryptos, Winston loggers
  │
  └── frontend/                # React 18 + Vite + TypeScript Client App
      ├── package.json
      ├── vite.config.ts
      ├── tailwind.config.js
      └── src/
          ├── components/      # Auth guards, reusable stubs
          ├── contexts/        # Auth, Theme contexts
          ├── layouts/         # Dashboard wrapper (sidebar, search, alerts)
          ├── services/        # Axios clients, Interceptors
          ├── pages/           # Dashboard, Leads, Pipeline, Tasks, Calendar, Reports
          └── index.css        # Tailwind v4 directives, Outfit font rules
```

---

## Technical Stack & Architecture

### Backend: Node.js + Express + TypeScript
- **Repository-Service-Controller Pattern**: Isolates database lookups, business validations, and HTTP routing outputs into testable, modular layers.
- **Authentication**: Access tokens are kept in client-side memory, while refresh tokens are stored in secure, `httpOnly`, `sameSite: strict` cookies, preventing XSS-based session hijacking.
- **Silent Refresh & Token Rotation**: Exposing a `/refresh` path rotation. Every token refresh returns a new access/refresh pair, invalidating the old refresh token to block token replay attacks.
- **Database**: MongoDB using Mongoose. Utilizes `$text` query index maps on models for high-performance searches, completely eliminating slow, un-indexed regex scans.
- **Logging**: Morgan middleware hooked directly to Winston logger streams. Saves warnings and crash traces into structured JSON files (`logs/error.log` and `combined.log`).
- **Security**: Hardened via `helmet`, `cors`, NoSQL injection sanitizers (`express-mongo-sanitize`), and targeted client IP rate limiters (`express-rate-limit`).

### Frontend: React 18 + Vite + TypeScript
- **Tailwind CSS v4 Integration**: Uses CSS-only @theme declarations for Outfit google fonts, custom status badges, scrollbars, and premium dark/light glassmorphic card styles.
- **State Management**: Uses React Query (TanStack Query) for backend caching, lists paging, and mutation re-validation. Uses React Context for theme persistence and auth details.
- **Axios Token Interceptors**: Automatically captures failed requests returning `401 Unauthorized` states, calls token refresh rotation paths, and transparently replays the original requests.
- **Print Layout Style Sheets**: Utilizes CSS `@media print` rules on the Reports page to format data grids and charts, creating a clean PDF report layout.

---

## Local Development & Setup

### Prerequisites
- Node.js (v18 or higher recommended)
- MongoDB running locally (default: `mongodb://localhost:27017/pipelineos`)

---

### Step 1: Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Setup environment variables by copying `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Seed the database with 1,750+ realistic records (hashes are pre-computed for quick execution):
   ```bash
   npm run seed
   ```
5. Start the backend developer API server:
   ```bash
   npm run dev
   ```
   *The server runs on port 5000: http://localhost:5000*

---

### Step 2: Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React client app:
   ```bash
   npm run dev
   ```
   *The client app runs on port 5173: http://localhost:5173*

---

## Pre-seeded Credentials for Testing

You can use the following pre-seeded logins to test the platform. Passwords for all accounts are `Password123!`:

1. **System Administrator** (Role: `Admin`, unrestricted access):
   - Email: `admin@pipelineos.com`
2. **Sales Manager** (Role: `Manager`, full CRUD, no staff management):
   - Email: `manager@pipelineos.com`
3. **Executive Board** (Role: `Viewer`, read-only view, cannot mutate details):
   - Email: `viewer@pipelineos.com`
4. **Sales Reps** (Role: `Sales Executive`, views and edits only assigned tasks/deals/leads):
   - Email: `rep1@pipelineos.com`
   - Email: `rep2@pipelineos.com`
