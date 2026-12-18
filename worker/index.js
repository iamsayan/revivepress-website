/**
 * wprevivepress.com Worker. The site itself is static files (dist/); this
 * Worker only answers /api/* and hands every other request to them.
 *
 * POST /api/scan  { "url": "https://example.com" }
 *   Reads a WordPress blog's public REST API and returns how many of its
 *   posts have not been updated in 6 months, 1 year and 2 years (the bands
 *   of Content Health in the plugin, with its default 6-month setting),
 *   and its three longest-untouched posts. It asks the blog only for post
 *   counts and those three titles and links.
 *
 *   Nothing is stored or logged. Results are cached for an hour per blog,
 *   and requests are rate-limited per visitor when the SCAN_LIMIT binding
 *   exists (see wrangler.jsonc).
 */

const TIMEOUT_MS = 8000;
const MAX_BODY = 512 * 1024;
const CACHE_SECONDS = 3600;
const USER_AGENT = 'RevivePressContentCheck/1.0 (+https://wprevivepress.com/)';

const json = (body, status = 200, extra = {}) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
	});

const fail = (status, code, message) => json({ ok: false, code, message }, status);

/** True for hosts that must never be fetched: IP literals, local names, single labels. */
export function isBlockedHost(hostname) {
	const h = hostname.toLowerCase().replace(/\.$/, '');
	if (!h.includes('.')) return true;
	if (/^[\d.]+$/.test(h) || h.includes(':') || h.startsWith('[')) return true;
	return /(^|\.)(localhost|local|internal|lan|home|test|invalid|example|onion)$/.test(h);
}

/** Turn what the visitor typed into a safe https/http origin, or null. */
export function normaliseUrl(input) {
	if (typeof input !== 'string') return null;
	let raw = input.trim();
	if (!raw || raw.length > 300) return null;
	if (!/^[a-z][a-z\d+.-]*:\/\//i.test(raw)) raw = `https://${raw}`;
	let url;
	try {
		url = new URL(raw);
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
	if (url.username || url.password || url.port) return null;
	if (isBlockedHost(url.hostname)) return null;
	// Keep a sub-folder install (example.com/blog), drop query and hash.
	const path = url.pathname.replace(/\/+$/, '');
	return `${url.protocol}//${url.hostname}${path}`;
}

async function readCapped(res) {
	const reader = res.body?.getReader();
	if (!reader) return '';
	const chunks = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > MAX_BODY) {
			reader.cancel();
			throw new Error('too-large');
		}
		chunks.push(value);
	}
	const all = new Uint8Array(size);
	let at = 0;
	for (const c of chunks) {
		all.set(c, at);
		at += c.byteLength;
	}
	return new TextDecoder().decode(all);
}

/** Add query parameters to either form of the REST address. */
const withQuery = (api, params) => `${api}${api.includes('?') ? '&' : '?'}${params}`;

async function get(url, opts = {}) {
	const res = await fetch(url, {
		headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
		redirect: 'follow',
		signal: AbortSignal.timeout(TIMEOUT_MS),
		...opts,
	});
	// A redirect must not land somewhere we would refuse to fetch.
	if (isBlockedHost(new URL(res.url || url).hostname)) throw new Error('blocked-redirect');
	return res;
}

/** Number of posts matching a REST query, from the X-WP-Total header. */
async function count(api, query) {
	const res = await get(withQuery(api, `per_page=1&_fields=id${query}`));
	if (!res.ok) throw new Error(`status-${res.status}`);
	res.body?.cancel();
	const total = Number(res.headers.get('X-WP-Total'));
	if (!Number.isFinite(total)) throw new Error('no-total');
	return total;
}

const monthsAgo = (now, months) => {
	const d = new Date(now);
	d.setUTCMonth(d.getUTCMonth() - months);
	return d.toISOString().slice(0, 19);
};

