# ScheduleWise cloud development

Start new work from mobile/schedulewise and target that branch for pull requests. Use a separate feature branch for each task. Check for existing work before switching branches.

Use Node 24 and npm 11. From the repository root run bash scripts/cloud-setup.sh with dependency downloads enabled. After edits run bash scripts/cloud-check.sh. Report which checks ran and any external services that were unavailable.

This is the multi-institution version. Install inside client and server only. Run npm --prefix client run dev and npm --prefix server start. The Express API listens on port 5001. VITE_API_BASE_URL overrides the default API URL including /api. VITE_DEMO_VIDEO_URL is optional. Only use a disposable PostgreSQL DATABASE_URL and a test JWT_SECRET. The check uses a dummy connection string without touching a database. Check master-admin and institution scoping when editing routes.

Keep secrets, uploads, database exports and personal data out of Git. Client environment variables are public. Do not deploy during routine development.
