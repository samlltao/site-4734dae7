import { planResponse } from './backend/plan.mjs';

const cspManifestCache = new WeakMap();

export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith('/index.html')) path = path.slice(0, -11);
  else if (path.endsWith('.html')) path = path.slice(0, -5);
  while (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path || '/';
}
export function referrerPolicyFor(requestUrl) {
  try { const h = new URL(requestUrl).hostname.toLowerCase(); return h === 'workers.dev' || h.endsWith('.workers.dev') ? 'same-origin' : 'strict-origin-when-cross-origin'; } catch { return 'same-origin'; }
}
export function httpsRedirectFor(requestUrl) {
  try { const u = new URL(requestUrl); const h = u.hostname.toLowerCase(); if (u.protocol !== 'http:' || h === 'localhost' || h.endsWith('.localhost') || /^[\d.]+$/.test(h) || h.startsWith('[')) return null; u.protocol = 'https:'; return u.toString(); } catch { return null; }
}
export function httpsRedirectStatus(method) { return method === 'GET' || method === 'HEAD' ? 301 : 308; }
export function permanentRedirectStatus(status) { return status === 307 ? 308 : status; }
export function cacheControlFor(pathname, status) { return (status === 200 || status === 304) && (pathname.startsWith('/_next/static/') || pathname.startsWith('/__shipsite/static/')) ? 'public, max-age=31536000, immutable' : null; }

async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== 'production' || request.method !== 'GET' || url.href.includes('?') ||
      request.headers.has('Authorization') || request.headers.has('Range') ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    if (url.origin !== new URL(env.NEXT_PUBLIC_SITE_URL).origin) return response;
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get('X-Shipsite-Style') === '1' && /^text\/css\b/i.test(old.headers.get('Content-Type'))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get('Content-Type')) &&
        !response.headers.has('Set-Cookie') && !/private|no-store/i.test(response.headers.get('Cache-Control'))) {
      const copy = new Response(response.clone().body, { headers: {
        'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=2592000, immutable', 'X-Shipsite-Style': '1',
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
}

const eventNamePattern = /^[a-z][a-z0-9_]{1,39}$/;
const eventHits = new Map();
function visitorKey(request) {
  return request.headers.get('x-shipsite-qa-visit') || request.headers.get('cf-connecting-ip') || 'anonymous';
}
function rateLimited(key) {
  const now = Date.now();
  const hits = (eventHits.get(key) || []).filter((at) => now - at < 60000);
  if (hits.length >= 60) { eventHits.set(key, hits); return true; }
  hits.push(now); eventHits.set(key, hits);
  if (eventHits.size > 5000) eventHits.clear();
  return false;
}
async function recordEvent(request, env) {
  if (rateLimited(visitorKey(request))) return json({ error: 'rate_limited', message: '请求过于频繁，请稍后再试。' }, 429);
  const data = await body(request);
  const name = String(data.name || '');
  const pagePath = String(data.path || '/').slice(0, 300);
  if (!eventNamePattern.test(name)) return json({ error: 'invalid_request', message: '无效的事件名称。' }, 400);
  if (!pagePath.startsWith('/')) return json({ error: 'invalid_request', message: '无效的页面路径。' }, 400);
  const source = data.props && typeof data.props === 'object' && !Array.isArray(data.props) ? data.props : {};
  const props = {};
  for (const [key, value] of Object.entries(source).slice(0, 12)) {
    const cleanKey = String(key).slice(0, 40);
    if (typeof value === 'string') props[cleanKey] = value.slice(0, 120);
    else if (typeof value === 'number' || typeof value === 'boolean') props[cleanKey] = value;
  }
  const encoded = JSON.stringify(props);
  if (encoded.length > 2000) return json({ error: 'invalid_request', message: '事件内容过大。' }, 400);
  if (!env.DB) return missing();
  try {
    await env.DB.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at) VALUES (?,?,?,?,?)')
      .bind('evt_' + id().replace(/-/g, '').slice(0, 16), name, pagePath, encoded, new Date().toISOString()).run();
    if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM shipsite_events WHERE occurred_at < ?').bind(new Date(Date.now() - 90 * 86400000).toISOString()).run();
  } catch { /* analytics must never break the page */ }
  return json({ ok: true }, 202);
}

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const id = () => crypto.randomUUID();
async function body(request) { try { return await request.json(); } catch { return {}; } }
function missing() { return json({ error: 'not_configured', message: '此功能尚未连接，请稍后再试。' }, 503); }

async function api(request, env, url) {
  const path = url.pathname;
  if (path === '/api/_site/contact' && request.method === 'POST') {
    const data = await body(request); const email = String(data.email || '').trim(); const message = String(data.message || '').trim();
    if (!email || !message || message.length > 4000) return json({ error: 'invalid_request', message: '请填写有效的邮箱和留言。' }, 400);
    if (!env.DB) return missing();
    await env.DB.prepare('INSERT INTO shipsite_contact_messages (id,created_at,email,name,message,order_ref) VALUES (?,?,?,?,?,?)').bind(id(), new Date().toISOString(), email, String(data.name || '').slice(0, 100), message, String(data.orderRef || '')).run();
    return json({ ok: true, message: '留言已保存，我们会通过邮箱回复。' });
  }
  if (path === '/api/_site/events' && request.method === 'POST') return recordEvent(request, env);
  if (path === '/api/pay/plan' && request.method === 'GET') return json(planResponse());
  if (path === '/api/auth/me' && request.method === 'GET') return json({ authenticated: false, user: null });
  if (path === '/api/auth/google/start' || path === '/api/auth/google/callback') return missing();
  if (path === '/api/auth/logout' && request.method === 'POST') return json({ ok: true });
  if (path === '/api/pay/checkout' || path === '/api/pay/portal' || path === '/api/pay/orders' || path === '/api/pay/webhook') return missing();
  if (path.startsWith('/api/pay/orders/')) return missing();
  return json({ error: 'not_found', message: '找不到此接口。' }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const secure = httpsRedirectFor(request.url);
    if (secure) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secure } });
    const url = new URL(request.url);
    let response;
    if (url.pathname.startsWith('/api/')) response = await api(request, env, url);
    else response = await retainedStyle(request, await env.ASSETS.fetch(request), env, ctx);
    const headers = new Headers(response.headers);
    const cache = cacheControlFor(url.pathname, response.status); if (cache) headers.set('Cache-Control', cache);
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'text/plain; charset=utf-8');
    const preview = env.SHIPSITE_ENVIRONMENT === 'preview';
    headers.set('Content-Security-Policy', `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com`);
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload'); headers.set('X-Content-Type-Options', 'nosniff'); headers.set('Referrer-Policy', referrerPolicyFor(request.url)); headers.set('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
    if (!preview) headers.set('X-Frame-Options', 'DENY'); else headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(response.body, { status: permanentRedirectStatus(response.status), headers });
  }
};
