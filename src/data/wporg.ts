/**
 * The free plugin's public numbers on WordPress.org, read once per build so
 * the rating shown on the site (and given to search engines) stays true.
 *
 * If WordPress.org can't be reached, the build uses FALLBACK, the values
 * checked by hand on the date below, rather than failing.
 */

export type WpOrgStats = {
	/** Average out of 5, one decimal. */
	rating: string;
	/** Number of ratings. */
	ratingCount: number;
	/** Active installs of the free plugin, as WordPress.org rounds them (4000). */
	activeInstalls: number;
	version: string;
	requiresWp: string;
	requiresPhp: string;
	testedUpTo: string;
	/** ISO date of the last release. */
	updated: string;
	/** How many ratings gave 5, 4, 3, 2 and 1 stars, in that order. */
	breakdown: [number, number, number, number, number];
	/** The latest reviews WordPress.org lists (at most ten, any rating). */
	reviews: WpOrgReview[];
};

export type WpOrgReview = {
	rating: number;
	title: string;
	name: string;
	/** ISO date. */
	date: string;
	text: string;
};

/** Checked on WordPress.org on 18 December 2026. */
const FALLBACK: WpOrgStats = {
	rating: '4.6',
	ratingCount: 116,
	activeInstalls: 4000,
	version: '2.1.0',
	requiresWp: '5.3',
	requiresPhp: '7.4',
	testedUpTo: '7.2',
	updated: '2026-12-13',
	breakdown: [100, 2, 2, 2, 10],
	reviews: [],
};

const API =
	'https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request%5Bslug%5D=wp-auto-republish' +
	'&request%5Bfields%5D%5Bsections%5D=1&request%5Bfields%5D%5Breviews%5D=1&request%5Bfields%5D%5Bdescription%5D=0';

/** Plain text from a bit of WordPress.org's HTML. */
const text = (html: string) =>
	html
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
		.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
		.replace(/&nbsp;/g, ' ')
		.replace(/&quot;/g, '"')
		.replace(/&#039;|&apos;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();

/** The reviews in the API's "reviews" section, which is HTML. */
function parseReviews(html: string): WpOrgReview[] {
	return html
		.split('<div class="review">')
		.slice(1)
		.map((block) => {
			// "October 10, 2026", read as that day in UTC so no time zone moves it.
			const date = new Date(`${text(block.match(/class="review-date">([\s\S]*?)<\/span>/)?.[1] || '')} UTC`);
			return {
				rating: Number(block.match(/data-rating="(\d)"/)?.[1] || 0),
				title: text(block.match(/class="review-title">([\s\S]*?)<\/h4>/)?.[1] || ''),
				name: text(block.match(/class="reviewer-name">([\s\S]*?)<\/a>/)?.[1] || ''),
				date: Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10),
				text: text(block.split('class="review-body">')[1] || ''),
			};
		})
		.filter((r) => r.rating && r.name && r.text);
}

async function load(): Promise<WpOrgStats> {
	try {
		const res = await fetch(API, { signal: AbortSignal.timeout(8000) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const d = await res.json();
		const count = Number(d.num_ratings);
		const percent = Number(d.rating);
		if (!count || !percent || !d.version) throw new Error('unexpected answer');
		return {
			// WordPress.org gives the average as a percentage.
			rating: (Math.round(percent / 2) / 10).toFixed(1),
			ratingCount: count,
			activeInstalls: Number(d.active_installs) || FALLBACK.activeInstalls,
			version: String(d.version),
			requiresWp: String(d.requires || FALLBACK.requiresWp),
			requiresPhp: String(d.requires_php || FALLBACK.requiresPhp),
			testedUpTo: String(d.tested || FALLBACK.testedUpTo),
			updated: String(d.last_updated || '').slice(0, 10) || FALLBACK.updated,
			breakdown: [5, 4, 3, 2, 1].map((n) => Number(d.ratings?.[n]) || 0) as WpOrgStats['breakdown'],
			reviews: parseReviews(String(d.sections?.reviews || '')),
		};
	} catch (error) {
		console.warn(`[wporg] using saved stats: ${(error as Error).message}`);
		return FALLBACK;
	}
}

export const WPORG: WpOrgStats = await load();

/**
 * Sites running RevivePress that WordPress.org does not count: it lists only
 * the free plugin's active installs, so Premium sites are added on top.
 */
const PREMIUM_SITES = 1000;

/**
 * Sites running RevivePress, free and Premium, as the site shows it: e.g.
 * "5,000" (followed by "+") when WordPress.org lists 4,000.
 */
export const SITES = (WPORG.activeInstalls + PREMIUM_SITES).toLocaleString('en-US');
