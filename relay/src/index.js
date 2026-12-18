/**
 * RevivePress OAuth relay: api.wprevivepress.com as a Cloudflare Worker.
 *
 * Replaces the old PHP site (auth/*.php, go/*.php, demo redirects) one route
 * for one route, so no installed copy of the plugin and no app registered
 * with a network has to change.
 *
 * What it does: a network sends the browser back to /auth/<provider> after
 * the user approves (or cancels) a connection. The OAuth `state` carries
 * `<site>.<token>`:
 *
 *  - <site>  the admin URL of the WordPress site that started the flow,
 *            URL-safe base64 (older plugin versions send plain base64 and
 *            no token, which the social routes still accept);
 *  - <token> a one-time value the plugin checks on return (`rvp_state`).
 *
 * The relay only ever redirects to `<site>admin-post.php` on a plain
 * http(s) admin URL, with every value URL-encoded. It holds no secrets and
 * stores nothing: each site exchanges the code itself with its own app keys.
 */

/** OAuth callbacks: route => [admin-post action, { outgoing: incoming }, needs token]. */
const RELAYS = {
	facebook: [ 'wpar_add_facebook_account', { auth_code: 'code' } ],
	instagram: [ 'wpar_add_instagram_account', { auth_code: 'code' } ],
	threads: [ 'wpar_add_threads_account', { auth_code: 'code' } ],
	linkedin: [ 'wpar_add_linkedin_account', { auth_code: 'code' } ],
	pinterest: [ 'wpar_add_pinterest_account', { auth_code: 'code' } ],
	'google-business': [ 'wpar_add_google_business_account', { auth_code: 'code' }, true ],
	twitter: [ 'wpar_add_twitter_account', { oauth_token: 'oauth_token', oauth_verifier: 'oauth_verifier' } ],
	tumblr: [ 'wpar_add_tumblr_account', { oauth_token: 'oauth_token', oauth_verifier: 'oauth_verifier' } ],
	// Search Console: a code is never forwarded without the one-time token.
	google: [ 'rvp_seo_google_callback', { code: 'code', error: 'error' }, true ],
};

/** Names shown on the success page; any other `provider` value is ignored. */
const PROVIDER_NAMES = {
	facebook: 'Facebook',
	instagram: 'Instagram',
	threads: 'Threads',
	linkedin: 'LinkedIn',
	pinterest: 'Pinterest',
	tumblr: 'Tumblr',
	twitter: 'X',
	x: 'X',
	google: 'Google',
	google_business: 'Google Business Profile',
	'google-business': 'Google Business Profile',
};

/** Developer consoles, for links in older plugin versions (/go/social). */
const DEV_CONSOLES = {
	facebook: 'https://developers.facebook.com/apps/',
	twitter: 'https://developer.x.com/en/portal/dashboard',
	linkedin: 'https://www.linkedin.com/developers/apps/',
	pinterest: 'https://developers.pinterest.com/apps/',
	tumblr: 'https://www.tumblr.com/oauth/apps',
};

/** Fixed redirects kept from the old site. */
const FIXED = {
	'/go/roadmap': 'https://app.loopedin.io/revivepress',
	'/demo-auto-login': 'https://demo.wprevivepress.com/?revivepress_auto_login',
	'/premium-demo': 'https://demo.wprevivepress.com/?revivepress_auto_login',
	'/free-demo': 'https://tastewp.com/new/?pre-installed-plugin-slug=wp-auto-republish&redirect=admin.php%3Fpage%3Drevivepress&ni=true',
	'/demo-auto-login-free': 'https://app.instawp.io/launch?t=revivepress-lite',
};

const NO_STORE = { 'Cache-Control': 'no-store' };

export default {
	/**
	 * @param {Request} request
	 * @returns {Response}
	 */
	fetch( request ) {
		if ( 'GET' !== request.method && 'HEAD' !== request.method ) {
			return new Response( 'Method not allowed.', { status: 405, headers: { Allow: 'GET, HEAD', ...NO_STORE } } );
		}

		const url = new URL( request.url );
		// The old server answered both /auth/facebook and /auth/facebook.php.
		const path = url.pathname.replace( /\.php$/, '' ).replace( /\/+$/, '' ) || '/';

		if ( '/' === path || '/index' === path ) {
			return json( 200, { message: 'Welcome to RevivePress API.' } );
		}

		if ( path.startsWith( '/auth/' ) ) {
			const route = path.slice( 6 );

			if ( 'success' === route ) {
				return successPage( param( url, 'provider' ) );
			}

			if ( Object.hasOwn( RELAYS, route ) ) {
				const [ action, mapping, needsToken ] = RELAYS[ route ];
				return relay( url, action, mapping, Boolean( needsToken ) );
			}
		}

		if ( '/go/social' === path ) {
			const target = DEV_CONSOLES[ param( url, 'provider' ) ];
			if ( target ) {
				return Response.redirect( target, 302 );
			}
		}

		if ( Object.hasOwn( FIXED, path ) ) {
			return Response.redirect( FIXED[ path ], 302 );
		}

		return new Response( 'No routes found!', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } } );
	},
};

/**
 * Last value of a query parameter, trimmed ('' when missing). PHP's $_GET,
 * which the old relay read, also kept the last of repeated keys.
 *
 * @param {URL}    url
 * @param {string} key
 * @returns {string}
 */
function param( url, key ) {
	const values = url.searchParams.getAll( key );
	return values.length ? values[ values.length - 1 ].trim() : '';
}

