# API Contracts

This document defines the HTTP API between the frontend and backend. Each section is owned by the developer responsible for that feature. Changes to an agreed section must be discussed with the affected teammates first.

---

## Listing Creation and Management

> **Status: DRAFT, not yet agreed.**
> Owner: Backend 2. Reviewers: Frontend 2 (forms), Backend 1 (listing data model), Backend 3 (authentication).
> Items marked **[OPEN]** need a team decision. See [Open Questions](#open-questions) at the end of this section.

This section covers the endpoints that **change** listings: create, update (including status changes), and delete. Reading listings (browse, search, filter, view one listing) belongs to Backend 1 and is documented separately.

### Summary

| Method | Path | Auth | Description | Success |
|---|---|---|---|---|
| `POST` | `/api/listings` | Required | Create a listing owned by the current user | `201 Created` |
| `PATCH` | `/api/listings/:id` | Required (owner only) | Update some fields of a listing, including its status | `200 OK` |
| `DELETE` | `/api/listings/:id` | Required (owner only) | Delete a listing and its photos | `204 No Content` |
| `POST` | `/api/listings/:id/photos` | Required (owner only) | Upload 1–5 photos (multipart form) | `201 Created` |
| `DELETE` | `/api/listings/:id/photos/:photoId` | Required (owner only) | Remove one photo | `204 No Content` |

### General Conventions

- Request and response bodies are JSON. Requests with a body must send `Content-Type: application/json`. The one exception is photo upload, which sends `multipart/form-data`.
- Field names use `camelCase`.
- Timestamps are ISO 8601 strings in UTC, for example `"2026-11-20T15:30:00Z"`.
- Prices are numbers in US dollars. `0` means the item is free.
- **Authentication:** every endpoint in this section requires a logged-in user. How the client sends credentials (session cookie or `Authorization` header) is defined by Backend 3. **[OPEN]**
  - *Until Backend 3's auth is ready:* the local dev server accepts an `X-User-Id: <number>` header (e.g. `1` or `2`, the seeded users) to act as that user. This is a temporary placeholder and will be removed.
- **The seller is always the logged-in user.** The client never sends `sellerId`. The server sets it from the authenticated session.

### Listing Object

All successful responses that return a listing use this shape:

```json
{
  "listing": {
    "id": 123,
    "sellerId": 45,
    "title": "IKEA desk lamp",
    "description": "Works great, includes bulb.",
    "category": "furniture",
    "condition": "good",
    "price": 5,
    "location": "North Campus",
    "status": "available",
    "createdAt": "2026-11-20T15:30:00Z",
    "updatedAt": "2026-11-20T15:30:00Z",
    "photos": [
      { "id": 1, "url": "/uploads/3f6c1e2a-9b7d-4c1e-8f2a-1d2e3f4a5b6c.jpg", "position": 0 }
    ]
  }
}
```

| Field | Type | Set by | Rules |
|---|---|---|---|
| `id` | integer | Server | Unique, auto-incremented ID **[OPEN]** |
| `sellerId` | integer | Server | ID of the logged-in user who created the listing |
| `title` | string | Client | **Required.** Trimmed, 1–100 characters |
| `description` | string | Client | Optional. Up to 2000 characters. Defaults to `""` |
| `category` | string | Client | **Required.** One of the allowed categories **[OPEN]** |
| `condition` | string | Client | **Required.** One of `new`, `like_new`, `good`, `fair`, `poor` **[OPEN]** |
| `price` | number | Client | **Required.** 0 to 10000, at most 2 decimal places. `0` = free **[OPEN]** |
| `location` | string | Client | Optional. Up to 100 characters, e.g. a dorm or area. Defaults to `""` |
| `status` | string | Server (default) / Owner | One of `available`, `pending`, `sold`. New listings start as `available` **[OPEN]** |
| `createdAt` | string | Server | When the listing was created |
| `updatedAt` | string | Server | When the listing was last changed |
| `photos` | array | Server | 0–5 photos, ordered by `position`. Each has `id`, `url` (a path on the backend, e.g. `/uploads/<name>.jpg`) and `position`. Managed only through the photo endpoints |

**Proposed categories [OPEN]:** `furniture`, `electronics`, `appliances`, `kitchen`, `bedding`, `clothing`, `books`, `decor`, `other`.

The client cannot send fields set by the server (`id`, `sellerId`, `createdAt`, `updatedAt`). If any are included in a request, the request is rejected with `400 VALIDATION_ERROR`. Any other unknown field is also rejected. **[OPEN]**

### Error Format

All errors in this section use the following shape (proposed for the whole backend **[OPEN]**):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid listing data.",
    "details": [
      { "field": "price", "message": "Price must be a number between 0 and 10000." },
      { "field": "title", "message": "Title is required." }
    ]
  }
}
```

- `code`: a fixed, machine-readable value from the table below. The frontend should check this, not `message`.
- `message`: a human-readable summary.
- `details`: included only for `VALIDATION_ERROR`. Lists **every** invalid field, so the form can show all errors at once.

| HTTP status | `code` | When |
|---|---|---|
| `400` | `VALIDATION_ERROR` | The body is missing, isn't valid JSON, has invalid or unknown fields, or (for `PATCH`) has no fields |
| `400` | `INVALID_ID` | The `:id` in the URL is not in a valid format |
| `401` | `UNAUTHENTICATED` | The user is not logged in |
| `403` | `FORBIDDEN` | The user is logged in but does not own the listing |
| `404` | `LISTING_NOT_FOUND` | No listing exists with that ID |
| `404` | `PHOTO_NOT_FOUND` | The listing has no photo with that ID |
| `500` | `INTERNAL_ERROR` | Unexpected server error. No internal details are returned |

**Order of checks:** `401` → `400 INVALID_ID` → `404` → `403` → `400 VALIDATION_ERROR`. For example, a logged-out user always gets `401`, and a non-owner gets `403` even if their request body is also invalid.

---

### `POST /api/listings`

Create a new listing. The logged-in user becomes the seller, and the status is set to `available`.

**Request body**

```json
{
  "title": "IKEA desk lamp",
  "description": "Works great, includes bulb.",
  "category": "furniture",
  "condition": "good",
  "price": 5,
  "location": "North Campus"
}
```

Required: `title`, `category`, `condition`, `price`. Optional: `description`, `location`.
`status` cannot be set on creation.

**Success: `201 Created`**

Returns the full [listing object](#listing-object) as `{ "listing": { ... } }`.

**Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `500 INTERNAL_ERROR`.

**Example validation error**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid listing data.",
    "details": [
      { "field": "title", "message": "Title is required." },
      { "field": "category", "message": "Category must be one of: furniture, electronics, appliances, kitchen, bedding, clothing, books, decor, other." }
    ]
  }
}
```

