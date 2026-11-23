# Big Red Market — Frontend

A runnable frontend prototype for the Cornell reusable-items marketplace project.

## Included pages

- Home page
- Marketplace browsing
- Listing creation form
- Search & filtering
- My Listings / listing management
- Login / user access
- Seller contact + message area
- Donation resources

## Tech

- React
- Vite
- React Router
- Plain CSS design system (kept dependency-light and easy to translate to Tailwind utility classes later)
- LocalStorage for prototype listings, user session, and messages
- `src/services/api.js` prepared for the team Express API contract

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints, usually `http://localhost:5173`.

## Current prototype behavior

- Listings and messages persist in the browser using LocalStorage.
- Login is a frontend demo, not real authentication.
- Creating a listing immediately adds it to My Listings.
- My Listings can mark items Active/Sold or delete them.
- Seller messaging works locally in the browser.
- Donation directory uses demo content and should be verified before production use.

## Backend integration

Your team proposal uses:

- `GET /api/listings`
- `POST /api/listings`
- `PUT /api/listings/:id`
- `DELETE /api/listings/:id`
- `GET /api/resources`
- `GET /api/resources?category=...`

The starter functions for these are in `src/services/api.js`.

When the backend is ready:

1. Set `USE_MOCK = false` in `src/services/api.js`.
2. Copy `.env.example` to `.env`.
3. Set `VITE_API_BASE_URL` to the backend URL.
4. Replace localStorage actions in `App.jsx` with the API helpers.

## Suggested GitHub branch workflow

- `main` — stable version
- `feature/home-marketplace`
- `feature/listing-form`
- `feature/search-filter`
- `feature/my-listings`
- `feature/auth-ui`
- `feature/messaging`
- `feature/donation-resources`

Open pull requests into `main` and ask one teammate to review before merge.
