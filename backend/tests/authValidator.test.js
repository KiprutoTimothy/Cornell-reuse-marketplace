const { validateRegister, validateLogin, validateMessage } = require('../src/validators/authValidator');
const { hashPassword, verifyPassword } = require('../src/utils/password');

const fields = (errors) => errors.map((e) => e.field).sort();

describe('validateRegister', () => {
  test('cleans valid input', () => {
    const { data, errors } = validateRegister({ name: '  Ann  ', email: ' Ann@Cornell.EDU ', password: 'longenough' });
    expect(errors).toEqual([]);
    expect(data).toEqual({ name: 'Ann', email: 'ann@cornell.edu', password: 'longenough' });
  });

  test('reports every problem at once', () => {
    const { errors } = validateRegister({ name: '', email: 'a@gmail.com', password: 'short', extra: 1 });
    expect(fields(errors)).toEqual(['email', 'extra', 'name', 'password']);
  });

  test.each(['a@cornell.edu.evil.com', 'a b@cornell.edu', '@cornell.edu', 'a@med.cornell.edu'])(
    'rejects %p',
    (email) => {
      expect(fields(validateRegister({ name: 'A', email, password: 'longenough' }).errors)).toEqual(['email']);
    },
  );

  test('rejects a non-object body', () => {
    expect(validateRegister(null).errors[0].field).toBe('body');
  });
});

describe('validateLogin', () => {
  test('lowercases email and requires both fields', () => {
    expect(validateLogin({ email: 'A@cornell.edu', password: 'x' }).data.email).toBe('a@cornell.edu');
    expect(fields(validateLogin({}).errors)).toEqual(['email', 'password']);
  });
});

describe('validateMessage', () => {
  test('trims text and accepts an optional threadId', () => {
    expect(validateMessage({ text: ' hi ', threadId: 3 })).toEqual({ data: { text: 'hi', threadId: 3 }, errors: [] });
    expect(validateMessage({ text: 'hi', threadId: null }).data).toEqual({ text: 'hi' });
  });

  test('rejects empty text, bad threadId and unknown fields', () => {
    expect(fields(validateMessage({ text: '   ', threadId: 'x', to: 1 }).errors)).toEqual(['text', 'threadId', 'to']);
    expect(fields(validateMessage({ text: 'a'.repeat(2001) }).errors)).toEqual(['text']);
  });
});

describe('password hashing', () => {
  test('verifies the right password only', async () => {
    const stored = await hashPassword('correct horse');
    expect(stored).toMatch(/^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
    expect(await verifyPassword('correct horse', stored)).toBe(true);
    expect(await verifyPassword('wrong', stored)).toBe(false);
    expect(await verifyPassword('x', null)).toBe(false);
  });
});
