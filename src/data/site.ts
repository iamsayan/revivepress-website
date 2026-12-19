/**
 * Facts and links used on more than one page. Change them here.
 *
 * The Freemius values are public: they are the ones the checkout and the
 * customer portal already use on the current site (plugin 5789, store 523).
 */
/**
 * Google Analytics 4: the property's Measurement ID, "G-" and ten letters or
 * digits (Google Analytics > Admin > Data streams > the web stream). While it
 * is empty the site loads no analytics, no cookie banner and no "Cookie
 * settings" link. PUBLIC_GA_ID in the build environment, if set, wins.
 */
const GA_MEASUREMENT_ID = 'G-6714WNB4MZ';

/**
 * Cloudflare Web Analytics: the site's beacon token (Cloudflare dashboard >
 * Web Analytics > the site > "Manage site" > JS snippet, the "token" value).
 * It is public: it ends up in every page. Cookieless, so it needs no consent
 * and counts every visitor, also those who decline Google Analytics. While
 * empty, nothing loads. PUBLIC_CF_BEACON in the build environment wins.
 *
 * Use this or the dashboard's "automatic setup", not both: each would count
 * every visit.
 */
const CF_BEACON_TOKEN = '170584b2eb934e4397b263dea6e44e42';

export const ANALYTICS = {
	measurementId: (import.meta.env.PUBLIC_GA_ID as string | undefined) || GA_MEASUREMENT_ID,
	/** Where gtag.js is loaded from. PUBLIC_GTAG_SRC is only for local tests. */
	src: (import.meta.env.PUBLIC_GTAG_SRC as string | undefined) || 'https://www.googletagmanager.com/gtag/js',
	cloudflareToken: ((import.meta.env.PUBLIC_CF_BEACON as string | undefined) || CF_BEACON_TOKEN).trim(),
};

export const LINKS = {
	free: 'https://wordpress.org/plugins/wp-auto-republish/',
	github: 'https://github.com/iamsayan/wp-auto-republish',
	docs: '/docs/',
	freeVsPremiumDocs: '/docs/getting-started/free-vs-premium/',
	/** The portal on Freemius' own site: the fallback when /account/ cannot embed it. */
	account: 'https://customers.freemius.com/store/523?public_key=pk_90179057504ea843f10a6c043caa2',
	accountPage: '/account/',
	trial: 'https://checkout.freemius.com/mode/dialog/plugin/5789/plan/9470/?trial=free',
	demo: 'https://api.wprevivepress.com/premium-demo',
	support: 'https://help.wprevivepress.com/index.php?a=add',
	supportEmail: 'support@wprevivepress.com',
	/** The public roadmap. Its Ideas tab is off on LoopedIn, so link the board itself. */
	ideas: 'https://app.loopedin.io/revivepress#/roadmap',
	changelog: '/docs/help/changelog/',
	affiliate: '/affiliate-program/',
	/** Where existing affiliates see their stats and payouts (Freemius sign-in). */
	affiliateLogin: 'https://customers.freemius.com/store/523/affiliation',
	terms: '/terms/',
	licensingTerms: '/docs/account/licensing-terms/',
	privacy: '/privacy/',
};

/**
 * Customer portal embedded on /account/ (Freemius' customers.freemius.com/js/v1/).
 *
 * Freemius also loads stylesheets from this site by URL, so keep their
 * names and place (public/, served from the root, as on the old site):
 * /customer-portal.css (the customer portal, with /fonts/) and
 * /custom-fs-checkout.css (the checkout). The plugin's own pricing page is styled from the plugin
 * (assets/css/freemius-pricing.css); Freemius' contact form takes no custom CSS.
 */
export const PORTAL = {
	storeId: '523',
	productId: '5789',
	publicKey: 'pk_90179057504ea843f10a6c043caa2',
	/** Must match the dashboard URL set in Freemius: the portal refuses to
	 * talk to any other page, so previews and localhost get the link. */
	pageUrl: 'https://wprevivepress.com/account/',
};

/**
 * Trademark notice in the site and docs footers. The site names and shows
 * the logos of WordPress, WooCommerce, the social networks RevivePress posts
 * to, AI providers and other products, only to say what it works with.
 */
export const TRADEMARKS =
	'WordPress and WooCommerce are trademarks of their respective owners. All other product names, logos and brands mentioned on this site belong to their respective owners and are used only to identify the services RevivePress works with. RevivePress is not affiliated with or endorsed by them.';

export const CHECKOUT = {
	pluginId: '5789',
	planId: '9470',
	publicKey: 'pk_94e7891c5190ae1f9af5110b0f6eb',
};

export type Plan = {
	name: string;
	sites: number;
	label: string;
	annual: { was: string; now: string };
	lifetime: { was: string; now: string };
	note: string;
};

export const PLANS: Plan[] = [
	{
		name: 'Starter',
		sites: 1,
		label: '1 website',
		annual: { was: '39.99', now: '29.99' },
		lifetime: { was: '129.99', now: '89.99' },
		note: 'For one blog or business site.',
	},
	{
		name: 'Business',
		sites: 5,
		label: '5 websites',
		annual: { was: '119.99', now: '99.99' },
		lifetime: { was: '349.99', now: '299.99' },
		note: 'For a small network of sites.',
	},
	{
		name: 'Agency',
		sites: 100,
		label: '100 websites',
		annual: { was: '249.99', now: '199.99' },
		lifetime: { was: '849.99', now: '599.99' },
		note: 'For agencies running client sites.',
	},
];

/**
 * Hand-picked five-star reviews from WordPress.org, shown on the home page
 * after any newer ones the build finds there (data/reviews.ts).
 */
export const REVIEWS: { name: string; text: string; title?: string; date?: string }[] = [
	{
		name: 'Clara Bush',
		text: 'This plugin has allowed me to bring forward, revise, and refresh older blog posts, saving me much time.',
	},
	{
		name: 'Jon Trevelyan',
		text: 'Excellent service. This is just what I wanted … Couldn’t be more happy.',
	},
	{
		name: 'Skelite',
		text: 'It has great features and very simple to set. For any blogger using WordPress, this is for you.',
	},
	{
		name: 'Silent Sooty',
		text: 'The plugin does exactly what it is designed to … The support from the plugin author is fantastic too.',
	},
];
