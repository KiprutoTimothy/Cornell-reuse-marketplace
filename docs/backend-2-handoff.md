# Backend 2 Handoff: What Each Teammate Needs to Know

*As of 2026-11-20 · Backend 2*

The backend skeleton, the listing create, update and delete API, and listing photo uploads (up to 5 per listing) are built and tested. Each section below says what one teammate needs to know.

| What | Where |
| --- | --- |
| Code | On `main` (merged 2026-11-20) |
| API contract (draft) | [`docs/api-contracts.md`](api-contracts.md), section "Listing Creation and Management" |
| Backend setup and file ownership | [`backend/README.md`](../backend/README.md) |
| Tests | 138 passing (`npm test`), plus an integration suite against a real SQLite file (`npm run test:integration`) |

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
- **After pulling the photo changes:** run `npm install` (adds `multer`, the upload library) and `npm run db:push` (adds the `ListingPhoto` table).
- **Uploaded photos** are saved in `backend/uploads/`, which git ignores. Resetting the database doesn't delete them, so empty that folder by hand if you reset your data.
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

The schema also has a provisional `ListingPhoto` model, for you to approve: `id`, `listingId` (deleting a listing deletes its photos), `url` (e.g. `/uploads/<name>.jpg`) and `position` (display order, 0 first).

- **Include photos in your responses:** load listings with `include: LISTING_INCLUDE` from `src/services/listingManagementService.js`. Every listing response then has the same `photos: [{ id, url, position }]` array, in display order.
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
- **CORS and cookies:** neither is set up yet. If you use sessions or cookies, add that setup in `src/app.js` before the routers. Agree with the frontend on cookie vs. header, and whether the frontend runs on a different port. Photo uploads are `multipart/form-data` requests, so any CORS setup must allow them.
- **Unknown users:** if a logged-in user's ID doesn't match any row in `User`, creating a listing returns 401.
- **Seller contact:** listing responses only include `sellerId`. Decide what seller information buyers get. Keep emails out of listing responses unless the team decides otherwise.

## Frontend 2 (create and edit forms)

The five endpoints below already work and follow the draft contract in [`docs/api-contracts.md`](api-contracts.md). Every one of them requires a logged-in user.

| Action | Request | Success |
| --- | --- | --- |
| Create | `POST /api/listings` | `201` + `{ listing }` |
| Edit or change status | `PATCH /api/listings/:id` (owner only) | `200` + `{ listing }` |
| Delete (and its photos) | `DELETE /api/listings/:id` (owner only) | `204`, no body (don't parse it as JSON) |
| Add photos | `POST /api/listings/:id/photos` (owner only), multipart form | `201` + `{ listing }` |
| Remove a photo | `DELETE /api/listings/:id/photos/:photoId` (owner only) | `204`, no body |

| Field | Allowed values |
| --- | --- |
| `category` | `furniture`, `electronics`, `appliances`, `kitchen`, `bedding`, `clothing`, `books`, `decor`, `other` |
| `condition` | `new`, `like_new`, `good`, `fair`, `poor` |
| `status` | `available`, `pending`, `sold` |

Required on create: `title`, `category`, `condition`, `price`. Optional: `description`, `location`.

**Try every request yourself:** [`docs/listing-requests.http`](listing-requests.http) has each request above, plus the main errors, with the response to expect. Open it in VS Code with the REST Client extension and click "Send Request".

- **Dropdown values must match exactly,** including lowercase and `like_new`.
- **Send `price` as a number,** for example `Number(input)`. The string `"5"` is rejected.
- **Only send form fields.** Unknown fields are rejected, including `id`, `sellerId` and timestamps. When editing, send only the fields that changed. An empty `PATCH` returns 400.
- **Showing errors:** a 400 lists every problem in `error.details[]`, each with a `field` and a `message`. Show each message next to its input.
- **Marking an item sold** is `PATCH` with `{ "status": "sold" }`.
- **Edit and delete buttons:** `id` and `sellerId` are numbers. Show the buttons only when `listing.sellerId` matches the logged-in user's id.
- **Error codes to handle:** `401` means send the user to login, `403` means not their listing, `404` means the listing is gone.
- **Photos are a second step:** create the listing first, then send its photos to `POST /api/listings/:id/photos` as `FormData`, each file appended under the field name `photos`. Don't set `Content-Type` yourself; the browser adds it.
- **Photo rules:** at most 5 per listing in total, JPEG, PNG or WebP only, 5 MB max each. A rejected upload comes back as a 400 with `details[].field` = `"photos"`, and none of that request's files are saved. Use `listing.photos.length` to show how many more can be added.
- **Showing photos:** each photo's `url` is a path on the backend, such as `/uploads/<name>.jpg`. Photos are in display order. Reordering isn't supported yet.
- **Until real login exists,** add the header `X-User-Id: 1` (or `2`) to act as a seeded user.
- **No CORS yet,** so use a dev-server proxy for `/api` and `/uploads`, or coordinate with Backend 3.

## Frontend 1 and Frontend 3

- **Frontend 1 (browse, search):** listing fields, categories and statuses are as in the Frontend 2 section. `price: 0` means free. Use `listing.photos[0]` as the thumbnail when there is one; its `url` is served by the backend (proxy `/uploads` or prefix the backend's address). The final read endpoints come from Backend 1.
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
| 6 | Photos: approve the `ListingPhoto` table, and decide whether photos can be reordered | Backend 1 + Frontend 2 | Built: file uploads, up to 5 per listing, stored on the backend. No reordering |