const decode = (s) =>
	String(s ?? '')
		.replace(/<[^>]*>/g, '')
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
		.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
		.replace(/&(amp|lt|gt|quot|#039|apos|nbsp);/g, (m) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#039;': "'", '&apos;': "'", '&nbsp;': ' ' })[m])
		.trim()
		.slice(0, 160);

export async function scan(origin, now = Date.now()) {
	// WordPress answers at /wp-json/ when pretty links are on, and at ?rest_route= when not.
	const bases = [`${origin}/wp-json/wp/v2/posts`, `${origin}/?rest_route=/wp/v2/posts`];
	let api = null;
	let total = 0;
	for (const base of bases) {
		try {
			total = await count(base, '');
			api = base;
			break;
		} catch {
			// Try the next form.
		}
	}
	if (!api) return { ok: false, code: 'no-api', message: 'We could not read this site’s posts. It may not be WordPress, or its REST API is turned off.' };

	const [over6, over12, over24] = await Promise.all([
		count(api, `&modified_before=${monthsAgo(now, 6)}`),
		count(api, `&modified_before=${monthsAgo(now, 12)}`),
		count(api, `&modified_before=${monthsAgo(now, 24)}`),
	]);

	let oldest = [];
	try {
		const res = await get(withQuery(api, 'per_page=3&orderby=modified&order=asc&_fields=link,title,modified_gmt'));
		if (res.ok) {
			const rows = JSON.parse(await readCapped(res));
			if (Array.isArray(rows)) {
				oldest = rows.slice(0, 3).map((p) => ({
					title: decode(p?.title?.rendered) || 'Untitled post',
					link: typeof p?.link === 'string' && /^https?:\/\//.test(p.link) ? p.link : null,
					modified: typeof p?.modified_gmt === 'string' ? p.modified_gmt.slice(0, 10) : null,
				}));
			}
		}
	} catch {
		// The counts are the result; the examples are a bonus.
	}

	const { hostname, pathname } = new URL(origin);
	const site = `${hostname.replace(/^www\./, '')}${pathname === '/' ? '' : pathname}`;
	return {
		ok: true,
		site,
		total,
		bands: {
			fresh: Math.max(0, total - over6),
			aging: Math.max(0, over6 - over12),
			stale: Math.max(0, over12 - over24),
			old: over24,
		},
		oldest,
		checked: new Date(now).toISOString(),
	};
}

async function handleScan(request, env, ctx) {
	if (request.method !== 'POST') return fail(405, 'method', 'Use POST.');

	if (env.SCAN_LIMIT) {
		const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
		const { success } = await env.SCAN_LIMIT.limit({ key: ip });
		if (!success) return fail(429, 'busy', 'Too many checks in a short time. Try again in a minute.');
	}

	let body;
	try {
		body = await request.json();
	} catch {
		return fail(400, 'bad-request', 'Send a JSON body with a url.');
	}
	const origin = normaliseUrl(body?.url);
	if (!origin) return fail(400, 'bad-url', 'Enter the address of a public website, like example.com.');

	const cache = typeof caches !== 'undefined' ? caches.default : null;
	const key = new Request(`https://scan-cache.wprevivepress.com/${encodeURIComponent(origin)}`);
	if (cache) {
		const hit = await cache.match(key);
		if (hit) return hit;
	}

	let result;
	try {
		result = await scan(origin);
	} catch {
		return fail(502, 'unreachable', 'We could not reach this site, or it took too long to answer.');
	}
	if (!result.ok) return fail(422, result.code, result.message);

	const res = json(result, 200, { 'Cache-Control': `public, max-age=${CACHE_SECONDS}` });
	if (cache) ctx?.waitUntil?.(cache.put(key, res.clone()));
	return res;
}

export default {
	async fetch(request, env, ctx) {
		const { pathname } = new URL(request.url);
		if (pathname === '/api/scan' || pathname === '/api/scan/') return handleScan(request, env, ctx);
		if (pathname.startsWith('/api/')) return fail(404, 'not-found', 'No such endpoint.');
		return env.ASSETS.fetch(request);
	},
};
