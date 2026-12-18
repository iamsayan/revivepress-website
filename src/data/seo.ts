/**
 * Structured data (schema.org JSON-LD) for search engines.
 *
 * Every marketing page gets one `@graph` with the organization, the website,
 * the page itself and its breadcrumb trail. Pages that sell or describe the
 * plugin add the SoftwareApplication; pages with questions add an FAQPage.
 * Everything here must match what the page shows: Google ignores, and can
 * penalise, structured data that the visible page doesn't back up.
 */
import { LINKS, PLANS } from './site';
import { WPORG } from './wporg';

export const SITE = 'https://wprevivepress.com';
export const SITE_NAME = 'RevivePress';

const ORG_ID = `${SITE}/#organization`;
const WEBSITE_ID = `${SITE}/#website`;
export const APP_ID = `${SITE}/#software`;

type Node = Record<string, unknown>;

export const organization = (): Node => ({
	'@type': 'Organization',
	'@id': ORG_ID,
	name: SITE_NAME,
	url: `${SITE}/`,
	logo: { '@type': 'ImageObject', url: `${SITE}/logo.png`, width: 256, height: 256 },
	email: LINKS.supportEmail,
	sameAs: [LINKS.free, LINKS.github],
	contactPoint: {
		'@type': 'ContactPoint',
		contactType: 'customer support',
		email: LINKS.supportEmail,
		url: LINKS.support,
		availableLanguage: 'English',
	},
});

export const website = (): Node => ({
	'@type': 'WebSite',
	'@id': WEBSITE_ID,
	url: `${SITE}/`,
	name: SITE_NAME,
	description: 'RevivePress republishes old WordPress posts on a schedule, shares them to social networks and refreshes them with AI.',
	publisher: { '@id': ORG_ID },
	inLanguage: 'en',
});

/** The plugin, with the free version and the Premium price range. */
export const softwareApplication = (): Node => {
	const prices = PLANS.flatMap((p) => [Number(p.annual.now), Number(p.lifetime.now)]);
	return {
		'@type': 'SoftwareApplication',
		'@id': APP_ID,
		name: SITE_NAME,
		alternateName: 'WP Auto Republish',
		description:
			'A WordPress plugin that republishes old posts on a schedule, refreshes them with your own AI provider, shares them to 12 social networks and reports the traffic each republish brings back.',
		url: `${SITE}/`,
		applicationCategory: 'BusinessApplication',
		applicationSubCategory: 'WordPress plugin',
		operatingSystem: `WordPress ${WPORG.requiresWp} or later`,
		softwareRequirements: `WordPress ${WPORG.requiresWp}+, PHP ${WPORG.requiresPhp}+`,
		softwareVersion: WPORG.version,
		dateModified: WPORG.updated,
		downloadUrl: LINKS.free,
		installUrl: LINKS.free,
		image: `${SITE}/og/index.png`,
		screenshot: `${SITE}/screens/rule-builder.webp`,
		publisher: { '@id': ORG_ID },
		aggregateRating: {
			'@type': 'AggregateRating',
			ratingValue: WPORG.rating,
			ratingCount: WPORG.ratingCount,
			bestRating: '5',
			worstRating: '1',
		},
		offers: [
			{
				'@type': 'Offer',
				name: 'RevivePress (free)',
				price: '0',
				priceCurrency: 'USD',
				url: LINKS.free,
				availability: 'https://schema.org/InStock',
			},
			{
				'@type': 'AggregateOffer',
				name: 'RevivePress Premium',
				lowPrice: Math.min(...prices).toFixed(2),
				highPrice: Math.max(...prices).toFixed(2),
				offerCount: prices.length,
				priceCurrency: 'USD',
				url: `${SITE}/pricing/`,
				availability: 'https://schema.org/InStock',
			},
		],
	};
};

export type Faq = { q: string; a: string };

/** Questions and answers exactly as the page shows them. */
export const faqPage = (url: string, faq: Faq[]): Node => ({
	'@type': 'FAQPage',
	'@id': `${url}#faq`,
	mainEntity: faq.map((item) => ({
		'@type': 'Question',
		name: item.q,
		acceptedAnswer: { '@type': 'Answer', text: item.a },
	})),
});

export type PageSchema = {
	url: string;
	title: string;
	description: string;
	image: string;
	/** WebPage subtype: AboutPage, CollectionPage, … */
	type?: string;
	/** Page name in the breadcrumb trail (none on the home page). */
	crumb?: string;
	/** Extra nodes for this page (software, FAQ, …). */
	extra?: Node[];
};

/** The whole JSON-LD graph of one page. */
export function pageGraph(p: PageSchema): string {
	const isHome = p.url === `${SITE}/`;
	const breadcrumbId = `${p.url}#breadcrumb`;
	const graph: Node[] = [
		organization(),
		website(),
		{
			'@type': p.type || 'WebPage',
			'@id': `${p.url}#webpage`,
			url: p.url,
			name: p.title,
			description: p.description,
			isPartOf: { '@id': WEBSITE_ID },
			about: { '@id': isHome ? APP_ID : ORG_ID },
			primaryImageOfPage: { '@type': 'ImageObject', url: p.image, width: 1200, height: 630 },
			inLanguage: 'en',
			...(isHome ? {} : { breadcrumb: { '@id': breadcrumbId } }),
		},
		...(isHome
			? []
			: [
					{
						'@type': 'BreadcrumbList',
						'@id': breadcrumbId,
						itemListElement: [
							{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
							{ '@type': 'ListItem', position: 2, name: p.crumb || p.title, item: p.url },
						],
					},
				]),
		...(p.extra || []),
	];
	// Escape "<" so no value can close the script tag.
	return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
