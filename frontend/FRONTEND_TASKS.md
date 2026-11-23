# Frontend task map

## Pages delivered
- Home — `/`
- Marketplace browsing — `/marketplace`
- Search & filtering — `/search`
- Listing creation — `/create`
- My Listings — `/my-listings`
- Login / user access — `/login`
- Seller contact + message area — `/listing/:id`
- Donation resources — `/donation`

## Suggested frontend GitHub issues
1. Polish responsive navigation and Home page
2. Connect Marketplace to `GET /api/listings`
3. Connect Create Listing to `POST /api/listings`
4. Connect My Listings update/delete to `PUT` and `DELETE /api/listings/:id`
5. Replace demo login with Supabase Auth
6. Connect message area to team messaging approach
7. Connect Donation Resources to `GET /api/resources`
8. Add loading, empty, and API-error states
9. Accessibility pass: labels, keyboard focus, alt text
10. Final responsive QA on laptop and mobile

## Branch suggestions
- `feature/frontend-home-marketplace`
- `feature/frontend-listing-form`
- `feature/frontend-search-filter`
- `feature/frontend-my-listings`
- `feature/frontend-auth`
- `feature/frontend-messaging`
- `feature/frontend-donation`
