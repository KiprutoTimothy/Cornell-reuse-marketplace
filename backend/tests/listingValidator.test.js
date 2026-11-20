const { validateCreateListing, validateUpdateListing } = require('../src/validators/listingValidator');

const valid = () => ({
  title: 'IKEA desk lamp',
  description: 'Works great.',
  category: 'furniture',
  condition: 'good',
  price: 5,
  location: 'North Campus',
});

const fields = (errors) => errors.map((e) => e.field);

describe('validateCreateListing', () => {
  test('accepts a valid body and trims strings', () => {
    const { data, errors } = validateCreateListing({ ...valid(), title: '  Lamp  ', location: ' RPCC ' });
    expect(errors).toEqual([]);
    expect(data).toEqual({ ...valid(), title: 'Lamp', location: 'RPCC' });
  });

  test('accepts only the required fields', () => {
    const { data, errors } = validateCreateListing({
      title: 'Lamp',
      category: 'other',
      condition: 'new',
      price: 0,
    });
    expect(errors).toEqual([]);
    expect(data).toEqual({ title: 'Lamp', category: 'other', condition: 'new', price: 0 });
  });

  test.each(['title', 'category', 'condition', 'price'])('requires %s', (field) => {
    const body = valid();
    delete body[field];
    const { errors } = validateCreateListing(body);
    expect(errors).toEqual([{ field, message: expect.stringMatching(/required/) }]);
  });

  test('reports every missing required field at once', () => {
    const { errors } = validateCreateListing({});
    expect(fields(errors)).toEqual(['title', 'category', 'condition', 'price']);
  });

  test.each([
    ['title', 42],
    ['title', '   '],
    ['title', 'x'.repeat(101)],
    ['description', 5],
    ['description', 'x'.repeat(2001)],
    ['location', 'x'.repeat(101)],
    ['location', null],
    ['category', 'cars'],
    ['category', 'Furniture'],
    ['condition', 'broken'],
    ['price', '5'],
    ['price', -1],
    ['price', 10000.01],
    ['price', 5.555],
    ['price', NaN],
    ['price', Infinity],
    ['price', null],
  ])('rejects %s = %p', (field, value) => {
    const { errors } = validateCreateListing({ ...valid(), [field]: value });
    expect(fields(errors)).toEqual([field]);
  });

  test.each([0, 0.5, 9.99, 10000, 19.1])('accepts price %p', (price) => {
    expect(validateCreateListing({ ...valid(), price }).errors).toEqual([]);
  });

  test('accepts strings exactly at the length limits', () => {
    const body = { ...valid(), title: 'x'.repeat(100), description: 'x'.repeat(2000), location: 'x'.repeat(100) };
    expect(validateCreateListing(body).errors).toEqual([]);
  });

  test.each(['id', 'sellerId', 'createdAt', 'updatedAt'])('rejects server-owned field %s', (field) => {
    const { errors } = validateCreateListing({ ...valid(), [field]: 1 });
    expect(errors).toEqual([{ field, message: expect.stringMatching(/set by the server/) }]);
  });

  test('rejects status on create', () => {
    const { errors } = validateCreateListing({ ...valid(), status: 'sold' });
    expect(errors).toEqual([{ field: 'status', message: expect.stringMatching(/creating/) }]);
  });

  test('points to the photo upload endpoint when photos are sent as JSON', () => {
    const { errors } = validateCreateListing({ ...valid(), photos: ['a.jpg'] });
    expect(errors).toEqual([{ field: 'photos', message: expect.stringMatching(/\/photos/) }]);
  });

  test('rejects unknown fields', () => {
    const { errors } = validateCreateListing({ ...valid(), color: 'red' });
    expect(errors).toEqual([{ field: 'color', message: 'Unknown field.' }]);
  });

  test.each([undefined, null, [], 'text', 5])('rejects non-object body %p', (body) => {
    expect(fields(validateCreateListing(body).errors)).toEqual(['body']);
  });
});

describe('validateUpdateListing', () => {
  test('accepts a partial update', () => {
    const { data, errors } = validateUpdateListing({ price: 3 });
    expect(errors).toEqual([]);
    expect(data).toEqual({ price: 3 });
  });

  test.each(['available', 'pending', 'sold'])('accepts status %s', (status) => {
    expect(validateUpdateListing({ status }).data).toEqual({ status });
  });

  test('rejects an invalid status', () => {
    expect(fields(validateUpdateListing({ status: 'gone' }).errors)).toEqual(['status']);
  });

  test('rejects an empty body', () => {
    expect(validateUpdateListing({}).errors).toEqual([
      { field: 'body', message: 'Provide at least one field to update.' },
    ]);
  });

  test('rejects an empty title', () => {
    expect(fields(validateUpdateListing({ title: '' }).errors)).toEqual(['title']);
  });

  test('allows clearing description and location', () => {
    const { data, errors } = validateUpdateListing({ description: '', location: '  ' });
    expect(errors).toEqual([]);
    expect(data).toEqual({ description: '', location: '' });
  });

  test('rejects attempts to change sellerId', () => {
    expect(fields(validateUpdateListing({ sellerId: 2 }).errors)).toEqual(['sellerId']);
  });

  test('reports all invalid fields at once', () => {
    const { errors } = validateUpdateListing({ price: -5, category: 'cars', extra: true });
    expect(fields(errors)).toEqual(['category', 'price', 'extra']);
  });
});
