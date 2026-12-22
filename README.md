# JobPilot

Centralized job scheduling and execution platform built with Node.js, TypeScript, Express, TypeORM, MySQL, node-cron, a separate worker process, Winston, Socket.IO and PM2.

## Included in this starter

- Admin/User authentication and role checks
- Admin-managed registered job templates (safe allow-list; no arbitrary uploaded code execution)
- User-created job instances with immutable names and configurable cron/input parameters
- MySQL-backed queue and execution history
- Per-job no-overlap protection: overlapping scheduled triggers are recorded as `SKIPPED`
- Worker process with retry attempts and recovery of stale `RUNNING` executions
- REST APIs and Socket.IO live events
- Winston file logging and persistent execution logs
- Audit trail for login and job/template actions
- Excel/CSV upload, basic file metadata, ZIP archive service and preview endpoint
- PM2 production process configuration

This is a foundation that must be configured and tested in your environment before production use. Job implementations are registered in `src/jobs/registry.ts`. Never allow users to upload executable JavaScript.

## Setup

1. Install Node.js 22+ and MySQL 8.
2. Create database `job_pilot`.
3. Copy `.env.example` to `.env` and configure credentials/secrets.
4. Run `npm install`.
5. Run `npm run build`.
6. Start API and worker in separate terminals:
   - `npm run dev`
   - `npm run dev:worker`
7. Create the first admin:
   `npm run seed:admin` (reads ADMIN_EMAIL and ADMIN_PASSWORD from environment; set them temporarily in `.env`).
8. Login at `POST /api/v1/auth/login`.

For a fresh development database, TypeORM `synchronize` is enabled only when `NODE_ENV=development`. Production synchronize is disabled; create and run reviewed migrations before deploying.

## Production

- Build: `npm run build`
- Run reviewed DB migrations: `npm run migration:run`
- Start: `pm2 start ecosystem.config.js && pm2 save`
- Configure `pm2 startup` as instructed by PM2.
- Keep API and worker on one worker instance initially. If scaling workers/API horizontally, use a distributed Socket.IO adapter and validate queue locking behavior.

## Main API

- `POST /auth/login`
- `GET /auth/me`
- `GET /jobs`
- `POST /jobs` (create instance from registered template)
- `PATCH /jobs/:id`
- `POST /jobs/:id/run`
- `POST /jobs/:id/stop`
- `GET /jobs/:id/executions`
- `GET /executions/:id/logs`
- `GET /templates`
- `POST /templates` (Admin)
- `POST /files/upload`
- `GET /files/:id/preview`
- `GET /archives`
- `GET /audit` (Admin)

Socket.IO events: `job:status`, `job:progress`, `job:log`, `worker:status`.

## Important production notes

- Retry is at-least-once. Jobs that send email, make payments or call external APIs must implement idempotency keys to prevent duplicate side effects.
- A killed worker cannot safely resume arbitrary in-memory work. The recovery policy marks stale attempts and retries the job from its beginning.
- File archival runs as a daily maintenance task. ZIP retention is indefinite. Add backups and storage monitoring.
- Add rate limiting, HTTPS, secret management, malware scanning, file quotas, and tested migrations before exposing publicly.
