import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const PUBLIC = new Set(['snapshot', 'identity.resolve', 'identity.profile', 'quiz.answer', 'game.create', 'game.mine', 'game.join', 'game.get', 'game.move', 'game.leave']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
Deno.serve(async (req: Request) => {
 if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
 const requestId = crypto.randomUUID();
 if (req.method !== 'POST') return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST.', requestId } }, 405);
 try {
  const text = await req.text(); if (text.length > 700000) return json({ error: { code: 'TOO_LARGE', message: 'Request must be smaller than 700 KB.', requestId } }, 413);
  const body = JSON.parse(text); const { action, eventId, payload = {}, requestId: idempotencyKey } = body;
  if (typeof action !== 'string' || !/^[a-z]+\.[a-z]+$/.test(action) && action !== 'snapshot' || eventId && !UUID.test(eventId) || idempotencyKey && !UUID.test(idempotencyKey) || !payload || typeof payload !== 'object' || Array.isArray(payload)) return json({ error: { code: 'INVALID_REQUEST', message: 'Invalid action, event or request key.', requestId } }, 400);
  const tooLong = (value: unknown): boolean => typeof value === 'string' ? value.length > 8000 : Array.isArray(value) ? value.length > 500 || value.some(tooLong) : value !== null && typeof value === 'object' ? Object.values(value).some(tooLong) : false;
  if (tooLong(payload)) return json({ error: { code: 'INVALID_FIELDS', message: 'A field or batch exceeds its size limit.', requestId } }, 400);
  const session = req.headers.get('x-participant-session') || '';
  if (session && !/^[a-f0-9]{64}$/.test(session)) return json({ error: { code: 'INVALID_SESSION', message: 'Invalid participant session.', requestId } }, 401);
  let actor: string | null = null;
  const bearer = req.headers.get('Authorization')?.replace(/^Bearer /i, '');
  if (bearer && bearer !== Deno.env.get('SUPABASE_ANON_KEY')) { const { data, error } = await admin.auth.getUser(bearer); if (!error && data.user) actor = data.user.id; }
  if (!PUBLIC.has(action) && !actor) return json({ error: { code: 'AUTH_REQUIRED', message: 'Please sign in to continue.', requestId } }, 401);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + ':' + action + ':' + (actor || session))))).map(v => v.toString(16).padStart(2, '0')).join('');
  const { data: allowed, error: rateError } = await admin.rpc('connect_rate', { k: hash, lim: action === 'identity.resolve' ? 20 : action === 'snapshot' ? (actor || session ? 120 : 3000) : 90 });
  if (rateError) { console.error('Connect rate limiter unavailable', requestId); return json({ error: { code: 'UNAVAILABLE', message: 'Service temporarily unavailable.', requestId } }, 503); }
  if (!allowed) return json({ error: { code: 'RATE_LIMIT', message: 'Too many requests. Please wait a minute.', requestId } }, 429);
  const { data, error } = await admin.rpc('connect_dispatch', { a: action, e: eventId || null, u: actor, s: session || null, b: payload, rid: idempotencyKey || null });
  if (error) { const [code, ...message] = error.message.split(':'); const known = /^[A-Z_]+$/.test(code); console.error('Connect request rejected', requestId, known ? code : error.code); return json({ error: { code: known ? code : 'REQUEST_REJECTED', message: known ? message.join(':').trim() : 'Request rejected. Check your fields, permissions and current state.', requestId } }, known && code === 'FORBIDDEN' ? 403 : 400); }
  return json({ data, meta: { requestId, version: 1 } });
 } catch { console.error('Invalid Connect request', requestId); return json({ error: { code: 'INVALID_REQUEST', message: 'Unable to process this request. Check your connection and try again.', requestId } }, 400); }
});
