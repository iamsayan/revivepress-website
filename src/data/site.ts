/**
 * Facts and links used on more than one page. Change them here.
 *
 * The Freemius values are public: they are the ones the checkout and the
 * customer portal already use on the current site (plugin 5789, store 523).
 */
export const LINKS = {
	free: 'https://wordpress.org/plugins/wp-auto-republish/',
	docs: 'https://docs.wprevivepress.com/',
	freeVsPremiumDocs: 'https://docs.wprevivepress.com/getting-started/free-vs-premium/',
	account: 'https://users.freemius.com/store/523?public_key=pk_90179057504ea843f10a6c043caa2',
	trial: 'https://checkout.freemius.com/mode/dialog/plugin/5789/plan/9470/?trial=free',
	demo: 'https://api.wprevivepress.com/premium-demo',
	support: 'https://help.wprevivepress.com/index.php?a=add',
	supportEmail: 'support@wprevivepress.com',
	ideas: 'https://app.loopedin.io/revivepress#/ideas',
	changelog: 'https://docs.wprevivepress.com/help/changelog/',
	affiliate: 'https://wprevivepress.com/affiliate-program/',
	terms: 'https://wprevivepress.com/terms-of-service/',
};

export const CHECKOUT = {
	pluginId: '5789',
	planId: '9470',
	publicKey: 'pk_94e7891c5190ae1f9af5110b0f6eb',
};

/** From the current site and WordPress.org; check before publishing. */
export const PROOF = {
	rating: '4.7',
	reviews: '94',
	sites: '8,000',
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

export const REVIEWS = [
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
