// Backend 1: listing retrieval and marketplace searching.
const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { CATEGORIES, CONDITIONS, STATUSES } = require('../constants/listing');
const { LISTING_INCLUDE } = require('./listingManagementService');

const error = (field, message) => new AppError(400, 'VALIDATION_ERROR', 'Invalid search filters.', [{ field, message }]);

function optionalSingle(value, field) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw error(field, `${field} must be provided once.`);
  return value.trim();
}

function numberFilter(value, field) {
  if (value === undefined) return undefined;
  if (!/^(?:\d+)(?:\.\d{1,2})?$/.test(value)) throw error(field, `${field} must be a non-negative number with at most 2 decimal places.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed > 10000) throw error(field, `${field} must be between 0 and 10000.`);
  return parsed;
}

function integerFilter(value, field, fallback, max) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw error(field, `${field} must be an integer between 1 and ${max}.`);
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) throw error(field, `${field} must be an integer between 1 and ${max}.`);
  return n;
}

function parseFilters(query) {
  const allowed = ['q', 'category', 'condition', 'status', 'minPrice', 'maxPrice', 'sort', 'page', 'limit'];
  for (const k of Object.keys(query)) if (!allowed.includes(k)) throw error(k, `Unknown filter: ${k}.`);
  const q = optionalSingle(query.q, 'q');
  if (q && q.length > 100) throw error('q', 'Search text must be 100 characters or less.');
  const category = optionalSingle(query.category, 'category');
  const condition = optionalSingle(query.condition, 'condition');
  const status = optionalSingle(query.status, 'status') || 'available';
  if (category && !CATEGORIES.includes(category)) throw error('category', 'Unknown category.');
  if (condition && !CONDITIONS.includes(condition)) throw error('condition', 'Unknown condition.');
  if (!STATUSES.includes(status) && status !== 'all') throw error('status', 'Unknown status.');
  const minPrice = numberFilter(optionalSingle(query.minPrice, 'minPrice'), 'minPrice');
  const maxPrice = numberFilter(optionalSingle(query.maxPrice, 'maxPrice'), 'maxPrice');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) throw error('maxPrice', 'maxPrice must be at least minPrice.');
  const sort = optionalSingle(query.sort, 'sort') || 'newest';
  if (!['newest', 'oldest', 'price_asc', 'price_desc'].includes(sort)) throw error('sort', 'Unknown sort option.');
  const page = integerFilter(optionalSingle(query.page, 'page'), 'page', 1, 1000000);
  const limit = integerFilter(optionalSingle(query.limit, 'limit'), 'limit', 20, 100);
  const where = {};
  if (status !== 'all') where.status = status;
  if (category) where.category = category;
  if (condition) where.condition = condition;
  if (q) where.OR = [{ title: { contains: q } }, { description: { contains: q } }];
  if (minPrice !== undefined || maxPrice !== undefined) where.price = {
    ...(minPrice !== undefined ? { gte: minPrice } : {}),
    ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
  };
  const orderBy = {
    newest: [{ createdAt: 'desc' }, { id: 'desc' }],
    oldest: [{ createdAt: 'asc' }, { id: 'asc' }],
    price_asc: [{ price: 'asc' }, { id: 'desc' }],
    price_desc: [{ price: 'desc' }, { id: 'desc' }],
  }[sort];
  return { where, orderBy, page, limit };
}

async function browseListings(query) {
  const { where, orderBy, page, limit } = parseFilters(query);
  const [listings, total] = await Promise.all([
    prisma.listing.findMany({ where, include: LISTING_INCLUDE, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.listing.count({ where }),
  ]);
  return { listings, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getListing(id) {
  const listing = await prisma.listing.findUnique({ where: { id }, include: LISTING_INCLUDE });
  if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
  return listing;
}

module.exports = { browseListings, getListing, parseFilters };
