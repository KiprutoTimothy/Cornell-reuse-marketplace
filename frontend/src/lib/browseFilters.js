// Pure helpers for the browse page (Frontend 1). They mirror the rules in
// backend/src/services/listingService.js so the UI never sends a request that
// the API would reject with 400.
import { CATEGORIES, CONDITIONS, LIMITS } from '../constants/listings';
import { labelFor } from './format';

export const TEXT_KEYS = ['q', 'minPrice', 'maxPrice'];
export const SELECT_KEYS = ['category', 'condition', 'status', 'sort'];
export const FILTER_KEYS = [...TEXT_KEYS, ...SELECT_KEYS];

export const DEFAULT_SORT = 'newest';
export const SEARCH_MAX = 100;

export const SORTS = [
  ['newest', 'Newest'], ['oldest', 'Oldest'],
  ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'],
];
// '' means "available only", which is what the API returns by default.
export const STATUS_FILTERS = [
  ['', 'Available'], ['pending', 'Pending'], ['sold', 'Sold'], ['all', 'All statuses'],
];

const PRICE_FORMAT = /^\d+(\.\d{1,2})?$/;
const isOneOf = (pairs, value) => pairs.some(([v]) => v === value);

export function isValidPrice(value) {
  return PRICE_FORMAT.test(value) && Number(value) <= LIMITS.PRICE_MAX;
}

// Reads the URL and drops anything the API would reject (hand-edited links).
export function readFilters(params) {
  const get = (k) => (params.get(k) ?? '').trim();
  const category = get('category');
  const condition = get('condition');
  const status = get('status');
  const sort = get('sort');
  const minPrice = get('minPrice');
  const maxPrice = get('maxPrice');
  const min = isValidPrice(minPrice) ? minPrice : '';
  let max = isValidPrice(maxPrice) ? maxPrice : '';
  if (min && max && Number(min) > Number(max)) max = '';

  return {
    q: get('q').slice(0, SEARCH_MAX),
    minPrice: min,
    maxPrice: max,
    category: isOneOf(CATEGORIES, category) ? category : '',
    condition: isOneOf(CONDITIONS, condition) ? condition : '',
    status: isOneOf(STATUS_FILTERS, status) ? status : '',
    sort: isOneOf(SORTS, sort) ? sort : DEFAULT_SORT,
  };
}

export function readPage(params) {
  const n = Number(params.get('page'));
  return Number.isSafeInteger(n) && n > 1 ? n : 1;
}

// Returns { minPrice?, maxPrice? } messages. An empty object means valid.
export function validateFilters({ minPrice, maxPrice }) {
  const errors = {};
  const priceMessage = `Enter an amount from $0 to $${LIMITS.PRICE_MAX.toLocaleString('en-US')} with at most 2 decimals.`;
  const min = minPrice.trim();
  const max = maxPrice.trim();
  if (min && !isValidPrice(min)) errors.minPrice = priceMessage;
  if (max && !isValidPrice(max)) errors.maxPrice = priceMessage;
  if (!errors.minPrice && !errors.maxPrice && min && max && Number(min) > Number(max)) {
    errors.maxPrice = 'Max price must be at least the min price.';
  }
  return errors;
}

// The query string sent to GET /api/listings. Defaults are left out.
export function buildQuery(filters, page = 1) {
  const query = new URLSearchParams();
  FILTER_KEYS.forEach((k) => {
    if (filters[k] && !(k === 'sort' && filters[k] === DEFAULT_SORT)) query.set(k, filters[k]);
  });
  if (page > 1) query.set('page', String(page));
  return query.toString();
}

// One entry per filter that is currently narrowing the results (sort is not one).
export function activeFilters(filters) {
  const chips = [];
  if (filters.q) chips.push({ key: 'q', label: `Search: “${filters.q}”` });
  if (filters.category) chips.push({ key: 'category', label: labelFor(CATEGORIES, filters.category) });
  if (filters.condition) chips.push({ key: 'condition', label: `Condition: ${labelFor(CONDITIONS, filters.condition)}` });
  if (filters.minPrice) chips.push({ key: 'minPrice', label: `Min $${filters.minPrice}` });
  if (filters.maxPrice) chips.push({ key: 'maxPrice', label: `Max $${filters.maxPrice}` });
  if (filters.status) chips.push({ key: 'status', label: `Status: ${labelFor(STATUS_FILTERS, filters.status)}` });
  return chips;
}
