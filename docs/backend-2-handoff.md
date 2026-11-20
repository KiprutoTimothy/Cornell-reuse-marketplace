# Backend 2 Handoff: What Each Teammate Needs to Know

*As of 2026-11-20 · Backend 2*

The backend skeleton and the listing create, update and delete API are built and tested. Each section below says what one teammate needs to know.

| What | Where |
| --- | --- |
| Code | Branch `feature/listing-creation`, not merged into `main` yet |
| API contract (draft) | [`docs/api-contracts.md`](api-contracts.md), section "Listing Creation and Management" |
| Backend setup and file ownership | [`backend/README.md`](../backend/README.md) |
| Tests | 108 passing (`npm test`), plus an integration suite against a real SQLite file (`npm run test:integration`) |

Stack: Node.js, Express 5, Prisma 6.19.3, SQLite, plain JavaScript (CommonJS).

## Everyone

You need Node 22.9 or newer. The server runs at `http://localhost:3000`.

1. `cd backend`
2. `cp .env.example .env`
3. `npm install`
4. `npm run db:push` (creates the SQLite database from the schema)
5. `npm run db:seed` (2 users, ids 1 and 2, plus 3 sample listings)
6. `npm run dev`

- **Shared files:** `package.json`, `src/app.js`, `prisma/schema.prisma` and `.gitignore` are used by everyone. Ask the team before adding a package.
- **Adding your routes:** each feature connects its router with one line in `src/app.js`.
- **One error format for the whole backend:** `{ "error": { "code", "message", "details"? } }`. Throw `new AppError(status, code, message, details?)` from `src/utils/AppError.js`. The shared error handler formats it, and turns any other error into a generic 500 that doesn't expose internals.
- **AI assistants:** Prisma refuses to run commands that wipe a database, such as `npm run db:reset`, when an AI agent runs them. Run those yourself.

## Backend 1 (data model, browse, search)

The `Listing` model in `prisma/schema.prisma` is a provisional draft that you own. Change it as needed, but tell Backend 2 before renaming or retyping a field.

| Field | Type in the draft |
| --- | --- |
| `id` | Int, auto-increment |
| `title`, `description`, `location` | String (`description` and `location` default to `""`) |
| `category`, `condition` | String, checked in code against `src/constants/listing.js` |
| `price` | Float, US dollars, 0 = free |
| `status` | String, default `available` |
| `sellerId` | Int, links to `User` |
| `createdAt`, `updatedAt` | DateTime, set automatically |

- **Database connection:** import the shared client from `src/lib/prisma.js`. Don't create a second `PrismaClient`; tests replace that one file.
- **Allowed values:** categories, conditions and statuses are in `src/constants/listing.js` for you to confirm. Use the same lists in your filters so every valid listing is searchable.
- **Your GET routes:** mount your router at `/api/listings` too, since Express allows two routers on one path. Return `{ listing }` for one listing and `{ listings: [...] }` for lists. For a missing listing, throw `AppError(404, 'LISTING_NOT_FOUND', ...)`. You can reuse `parseListingId` from `src/controllers/listingManagementController.js` to check IDs.
- **Deletes are hard deletes** (proposed), so you don't need to filter out deleted listings. You do need to decide whether browse shows `pending` and `sold` listings.
- **Schema changes:** keep using `npm run db:push` while the schema is in flux. Once it's final, switch to `prisma migrate` and commit the first migration.
- **To decide with Backend 2:** who builds the "my listings" endpoint for Frontend 2's management screen. The proposal is `GET /api/users/me/listings`. A path like `/api/listings/mine` would be caught by your `/:id` route.

## Backend 3 (auth, seller contact)

`src/middleware/requireAuth.js` is a temporary placeholder that trusts an `X-User-Id` header. Replace the whole file with real auth, keeping the interface below so the listing routes need no changes.

