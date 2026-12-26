# Deployment Guide - PipelineOS Enterprise CRM

This document details the environment variables, builds, and settings needed to deploy PipelineOS in production.

---

## 1. Database: MongoDB Atlas Configuration

1. **Create Atlas Cluster**:
   - Create a free cluster on MongoDB Atlas.
   - Go to **Network Access** and whitelist the IP address of your API server (or select `0.0.0.0/0` to allow all endpoints).
   - Go to **Database Access** and create an access user with Read/Write privileges.
2. **Retrieve Connection String**:
   - Click **Connect** on your cluster panel.
   - Select **Drivers** and copy the URI (e.g. `mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority`).
   - Replace `<username>` and `<password>` with the database access credentials you created.

---

## 2. API Backend: Render Deployment

The repository includes a root `Dockerfile` for a Render Docker web service. Use the repository root as Docker build context and `./Dockerfile` as the Dockerfile path. Set the necessary environment variables below in the service dashboard before starting the backend. Production startup rejects missing or weak JWT secrets. No database credentials are included in the Docker image.

Alternatively, use the Node deployment settings below.

1. **Deploy Web Service**:
   - Log in to [Render](https://render.com) and create a new **Web Service**.
   - Connect your GitHub repository.
2. **Build Settings**:
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
3. **Environment Variables**:
   Add the following variables to the Render dashboard config:
   - `PORT`: `10000` (Render's default port)
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: *Your MongoDB Atlas connection URI*
   - `JWT_ACCESS_SECRET`: *A cryptographically strong random string (e.g. generated via `openssl rand -hex 64`)*
   - `JWT_REFRESH_SECRET`: *Another cryptographically strong random string*
   - `FRONTEND_URL`: *The Vercel URL of your frontend (e.g., `https://pipelineos.vercel.app`)*

---

## 3. Client Frontend: Vercel Deployment

1. **Deploy Project**:
   - Log in to [Vercel](https://vercel.com) and create a new project.
   - Connect your GitHub repository.
2. **Build Settings**:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **SPA Router Support**:
   Vercel requires a redirect rule to prevent "404 Not Found" errors when a user refreshes the page on any sub-route (like `/dashboard` or `/leads`). Create a `vercel.json` file inside the `frontend` folder:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
4. **API Base URL Configuration**:
   Update `frontend/src/services/api.ts` to set the `BACKEND_URL` from an environment variable:
   ```typescript
   const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
   ```
   *Note: We have hardcoded this default in development, but it will automatically use the VITE_API_URL environment variable if configured on Vercel!*
