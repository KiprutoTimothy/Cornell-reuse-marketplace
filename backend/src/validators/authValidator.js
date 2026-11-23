// Validation for auth and messaging request bodies (Backend 3).
// Pure functions. Each returns { data, errors } like listingValidator.js:
// `data` holds cleaned values, `errors` lists every { field, message }.
const AUTH_LIMITS = Object.freeze({
  NAME_MAX: 100,
  EMAIL_MAX: 254,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  MESSAGE_MAX: 2000,
});

const CORNELL_EMAIL = /^[^@\s]+@cornell\.edu$/;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function start(body, allowed) {
  if (!isPlainObject(body)) {
    return { ok: false, result: { data: {}, errors: [{ field: 'body', message: 'Request body must be a JSON object.' }] } };
  }
  const errors = Object.keys(body)
    .filter((k) => !allowed.includes(k))
    .map((k) => ({ field: k, message: `Unknown field: ${k}.` }));
  return { ok: true, errors };
}

function checkEmail(v, errors) {
  if (typeof v !== 'string' || !v.trim()) {
    errors.push({ field: 'email', message: 'Cornell email is required.' });
    return undefined;
  }
  const email = v.trim().toLowerCase();
  if (email.length > AUTH_LIMITS.EMAIL_MAX || !CORNELL_EMAIL.test(email)) {
    errors.push({ field: 'email', message: 'Please use a valid @cornell.edu email address.' });
    return undefined;
  }
  return email;
}

function validateRegister(body) {
  const s = start(body, ['name', 'email', 'password']);
  if (!s.ok) return s.result;
  const { errors } = s;
  const data = {};

  if (typeof body.name !== 'string' || !body.name.trim()) {
    errors.push({ field: 'name', message: 'Name is required.' });
  } else if (body.name.trim().length > AUTH_LIMITS.NAME_MAX) {
    errors.push({ field: 'name', message: `Name must be at most ${AUTH_LIMITS.NAME_MAX} characters.` });
  } else {
    data.name = body.name.trim();
  }

  data.email = checkEmail(body.email, errors);

  const { PASSWORD_MIN: min, PASSWORD_MAX: max } = AUTH_LIMITS;
  if (typeof body.password !== 'string' || body.password.length < min || body.password.length > max) {
    errors.push({ field: 'password', message: `Password must be ${min} to ${max} characters.` });
  } else {
    data.password = body.password;
  }

  return { data, errors };
}

function validateLogin(body) {
  const s = start(body, ['email', 'password']);
  if (!s.ok) return s.result;
  const { errors } = s;
  const data = {};

  if (typeof body.email !== 'string' || !body.email.trim()) {
    errors.push({ field: 'email', message: 'Cornell email is required.' });
  } else {
    data.email = body.email.trim().toLowerCase();
  }
  if (typeof body.password !== 'string' || !body.password) {
    errors.push({ field: 'password', message: 'Password is required.' });
  } else {
    data.password = body.password;
  }

  return { data, errors };
}

function validateMessage(body) {
  const s = start(body, ['text', 'threadId']);
  if (!s.ok) return s.result;
  const { errors } = s;
  const data = {};

  if (typeof body.text !== 'string' || !body.text.trim()) {
    errors.push({ field: 'text', message: 'Message cannot be empty.' });
  } else if (body.text.trim().length > AUTH_LIMITS.MESSAGE_MAX) {
    errors.push({ field: 'text', message: `Message must be at most ${AUTH_LIMITS.MESSAGE_MAX} characters.` });
  } else {
    data.text = body.text.trim();
  }

  if (body.threadId !== undefined && body.threadId !== null) {
    if (!Number.isSafeInteger(body.threadId) || body.threadId <= 0) {
      errors.push({ field: 'threadId', message: 'threadId must be a positive integer.' });
    } else {
      data.threadId = body.threadId;
    }
  }

  return { data, errors };
}

module.exports = { validateRegister, validateLogin, validateMessage, AUTH_LIMITS };