| On | The middleware must |
| --- | --- |
| Success | Set `req.user = { id: <number> }` and call `next()` |
| Not logged in | Call `next(new AppError(401, 'UNAUTHENTICATED', '...'))` |
| Export | Stay at the same path, exporting one middleware function |

- **`User` model:** minimal and provisional (`id` Int, `email` unique, `name`). Add password and other auth fields, but keep `id` an Int and keep the `listings` relation. Deleting a user currently also deletes their listings.
- **CORS and cookies:** neither is set up yet. If you use sessions or cookies, add that setup in `src/app.js` before the routers. Agree with the frontend on cookie vs. header, and whether the frontend runs on a different port.
- **Unknown users:** if a logged-in user's ID doesn't match any row in `User`, creating a listing returns 401.
- **Seller contact:** listing responses only include `sellerId`. Decide what seller information buyers get. Keep emails out of listing responses unless the team decides otherwise.

## Frontend 2 (create and edit forms)

The three endpoints below already work and follow the draft contract in [`docs/api-contracts.md`](api-contracts.md). Every one of them requires a logged-in user.

| Action | Request | Success |
| --- | --- | --- |
| Create | `POST /api/listings` | `201` + `{ listing }` |
| Edit or change status | `PATCH /api/listings/:id` (owner only) | `200` + `{ listing }` |
| Delete | `DELETE /api/listings/:id` (owner only) | `204`, no body (don't parse it as JSON) |

| Field | Allowed values |
| --- | --- |
| `category` | `furniture`, `electronics`, `appliances`, `kitchen`, `bedding`, `clothing`, `books`, `decor`, `other` |
| `condition` | `new`, `like_new`, `good`, `fair`, `poor` |
| `status` | `available`, `pending`, `sold` |

Required on create: `title`, `category`, `condition`, `price`. Optional: `description`, `location`.

- **Dropdown values must match exactly,** including lowercase and `like_new`.
- **Send `price` as a number,** for example `Number(input)`. The string `"5"` is rejected.
- **Only send form fields.** Unknown fields are rejected, including `id`, `sellerId` and timestamps. When editing, send only the fields that changed. An empty `PATCH` returns 400.
- **Showing errors:** a 400 lists every problem in `error.details[]`, each with a `field` and a `message`. Show each message next to its input.
- **Marking an item sold** is `PATCH` with `{ "status": "sold" }`.
- **Edit and delete buttons:** `id` and `sellerId` are numbers. Show the buttons only when `listing.sellerId` matches the logged-in user's id.
- **Error codes to handle:** `401` means send the user to login, `403` means not their listing, `404` means the listing is gone.
- **Until real login exists,** add the header `X-User-Id: 1` (or `2`) to act as a seeded user.
- **No CORS yet,** so use a dev-server proxy for `/api`, or coordinate with Backend 3.

## Frontend 1 and Frontend 3

- **Frontend 1 (browse, search):** listing fields, categories and statuses are as in the Frontend 2 section. `price: 0` means free. The final read endpoints come from Backend 1.
- **Frontend 3 (auth UI, seller contact):** how the login is sent (cookie or header) is still Backend 3's call. Until then, the `X-User-Id` header stands in for login.

## Open decisions

Six decisions are still open. Reply in the team chat, or update this table once one is settled.

| # | Decision | Who decides | Current proposal |
| --- | --- | --- | --- |
| 1 | How the login is sent (cookie or header), CORS, frontend port | Backend 3 + frontend | None yet |
| 2 | Final listing fields, allowed values, price stored as dollars or cents | Backend 1 | Draft schema as above, Float dollars |
| 3 | Hard or soft delete, and whether browse shows `sold` listings | Backend 1 + Backend 2 | Hard delete |
| 4 | Who builds "my listings" | Backend 1 + Backend 2 | `GET /api/users/me/listings`, built by Backend 2 |
| 5 | Use the shared error format across the whole backend | All backend | Yes |
| 6 | Photos in the MVP | Team | No |
