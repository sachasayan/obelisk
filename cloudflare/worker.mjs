const tripsPath = '/simulator/transit/trips';
const tripsUrl = 'https://bustime.ttc.ca/gtfsrt/trips';

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== tripsPath) return env.ASSETS.fetch(request);
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    const upstream = await fetch(tripsUrl, { method: request.method });
    const headers = new Headers(upstream.headers);
    headers.delete('Set-Cookie');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
