# Backend

Node.js + Express 5 + Prisma 6 + SQLite. JavaScript (CommonJS). Requires Node 22.9 or newer.

## Setup

```bash
cd backend
cp .env.example .env     # DATABASE_URL and PORT
npm install
npm run db:push          # create/update dev.db from prisma/schema.prisma (also generates the Prisma client)
npm run db:seed          # 2 users (ids 1 and 2) and 3 sample listings
npm run dev              # http://localhost:3000, restarts on file changes
```

Check it works: `curl http://localhost:3000/api/health` → `{"status":"ok"}`

| Script | What it does |
|---|---|
| `npm start` / `npm run dev` | Run the server (dev = auto-restart) |
| `npm test` | Run unit and HTTP tests (database mocked) |
| `npm run test:integration` | Run integration tests against a throwaway `prisma/test.db` |
| `npm run db:push` | Apply schema changes to `dev.db` |
| `npm run db:seed` | Reset sample data |
| `npm run db:reset` | Wipe the database, re-apply the schema, re-seed |
| `npm run db:studio` | Browse the database in the browser |

npm 12 blocks package install scripts unless they're approved. Prisma's are pre-approved in `package.json` (`allowScripts`), so `npm install` works without extra steps.

## Structure and ownership

```
prisma/schema.prisma      Listing + ListingPhoto: Backend 1 · User, Session, Conversation, Message: Backend 3
prisma/seed.js            Sample data for local development (users log in with password demo1234)
src/app.js                Builds the Express app; each feature mounts its router here (one line)
src/server.js             Starts the server
src/lib/prisma.js         Shared Prisma client: always import this, never `new PrismaClient()`
src/constants/listing.js  Allowed categories, conditions, statuses, field limits (PROVISIONAL)
src/middleware/
  requireAuth.js          Checks the Bearer token (Backend 3)
  errorHandler.js         Shared 404 + error formatter
  uploadPhotos.js         Receives listing photo uploads (multer)
src/utils/AppError.js     Throw this for expected errors (400/401/403/404...)
src/utils/photoStorage.js Where photo files live; image check; file removal
src/routes/ controllers/ services/ validators/   Feature code, one file per feature
tests/                    Jest + Supertest
uploads/                  Uploaded listing photos, served at /uploads/<file> (not committed)
```

## Conventions

- **Errors:** throw `new AppError(status, code, message, details?)`. The error handler responds with
  `{ "error": { "code", "message", "details"? } }`. Any other thrown error becomes a generic `500 INTERNAL_ERROR`.
  Express 5 catches errors from `async` handlers automatically, so there's no need for try/catch just to forward them.
- **Auth interface:** protected routes use `requireAuth`. On success it sets `req.user = { id: <number> }`; otherwise it responds `401 UNAUTHENTICATED`.
  Log in with `POST /api/auth/login` and send `Authorization: Bearer <token>`. The old `X-User-Id` header still works outside production when no `Authorization` header is sent, and will be removed. See `docs/backend-3-handoff.md`.
- **Database:** while the schema is provisional, use `npm run db:push` (no migration files). Switch to `prisma migrate` once Backend 1 finalizes the schema.
- **Tests:** mock the database with `jest.mock('../src/lib/prisma')`, and test HTTP endpoints by importing `src/app.js` with Supertest.
- **Listing responses:** include photos with `include: LISTING_INCLUDE` from `src/services/listingManagementService.js`, so every listing response has the same shape (`photos: [{ id, url, position }]`, in order).
- **Photo files:** saved in `uploads/` (or the folder in the `UPLOAD_DIR` environment variable). Deleting the database doesn't delete them; empty the folder by hand if you reset your data.