---

### `PATCH /api/listings/:id`

Update one or more fields of a listing. Only the seller who created the listing can update it. Fields that are not included stay unchanged.

**Path parameter:** `id`, the listing ID.

**Request body:** at least one of the following fields. Each field follows the same rules as in the [listing object](#listing-object).

| Field | Notes |
|---|---|
| `title` | Cannot be empty |
| `description` | Send `""` to clear |
| `category` | |
| `condition` | |
| `price` | |
| `location` | Send `""` to clear |
| `status` | `available`, `pending`, or `sold` |

**Example: edit details**

```json
{ "price": 3, "description": "Price drop! Works great, includes bulb." }
```

**Example: mark as sold**

```json
{ "status": "sold" }
```

**Success: `200 OK`**

Returns the full, updated [listing object](#listing-object). `updatedAt` is set to the time of the update.

**Errors:** `400 VALIDATION_ERROR` (including an empty body), `400 INVALID_ID`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 LISTING_NOT_FOUND`, `500 INTERNAL_ERROR`.

Any status can be changed to any other status (e.g. a `sold` listing can be set back to `available`). **[OPEN]**

---

### `DELETE /api/listings/:id`

Permanently delete a listing (hard delete) **[OPEN]**. Only the seller who created the listing can delete it. To keep a listing visible but show it's no longer available, set its `status` to `sold` instead.

**Path parameter:** `id`, the listing ID.

**Request body:** none.

**Success: `204 No Content`**

No response body. After deletion, the listing no longer appears in browse or search results, and `GET /api/listings/:id` returns `404`.

**Errors:** `400 INVALID_ID`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 LISTING_NOT_FOUND`, `500 INTERNAL_ERROR`.

Deleting a listing that has already been deleted returns `404`. Deleting a listing also deletes all of its photos.

---

### `POST /api/listings/:id/photos`

Upload photos to an existing listing. Only the seller can add photos. Create the listing first (`POST /api/listings`), then upload its photos with this endpoint.

**Request:** `multipart/form-data` with one or more files in the form field **`photos`**.

| Rule | Limit |
|---|---|
| Photos per listing | At most 5 in total, counting ones already uploaded |
| File types | JPEG, PNG or WebP. The file's contents are checked, not just its name or declared type |
| File size | 5 MB or less per file |

New photos are added after any existing ones, in the order they were sent.

**Success: `201 Created`**

Returns the full [listing object](#listing-object), including all of its photos.

**Errors:** `400 INVALID_ID`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 LISTING_NOT_FOUND`, `500 INTERNAL_ERROR`, and `400 VALIDATION_ERROR` (with `details[].field` = `"photos"`) when:

- no file was attached, or files were sent in a field other than `photos`
- a file isn't a JPEG, PNG or WebP image, or is larger than 5 MB
- the upload would take the listing over 5 photos

If any file is rejected, none of the files in that request are saved.

**Example (browser)**

```js
const form = new FormData();
for (const file of fileInput.files) form.append('photos', file);
const res = await fetch(`/api/listings/${id}/photos`, { method: 'POST', body: form });
// Don't set Content-Type yourself; the browser adds the multipart boundary.
```

---

### `DELETE /api/listings/:id/photos/:photoId`

Remove one photo from a listing. Only the seller can remove photos. The image file is deleted too.

**Success: `204 No Content`**

**Errors:** `400 INVALID_ID` (listing or photo id), `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 LISTING_NOT_FOUND`, `404 PHOTO_NOT_FOUND`, `500 INTERNAL_ERROR`.

---

### Showing Photos

A photo's `url` is a path on the backend server, such as `/uploads/3f6c….jpg`. If the frontend runs on a different port, either proxy `/uploads` to the backend the same way as `/api`, or prefix the URL with the backend's address (e.g. `http://localhost:3000`).

---

### Frontend Usage Notes (Frontend 2)

- **Create form:** send `POST /api/listings`. On `201`, use `listing.id` to go to the new listing. On `400`, show each `details[].message` next to the field named in `details[].field`.
- **Edit form:** send only the changed fields with `PATCH`. The response contains the updated listing, so no extra `GET` is needed.
- **Mark as sold / pending / available:** send `PATCH` with only `{ "status": "..." }`.
- **Delete:** send `DELETE`. Treat `204` as success. Treat `404` as "already gone".
- **Photos:** after the listing is created, upload its photos with `POST /api/listings/:id/photos`. Use `listing.photos.length` to show how many more can be added (5 maximum).
- **`401`:** redirect to login.
- **`403`:** the user doesn't own the listing. Only show edit and delete controls when `listing.sellerId` matches the current user.
- Validating in the browser gives faster feedback, but the server's validation is what counts.

### Open Questions

These must be settled before this section is marked as agreed.

| # | Question | Who decides |
|---|---|---|
| 1 | Session cookie or `Authorization` header? What does the auth middleware provide to listing routes (e.g. the user's `id`)? | Backend 3 |
| 2 | Final field names, ID type, category list, and condition list | Backend 1 |
| 3 | Are `available` / `pending` / `sold` the right statuses? This draft allows any change between them | Team |
| 4 | This draft uses hard delete. Is that OK, or should deleted listings be kept and hidden from browse/search (soft delete, which Backend 1's queries would need to filter out)? | Backend 1 + Backend 2 |
| 5 | Photos: this draft uses file uploads, up to 5 per listing, stored on the backend's disk. Is the `ListingPhoto` table OK? Should photos be reorderable? | Backend 1 + Frontend 2 |
| 6 | Who provides a `GET` endpoint for the current user's own listings, needed by the "My Listings" management screen? | Backend 1 + Backend 2 |
| 7 | Is the error format above adopted for the whole backend? | All backend developers |
| 8 | `PATCH` (partial update) or `PUT` (full replacement)? This draft uses `PATCH` | Frontend 2 |
| 9 | Is the `10000` price limit reasonable? | Team |
| 10 | Should unknown request fields be rejected (as in this draft) or ignored? | Backend 2 + Frontend 2 |
