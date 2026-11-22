// TEMPORARY: until Backend 3 / Frontend 3 ship real login.
// Acts as seeded user 1 (or 2). Change with: localStorage.setItem('userId', '2')
export function getCurrentUserId() {
  const stored = localStorage.getItem('userId');
  return stored ? Number(stored) : 1;
}