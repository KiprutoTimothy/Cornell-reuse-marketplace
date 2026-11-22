# Backend 1 handoff (marketplace retrieval)

Backend 1 uses the **existing** `Listing` and `ListingPhoto` Prisma models in `prisma/schema.prisma`. The current schema and categories were retained unchanged to avoid disrupting Backend 2; field choices are provisional until the team confirms them. New read-only code lives in `src/routes/listingRoutes.js`, `src/controllers/listingController.js`, and `src/services/listingService.js`, registered before Backend 2 in `src/app.js`.

## Endpoints

- `GET /api/listings` — browse. By default only `available` listings, newest first, page 1 and 20 results/page. Response: `{ "listings": [...], "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }`.
- `GET /api/listings/:id` — public listing details. Response `{ "listing": { ... } }` including `photos` ordered by `position`, matching Frontend 2's requested contract. Invalid IDs: `400 INVALID_ID`; absent listing: `404 LISTING_NOT_FOUND`.

Available query filters: `q` (title or description substring), `category`, `condition`, `status` (`available`, `pending`, `sold`, `all`), `minPrice`, `maxPrice`, `sort` (`newest`, `oldest`, `price_asc`, `price_desc`), `page`, and `limit` (1–100). Invalid values use shared `400 VALIDATION_ERROR`. `q` uses SQLite/Prisma's standard substring matching (case behavior depends on SQLite collation). No new authentication requirement for public read endpoints.

## Tests and startup

From `backend/` run `npm install`, `npm test`, `npm run db:push`, `npm run db:seed`, `npm run dev`. Try `http://localhost:3000/api/listings` and `http://localhost:3000/api/listings/1`. Endpoints continue using the existing backend database and photo include.

## Team decision needed

Backend 2's handoff proposes that **Backend 2** owns `GET /api/users/me/listings`. Frontend 2 already calls that endpoint, but it is **not** implemented here to avoid taking over Backend 2's ownership. Confirm ownership in the group chat. If the team assigns it to Backend 1, implement it with `requireAuth` and filter on `sellerId: req.user.id`.

The snapshot was downloaded as a ZIP, so check for teammate changes on GitHub before merging. Do not upload `.env`, databases, or `node_modules`.
