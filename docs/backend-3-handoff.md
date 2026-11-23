# Backend 3 Handoff: Authentication and Seller Contact

*As of 2026-11-22 · Backend 3*

Login, registration, sessions and buyer-to-seller messaging are built and tested. Full request and response details are in [`api-contracts.md`](api-contracts.md), sections "Authentication" and "Seller Contact".

| What | Where |
|---|---|
| Code | Branch `feature/authentication` |
| Tests | `npm test` (166) and `npm run test:integration` (24) |
| New packages | None. Passwords use `node:crypto` scrypt |

## Everyone

After pulling, run from `backend/`:

1. `npm run db:push` (adds `Session`, `Conversation`, `Message`, and `User.passwordHash`)
2. `npm run db:seed` (Alice and Bob, password `demo1234`, plus one sample conversation)

## How auth works

- `POST /api/auth/login` or `/register` returns `{ user, token }`.
- The client sends `Authorization: Bearer <token>` on every protected request.
- Sessions are stored in the `Session` table (only a SHA-256 hash of the token). They last 7 days. Logout deletes the session.
- `requireAuth` keeps the same interface: on success `req.user = { id }`, otherwise `401 UNAUTHENTICATED`. Listing routes need no changes.
- The `X-User-Id` header still works outside production when no `Authorization` header is sent. It is deprecated. Remove it from `devUserId()` in `src/middleware/requireAuth.js` once every frontend page sends the token.

## Backend 1 and Backend 2

- No changes to your files except one: the `Listing` model gains a `conversations` relation.
- `User.passwordHash` is optional, so tests that create users without a password still work. Those users can't log in.
- `GET /api/users/:id` returns `{ id, name }`. If you'd rather return the seller's name inside listing responses, add `seller: { select: { id: true, name: true } }` to `LISTING_INCLUDE`. Never select `email` or `passwordHash`.
- `/api/users` is mounted by Backend 3. `GET /api/users/me/listings` can still be added on a second router at the same path.

## Frontend 3

Your branch `frontend-3` already matches these endpoints. To switch from the mocks:

- `src/api/auth.js`: set `USE_MOCK_AUTH = false`. Login and register already return `{ user, token }`.
- `src/api/messages.js`: set `USE_MOCK_MESSAGES = false`. `sendMessage` must return `data.conversation` (the response is wrapped, like `GET`).
- Seller replies must send `threadId` (the conversation `id`). `MessagesPage` already does this.
- Error codes to handle: `401 INVALID_CREDENTIALS` (login), `409 EMAIL_TAKEN` (register), `401 UNAUTHENTICATED` (session ended: clear the stored session and go to login).
- Newly registered users are real database users, so they can create listings.

## Not done

- No rate limit on login attempts.
- No email verification. Any address ending in `@cornell.edu` can register.
- No "unread" flag on messages.
