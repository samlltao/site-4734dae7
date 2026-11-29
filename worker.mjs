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
  if (path === '/api/pay/plan' && request.method === 'GET') return json({ plans: [{ id: 'enhanced-print-kit', name: '增强打印套件', amount_usd: 3.99, type: 'one_time', max_boards: 12, entitlement: '冻结版本与增强打印参数' }], publicSalesAllowed: false });
  if (path === '/api/auth/me' && request.method === 'GET') return json({ authenticated: false, user: null });
  if (path === '/api/auth/google/start' || path === '/api/auth/google/callback') return missing();
  if (path === '/api/auth/logout' && request.method === 'POST') return json({ ok: true });
  if (path === '/api/pay/checkout' || path === '/api/pay/portal' || path === '/api/pay/orders' || path === '/api/pay/webhook') return missing();
  if (path.startsWith('/api/pay/orders/')) return missing();
  return json({ error: 'not_found', message: '找不到此接口。' }, 404);
}

export default {
  async fetch(request, env) {
    const secure = httpsRedirectFor(request.url);
    if (secure) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secure } });
    const url = new URL(request.url);
    let response;
    if (url.pathname.startsWith('/api/')) response = await api(request, env, url);
    else response = await env.ASSETS.fetch(request);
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
