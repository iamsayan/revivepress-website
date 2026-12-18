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
	version: string;
	requiresWp: string;
	requiresPhp: string;
	testedUpTo: string;
	/** ISO date of the last release. */
	updated: string;
};

/** Checked on WordPress.org on 18 December 2026. */
const FALLBACK: WpOrgStats = {
	rating: '4.6',
	ratingCount: 116,
	version: '2.1.0',
	requiresWp: '5.3',
	requiresPhp: '7.4',
	testedUpTo: '7.2',
	updated: '2026-12-13',
};

const API =
	'https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request%5Bslug%5D=wp-auto-republish' +
	'&request%5Bfields%5D%5Bsections%5D=0&request%5Bfields%5D%5Breviews%5D=0&request%5Bfields%5D%5Bdescription%5D=0';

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
			version: String(d.version),
			requiresWp: String(d.requires || FALLBACK.requiresWp),
			requiresPhp: String(d.requires_php || FALLBACK.requiresPhp),
			testedUpTo: String(d.tested || FALLBACK.testedUpTo),
			updated: String(d.last_updated || '').slice(0, 10) || FALLBACK.updated,
		};
	} catch (error) {
		console.warn(`[wporg] using saved stats: ${(error as Error).message}`);
		return FALLBACK;
	}
}

export const WPORG: WpOrgStats = await load();
