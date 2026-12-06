#!/usr/bin/env node
// Post-deploy smoke test for the live app. Run from the repo root:
//
//   node scripts/smoke-test.mjs
//
// Override the URLs to test another deployment:
//
//   API_URL=https://... CLIENT_URL=https://... node scripts/smoke-test.mjs
//
// Needs Node 18+ (built-in fetch). Exits with code 1 if any check fails.

const API_URL = (process.env.API_URL ?? 'https://library-management-api-tpi5.onrender.com').replace(/\/$/, '');
const CLIENT_URL = (process.env.CLIENT_URL ?? 'https://library-management-system-one-eta-80.vercel.app').replace(/\/$/, '');

const results = [];

async function check(name, fn) {
  const started = Date.now();
  try {
    const detail = await fn();
    results.push({ ok: true, name });
    console.log(`PASS  ${name}${detail ? ` (${detail})` : ''} [${Date.now() - started} ms]`);
  } catch (error) {
    results.push({ ok: false, name });
    console.log(`FAIL  ${name}: ${error.message}`);
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

// The Free plan sleeps when idle; keep trying for up to 2 minutes while it wakes.
async function wakeApi() {
  const deadline = Date.now() + 120_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${API_URL}/`, { signal: AbortSignal.timeout(30_000) });
      if (res.ok) return `status ${res.status}`;
      lastError = new Error(`status ${res.status}`);
    } catch (error) {
      lastError = error;
    }
    process.stdout.write('      API still waking up, retrying in 5 s...\n');
    await new Promise((resolve) => setTimeout(resolve, 5_000));
  }
  throw new Error(`API did not respond within 2 minutes (${lastError?.message})`);
}

async function getJson(path) {
  const res = await fetch(`${API_URL}${path}`);
  expect(res.ok, `GET ${path} returned ${res.status}`);
  return res.json();
}

async function preflight(origin) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,authorization',
    },
  });
  return res.headers.get('access-control-allow-origin');
}

console.log(`API:    ${API_URL}\nClient: ${CLIENT_URL}\n`);

await check('API is awake', wakeApi);

await check('GET /books returns the catalog', async () => {
  const body = await getJson('/books?limit=100');
  const books = Array.isArray(body) ? body : body.data;
  expect(Array.isArray(books) && books.length > 0, 'no books returned');
  return `${books.length} books`;
});

await check('GET /genres returns genres', async () => {
  const genres = await getJson('/genres');
  expect(Array.isArray(genres) && genres.length > 0, 'no genres returned');
  return `${genres.length} genres`;
});

await check('GET /spaces returns study spaces', async () => {
  const spaces = await getJson('/spaces');
  expect(Array.isArray(spaces) && spaces.length > 0, 'no spaces returned');
  return `${spaces.length} spaces`;
});

await check('Login with a wrong password is refused (401)', async () => {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'smoke-test@example.com', password: 'not-a-real-password' }),
  });
  expect(res.status === 401, `expected 401, got ${res.status}`);
});

await check('Librarian-only route without a token is refused (401)', async () => {
  const res = await fetch(`${API_URL}/admin/borrow-requests`);
  expect(res.status === 401, `expected 401, got ${res.status}`);
});

await check('CORS allows the client origin', async () => {
  const allowed = await preflight(CLIENT_URL);
  expect(allowed === CLIENT_URL, `Access-Control-Allow-Origin was ${allowed ?? 'missing'}`);
});

await check('CORS does not allow other origins', async () => {
  const allowed = await preflight('https://not-our-site.example.com');
  expect(allowed !== 'https://not-our-site.example.com' && allowed !== '*', `other origin was allowed (${allowed})`);
});

await check('Client home page loads', async () => {
  const res = await fetch(`${CLIENT_URL}/`);
  expect(res.ok, `status ${res.status}`);
});

await check('Client deep link /books/3 loads (Vercel rewrite)', async () => {
  const res = await fetch(`${CLIENT_URL}/books/3`);
  const html = await res.text();
  expect(res.ok && html.includes('<div id="root">'), `status ${res.status}`);
});

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
