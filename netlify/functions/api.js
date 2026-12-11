const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ALLOWED_ORIGIN = process.env.FRONTEND_URL || 'https://note-taker-amber.vercel.app';

const headersFor = (origin) => ({
  'Access-Control-Allow-Origin': origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Content-Type': 'application/json',
  Vary: 'Origin',
});

exports.handler = async (event) => {
  const origin = event.headers.origin || event.headers.Origin;
  const headers = headersFor(origin);

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Backend is missing Supabase configuration.' }) };
  }

  const path = event.queryStringParameters?.path || '';
  const match = path.match(/^notes(?:\/(\d+))?\/?$/);
  if (!match) return { statusCode: 404, headers, body: JSON.stringify({ error: 'Not found' }) };

  const id = match[1];
  const method = event.httpMethod;
  const body = event.body ? JSON.parse(event.body) : {};
  let requestMethod = method;
  let query = 'select=*';
  let requestBody;

  if (method === 'GET' && !id) query += '&order=updated_at.desc';
  else if (method === 'POST' && !id) {
    requestBody = { title: body.title || '', content: body.content || '' };
  } else if ((method === 'PUT' || method === 'PATCH') && id) {
    requestMethod = 'PATCH';
    query += `&id=eq.${id}`;
    requestBody = { title: body.title || '', content: body.content || '', updated_at: new Date().toISOString() };
  } else if (method === 'DELETE' && id) {
    query += `&id=eq.${id}`;
  } else {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    const keyHeaders = {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json',
      Prefer: method === 'DELETE' ? 'return=minimal' : 'return=representation',
    };
    // New sb_secret keys are API keys, not JWTs. Only legacy service_role keys
    // belong in Authorization as Bearer tokens.
    if (SUPABASE_SERVICE_ROLE_KEY.startsWith('eyJ')) {
      keyHeaders.Authorization = `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`;
    }

    const response = await fetch(`${SUPABASE_URL}/rest/v1/notes?${query}`, {
      method: requestMethod,
      headers: keyHeaders,
      ...(requestBody ? { body: JSON.stringify(requestBody) } : {}),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error('Supabase request failed:', response.status, detail);
      return { statusCode: 502, headers, body: JSON.stringify({ error: 'Database request failed.' }) };
    }

    const data = method === 'DELETE' ? { ok: true } : await response.json();
    const result = Array.isArray(data) && method !== 'GET' ? (data[0] || null) : data;
    return { statusCode: method === 'POST' ? 201 : 200, headers, body: JSON.stringify(result) };
  } catch (error) {
    console.error('API request failed:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal server error.' }) };
  }
};