/**
 * Send the browser on to the site's admin-post.php handler.
 *
 * When the network sent no code (the user cancelled), the browser still goes
 * back, without the empty values, so the plugin can say so.
 *
 * @param {URL}     url
 * @param {string}  action     admin-post action.
 * @param {Object}  mapping    Outgoing parameter => incoming parameter.
 * @param {boolean} needsToken Refuse the legacy token-less state.
 * @returns {Response}
 */
function relay( url, action, mapping, needsToken ) {
	const state = parseState( param( url, 'state' ) );
	if ( ! state || ( needsToken && '' === state.token ) ) {
		return json( 400, { message: 'Invalid or missing state.' } );
	}

	const query = new URLSearchParams( { action } );
	for ( const [ out, from ] of Object.entries( mapping ) ) {
		const value = param( url, from );
		if ( '' !== value ) {
			query.set( out, value );
		}
	}
	if ( '' !== state.token ) {
		query.set( 'rvp_state', state.token );
	}

	// URLSearchParams writes spaces as '+', which PHP reads back as spaces.
	return new Response( null, {
		status: 302,
		headers: {
			Location: state.site + 'admin-post.php?' + query.toString(),
			'Referrer-Policy': 'no-referrer',
			...NO_STORE,
		},
	} );
}

/**
 * Split and check `state`.
 *
 * @param {string} state
 * @returns {{site: string, token: string}|null}
 */
function parseState( state ) {
	if ( '' === state || state.length > 2048 ) {
		return null;
	}

	let site = state;
	let token = '';
	const dot = state.lastIndexOf( '.' );
	if ( -1 !== dot ) {
		site = state.slice( 0, dot );
		token = state.slice( dot + 1 );
	}

	if ( '' !== token && ! /^[A-Za-z0-9]{16,64}$/.test( token ) ) {
		return null;
	}

	// Legacy plain base64 can lose '+' to a space in transit; URL-safe
	// base64 uses '-' and '_'. Normalise both, then pad.
	// Plain base64 may also arrive padded.
	site = site.replace( / /g, '+' ).replace( /-/g, '+' ).replace( /_/g, '/' ).replace( /={1,2}$/, '' );
	if ( ! /^[A-Za-z0-9+/]+$/.test( site ) || 1 === site.length % 4 ) {
		return null;
	}
	site += '='.repeat( ( 4 - ( site.length % 4 ) ) % 4 );

	let decoded;
	try {
		const bytes = Uint8Array.from( atob( site ), ( c ) => c.charCodeAt( 0 ) );
		decoded = new TextDecoder( 'utf-8', { fatal: true } ).decode( bytes );
	} catch {
		return null;
	}

	const admin = adminUrl( decoded );
	return admin ? { site: admin, token } : null;
}

/**
 * A plain http(s) URL ending in a slash, with no credentials, query,
 * fragment, whitespace, backslash or control characters; normalised.
 *
 * @param {string} value
 * @returns {string|null}
 */
function adminUrl( value ) {
	if (
		value.length > 1024 ||
		! /^https?:\/\/[^/]/i.test( value ) ||
		/[\s\x00-\x1f\x7f\\?#]/.test( value ) ||
		! value.endsWith( '/' )
	) {
		return null;
	}

	let parsed;
	try {
		parsed = new URL( value );
	} catch {
		return null;
	}

	if (
		( 'http:' !== parsed.protocol && 'https:' !== parsed.protocol ) ||
		'' === parsed.hostname ||
		'' !== parsed.username ||
		'' !== parsed.password ||
		! parsed.href.endsWith( '/' )
	) {
		return null;
	}

	return parsed.href;
}

/**
 * @param {number} status
 * @param {Object} body
 * @returns {Response}
 */
function json( status, body ) {
	return new Response( JSON.stringify( body, null, 4 ), {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE },
	} );
}

/**
 * The page the plugin sends the sign-in popup to once accounts are saved.
 * The settings screen reloads when the popup closes.
 *
 * @param {string} provider
 * @returns {Response}
 */
function successPage( provider ) {
	// Only fixed names are ever written into the page.
	const name = PROVIDER_NAMES[ provider.toLowerCase() ] || '';
	const heading = name ? `${ name } connected` : 'Connected';

	const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${ heading } · RevivePress</title>
<style>
	:root { color-scheme: light dark; }
	body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f3f5f8; color: #1d2327; font: 16px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
	main { max-width: 26rem; margin: 1.5rem; padding: 2.5rem 2rem; background: #fff; border-radius: 12px; box-shadow: 0 1px 3px rgb(0 0 0 / 0.08); text-align: center; }
	svg { width: 56px; height: 56px; }
	h1 { margin: 1rem 0 0.5rem; font-size: 1.375rem; }
	p { margin: 0; color: #50575e; }
	button { margin-top: 1.5rem; padding: 0.5rem 1.25rem; border: 0; border-radius: 6px; background: #005ae0; color: #fff; font: inherit; cursor: pointer; }
	button:focus-visible { outline: 2px solid #005ae0; outline-offset: 2px; }
	@media (prefers-color-scheme: dark) {
		body { background: #111418; color: #f0f2f4; }
		main { background: #1c2026; box-shadow: none; }
		p { color: #b4bac1; }
	}
</style>
</head>
<body>
<main>
	<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="28" fill="#e3f4e8"/><path d="M17 29l7 7 15-16" fill="none" stroke="#1a7f37" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
	<h1>${ heading }</h1>
	<p>This window closes by itself in a few seconds, and RevivePress shows the new account.</p>
	<button type="button" onclick="window.close()">Close window</button>
</main>
<script>setTimeout(function () { window.close(); }, 3000);</script>
</body>
</html>`;

	return new Response( html, {
		status: 200,
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
			'X-Frame-Options': 'DENY',
			'Referrer-Policy': 'no-referrer',
			...NO_STORE,
		},
	} );
}
