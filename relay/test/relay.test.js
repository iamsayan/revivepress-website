import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const BASE = 'https://api.wprevivepress.com';
const TOKEN = 'Ab3dEf6hIj9kLm2nOp5qRs8tUv1wXy4z'; // 32 chars, like wp_generate_password( 32, false, false ).

/** URL-safe base64 without padding, like the plugin's auth_state(). */
const site = ( adminUrl ) => Buffer.from( adminUrl, 'utf8' ).toString( 'base64' ).replace( /\+/g, '-' ).replace( /\//g, '_' ).replace( /=+$/, '' );
const state = ( adminUrl, token = TOKEN ) => site( adminUrl ) + ( token ? '.' + token : '' );
const get = ( path, method = 'GET' ) => worker.fetch( new Request( BASE + path, { method } ) );
const target = ( res ) => new URL( res.headers.get( 'Location' ) );

const SOCIAL = {
	facebook: 'wpar_add_facebook_account',
	instagram: 'wpar_add_instagram_account',
	threads: 'wpar_add_threads_account',
	linkedin: 'wpar_add_linkedin_account',
	pinterest: 'wpar_add_pinterest_account',
	'google-business': 'wpar_add_google_business_account',
};

for ( const [ route, action ] of Object.entries( SOCIAL ) ) {
	test( `/auth/${ route } forwards the code and token`, async () => {
		const res = await get( `/auth/${ route }?code=AQB%2Bx%2F1&state=${ state( 'https://example.com/wp-admin/' ) }` );
		assert.equal( res.status, 302 );
		assert.equal( res.headers.get( 'Cache-Control' ), 'no-store' );
		assert.equal( res.headers.get( 'Referrer-Policy' ), 'no-referrer' );
		const to = target( res );
		assert.equal( to.origin + to.pathname, 'https://example.com/wp-admin/admin-post.php' );
		assert.equal( to.searchParams.get( 'action' ), action );
		assert.equal( to.searchParams.get( 'auth_code' ), 'AQB+x/1' );
		assert.equal( to.searchParams.get( 'rvp_state' ), TOKEN );
		assert.equal( to.searchParams.has( 'code' ), false );
	} );
}

for ( const route of [ 'twitter', 'tumblr' ] ) {
	test( `/auth/${ route } forwards the OAuth 1.0a pair`, async () => {
		const res = await get( `/auth/${ route }?state=${ state( 'https://example.com/wp-admin/' ) }&oauth_token=tok&oauth_verifier=ver` );
		const to = target( res );
		assert.equal( to.searchParams.get( 'action' ), `wpar_add_${ route }_account` );
		assert.equal( to.searchParams.get( 'oauth_token' ), 'tok' );
		assert.equal( to.searchParams.get( 'oauth_verifier' ), 'ver' );
		assert.equal( to.searchParams.get( 'rvp_state' ), TOKEN );
	} );
}

test( '/auth/google forwards code or error to the Search Console callback', async () => {
	let to = target( await get( `/auth/google?code=4%2F0Ab&scope=x&state=${ state( 'https://example.com/wp-admin/' ) }` ) );
	assert.equal( to.searchParams.get( 'action' ), 'rvp_seo_google_callback' );
	assert.equal( to.searchParams.get( 'code' ), '4/0Ab' );
	assert.equal( to.searchParams.has( 'scope' ), false );

	to = target( await get( `/auth/google?error=access_denied&state=${ state( 'https://example.com/wp-admin/' ) }` ) );
	assert.equal( to.searchParams.get( 'error' ), 'access_denied' );
	assert.equal( to.searchParams.has( 'code' ), false );
} );

test( 'Search Console and Google Business refuse a state with no token', async () => {
	for ( const route of [ 'google', 'google-business' ] ) {
		const res = await get( `/auth/${ route }?code=x&state=${ state( 'https://example.com/wp-admin/', '' ) }` );
		assert.equal( res.status, 400, route );
	}
} );

test( 'older plugin versions: plain base64 with no token, "+" turned into a space', async () => {
	// Plain base64 of this URL contains '+' and '/'.
	const admin = 'https://example.com/~ü>?/wp-admin/'.replace( '?', '' );
	const plain = Buffer.from( admin, 'utf8' ).toString( 'base64' );
	assert.match( plain, /[+/]/ );
	const sent = encodeURIComponent( plain ).replace( /%2B/g, '+' ); // '+' arrives as a space.
	const res = await get( `/auth/facebook?code=c&state=${ sent }` );
	assert.equal( res.status, 302 );
	const to = target( res );
	assert.equal( decodeURIComponent( to.pathname ), '/~ü>/wp-admin/admin-post.php' );
	assert.equal( to.searchParams.has( 'rvp_state' ), false );
} );

test( 'a cancelled sign-in still goes back, without empty values', async () => {
	const to = target( await get( `/auth/facebook?error=access_denied&code=&state=${ state( 'http://site.test/sub/wp-admin/' ) }` ) );
	assert.equal( to.href.split( '?' )[ 0 ], 'http://site.test/sub/wp-admin/admin-post.php' );
	assert.equal( to.searchParams.has( 'auth_code' ), false );
	assert.equal( to.searchParams.get( 'rvp_state' ), TOKEN );
} );

test( 'values that need encoding stay intact', async () => {
	const to = target( await get( `/auth/linkedin?code=${ encodeURIComponent( 'a b&c=d#e' ) }&state=${ state( 'https://example.com/wp-admin/' ) }` ) );
	assert.equal( to.searchParams.get( 'auth_code' ), 'a b&c=d#e' );
	assert.equal( [ ...to.searchParams.keys() ].join(), 'action,auth_code,rvp_state' );
} );

test( 'unsafe or malformed state is refused', async () => {
	const bad = [
		'',
		state( 'javascript:alert(1)//' ),
		state( 'ftp://example.com/wp-admin/' ),
		state( 'https://example.com/wp-admin' ), // No trailing slash.
		state( 'https://example.com/wp-admin/?x=1/' ),
		state( 'https://example.com/wp-admin/#x/' ),
		state( 'https://user:pass@example.com/wp-admin/' ),
		state( 'https://example.com/wp admin/' ),
		state( 'https://example.com\\@evil.test/' ),
		state( 'https:evil.test/' ),
		state( '//evil.test/' ),
		state( 'https://example.com/wp-admin/', 'short' ),
		state( 'https://example.com/wp-admin/', 'bad-chars-in-token-here' ),
		site( 'https://example.com/wp-admin/' ) + '.' + 'a'.repeat( 65 ),
		'!!!.' + TOKEN,
		'A.' + TOKEN, // Impossible base64 length.
		Buffer.from( [ 0xff, 0xfe, 0x2f ] ).toString( 'base64' ) + '.' + TOKEN, // Not UTF-8.
		'x'.repeat( 2049 ),
	];
	for ( const value of bad ) {
		const res = await get( `/auth/facebook?code=c&state=${ encodeURIComponent( value ) }` );
		assert.equal( res.status, 400, value.slice( 0, 60 ) );
		assert.equal( res.headers.get( 'Location' ), null );
		assert.deepEqual( await res.json(), { message: 'Invalid or missing state.' } );
	}
} );

test( 'old .php and trailing-slash forms still work', async () => {
	for ( const path of [ '/auth/facebook.php', '/auth/facebook/' ] ) {
		const res = await get( `${ path }?code=c&state=${ state( 'https://example.com/wp-admin/' ) }` );
		assert.equal( res.status, 302, path );
	}
} );

test( 'success page names only known networks and closes itself', async () => {
	let res = await get( '/auth/success?provider=google_business' );
	assert.equal( res.status, 200 );
	assert.equal( res.headers.get( 'X-Frame-Options' ), 'DENY' );
	assert.match( res.headers.get( 'Content-Security-Policy' ), /frame-ancestors 'none'/ );
	let html = await res.text();
	assert.match( html, /<h1>Google Business Profile connected<\/h1>/ );
	assert.match( html, /window\.close\(\)/ );

	res = await get( '/auth/success?provider=%3Cscript%3Ealert(1)%3C%2Fscript%3E' );
	html = await res.text();
	assert.match( html, /<h1>Connected<\/h1>/ );
	assert.doesNotMatch( html, /alert\(1\)/ );
} );

test( 'old redirects and root', async () => {
	assert.equal( ( await get( '/go/social?provider=facebook' ) ).headers.get( 'Location' ), 'https://developers.facebook.com/apps/' );
	assert.equal( ( await get( '/go/roadmap.php' ) ).headers.get( 'Location' ), 'https://app.loopedin.io/revivepress' );
	assert.equal( ( await get( '/free-demo.php' ) ).status, 302 );
	assert.equal( ( await get( '/demo-auto-login' ) ).status, 302 );
	assert.equal( ( await get( '/go/social?provider=nope' ) ).status, 404 );
	assert.deepEqual( await ( await get( '/' ) ).json(), { message: 'Welcome to RevivePress API.' } );
	assert.equal( ( await get( '/auth/' ) ).status, 404 );
	assert.equal( ( await get( '/auth/constructor' ) ).status, 404 );
	assert.equal( ( await get( '/auth/__proto__' ) ).status, 404 );
	assert.equal( ( await get( '/wp-login.php' ) ).status, 404 );
	assert.equal( ( await get( '/auth/facebook', 'POST' ) ).status, 405 );
	assert.equal( ( await get( `/auth/facebook?code=c&state=${ state( 'https://example.com/wp-admin/' ) }`, 'HEAD' ) ).status, 302 );
} );
