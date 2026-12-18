/**
 * Starlight route middleware: gives every docs page its own share image
 * (drawn by src/pages/og/[...slug].png.ts) for link previews, and structured
 * data for search engines (the article and its breadcrumb trail).
 */
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { organization, website, SITE, SITE_NAME } from './data/seo';

export const onRequest = defineRouteMiddleware((context) => {
	const route = context.locals.starlightRoute;
	const image = new URL(`/og/${route.id || 'docs'}.png`, context.site).href;
	const url = new URL(context.url.pathname, context.site).href;
	const { title, description } = route.entry.data;
	const isDocsHome = url === `${SITE}/docs/`;

	route.head.push(
		{ tag: 'meta', attrs: { property: 'og:image', content: image } },
		{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
		{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
		{ tag: 'meta', attrs: { property: 'og:image:alt', content: `${title}: RevivePress documentation` } },
		{ tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
		{ tag: 'meta', attrs: { name: 'twitter:title', content: title } },
		{ tag: 'meta', attrs: { name: 'twitter:image', content: image } },
		{ tag: 'meta', attrs: { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1' } },
		{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
	);
	if (description) {
		route.head.push({ tag: 'meta', attrs: { name: 'twitter:description', content: description } });
	}

	const crumbs = [
		{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
		{ '@type': 'ListItem', position: 2, name: 'Docs', item: `${SITE}/docs/` },
		...(isDocsHome ? [] : [{ '@type': 'ListItem', position: 3, name: title, item: url }]),
	];
	const graph = [
		organization(),
		website(),
		{
			'@type': isDocsHome ? 'CollectionPage' : 'TechArticle',
			'@id': `${url}#article`,
			url,
			...(isDocsHome ? { name: title } : { headline: title }),
			...(description ? { description } : {}),
			image,
			inLanguage: 'en',
			isPartOf: { '@id': `${SITE}/#website` },
			publisher: { '@id': `${SITE}/#organization` },
			author: { '@id': `${SITE}/#organization` },
			about: { '@type': 'SoftwareApplication', name: SITE_NAME, '@id': `${SITE}/#software` },
			breadcrumb: { '@id': `${url}#breadcrumb` },
		},
		{ '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: crumbs },
	];
	route.head.push({
		tag: 'script',
		attrs: { type: 'application/ld+json' },
		content: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'),
	});
});
