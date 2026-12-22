/* global process */
import { ipAddress } from '@vercel/functions/headers';

// Vercel runs this server-side, before the SPA fallback in vercel.json.
export const config = { matcher: '/__clerk/:path*' };

const origin = 'https://workit-neon.vercel.app';
const prefix = '/__clerk';
const upstream = 'https://frontend-api.clerk.dev';

export default async function middleware(request) {
  const url = new URL(request.url);
  const secret = process.env.CLERK_SECRET_KEY;
  if (url.origin !== origin || !url.pathname.startsWith(prefix + '/') || !secret?.startsWith('sk_live_')) {
    return new Response(null, { status: 404 });
  }

  const ip = ipAddress(request);
  if (!ip || !/^[a-fA-F0-9:.]{2,45}$/.test(ip)) return new Response(null, { status: 400 });

  // Assign the path separately so a path starting with // cannot change the host.
  const target = new URL(upstream);
  target.pathname = url.pathname.slice(prefix.length);
  target.search = url.search;
  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (name.startsWith('x-vercel-') || name.startsWith('x-forwarded-') ||
        ['host', 'forwarded', 'connection', 'content-length', 'transfer-encoding', 'x-real-ip'].includes(name)) {
      headers.delete(name);
    }
  }
  headers.set('Clerk-Proxy-Url', origin + prefix);
  headers.set('Clerk-Secret-Key', secret);
  headers.set('X-Forwarded-For', ip);
  // Let the browser follow OAuth redirects. Never forward the secret to a redirect target.
  const send = () => fetch(target, {
    method: request.method, headers, body: request.body, redirect: 'manual', duplex: 'half',
  });
  // Only retry static Clerk scripts. Never replay auth requests or OAuth redirects.
  const script = request.method === 'GET' && target.pathname.startsWith('/npm/') && target.pathname.endsWith('.js');
  let response;
  try {
    response = await send();
  } catch (error) {
    if (!script || request.signal.aborted) throw error;
  }
  if (script && (!response || [502, 503, 504].includes(response.status))) {
    await response?.body?.cancel();
    response = await send();
  }
  const out = new Headers(response.headers);
  const location = out.get('location');
  if (location) {
    const redirect = new URL(location, target);
    if (redirect.origin === upstream) {
      out.set('location', origin + prefix + redirect.pathname + redirect.search + redirect.hash);
    }
  }
  out.set('Cache-Control', 'private, no-store');
  out.delete('cdn-cache-control');
  out.delete('vercel-cdn-cache-control');
  return new Response(response.body, { status: response.status, headers: out });
}
