// Frontend copy of backend/src/constants/listing.js. Keep the values in sync.
// Each pair is [value sent to the API, label shown to the user].
export const CATEGORIES = [
  ['furniture', 'Furniture'], ['electronics', 'Electronics'], ['appliances', 'Appliances'],
  ['kitchen', 'Kitchen'], ['bedding', 'Bedding'], ['clothing', 'Clothing'],
  ['books', 'Books'], ['decor', 'Decor'], ['other', 'Other'],
];
export const CONDITIONS = [
  ['new', 'New'], ['like_new', 'Like new'], ['good', 'Good'], ['fair', 'Fair'], ['poor', 'Poor'],
];
export const STATUSES = [
  ['available', 'Available'], ['pending', 'Pending'], ['sold', 'Sold'],
];

export const LIMITS = {
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 2000,
  LOCATION_MAX: 100,
  PRICE_MIN: 0,
  PRICE_MAX: 10000,
};

export const MAX_PHOTOS = 5;
export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
