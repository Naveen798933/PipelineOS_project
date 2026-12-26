# PipelineOS deployment
- Keep the read-only demo available at `/demo`. The authenticated CRM uses the existing Express/MongoDB backend and a same-origin API rewrite on Vercel.
- Render: configure `MONGODB_URI` (database-scoped readWrite user), two different cryptographically random JWT secrets, `FRONTEND_URL=https://pipeline-os-project-nu.vercel.app`, `ADMIN_SETUP_EMAIL` (your email), and a unique random `ADMIN_SETUP_TOKEN` of at least 32 characters. Do not commit credentials.
- Restrict Atlas IP access to the Render service's outbound CIDRs. Avoid global access.
- Open /signup with your exact owner email and setup token, choose your own password, then sign in. The setup code cannot create another owner once an Admin exists; remove it from Render after enrollment. Optional WORKSPACE_INVITE_CODE permits invited sales staff only; keep it unset for a private workspace. The invitation is authorization to join, not proof of email ownership.
- Password recovery only sends emails when RESEND_API_KEY and EMAIL_FROM (a verified sender) are configured. Otherwise the server explicitly reports that recovery is unavailable. No mock email links are logged.
- Verify /api/health, owner signup/login, dashboard, lead/customer/deal/task/meeting creation/update/deletion, authorization, and session refresh before labeling the site live.
- Never run the destructive sample seed on a live database. Use the read-only demo as portfolio sample data.
- Free Render and Atlas are suited to low-traffic demonstrations. Monitor connection counts, storage and latency before scaling.
- Run in backend: `npm ci && npm test`. In frontend: `npm ci && npm run build`.
