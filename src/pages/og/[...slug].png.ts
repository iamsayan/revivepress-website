/**
 * Share images: one 1200×630 PNG per page, drawn at build time, for link
 * previews on social networks and chat apps. Each shows the page's own
 * title over the site's night sky and dawn horizon.
 *
 *   /og/index.png          home
 *   /og/pricing.png        a website page (see PAGES)
 *   /og/docs/….png         a docs page, from the docs collection
 *
 * layouts/Base.astro and src/routeData.ts point each page's og:image here.
 * satori lays the card out with the Outfit font; resvg turns it into a PNG.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

type Card = { kicker: string; title: string; text: string };

/** Website pages. Keys are the slug used in /og/<slug>.png. */
export const PAGES: Record<string, Card> = {
	index: {
		kicker: 'WordPress plugin',
		title: 'Your old posts deserve a second sunrise.',
		text: 'Republish your best older posts on a schedule, refresh them with AI and share them to 11 networks.',
	},
	features: { kicker: 'Features', title: 'Everything RevivePress does', text: 'Rules, Content Health, AI refresh, social sharing, results and SEO.' },
	pricing: { kicker: 'Pricing', title: 'Start free. Upgrade when you need more.', text: 'Plans for one site, a few, or a whole agency. 7-day free trial.' },
	'free-vs-premium': { kicker: 'Free vs Premium', title: 'What the free plugin does, and what Premium adds', text: 'Every feature, side by side.' },
	account: { kicker: 'My account', title: 'Your RevivePress account', text: 'Licenses, downloads, invoices and subscriptions.' },
	'affiliate-program': { kicker: 'Affiliate program', title: 'Recommend RevivePress and earn', text: 'A commission on every sale you refer.' },
};

export const getStaticPaths = (async () => {
	const docs = await getCollection('docs');
	return [
		...Object.entries(PAGES).map(([slug, card]) => ({ params: { slug }, props: card })),
		...docs.map((entry) => ({
			params: { slug: entry.id },
			props: {
				kicker: entry.id === 'docs' ? 'Documentation' : 'Docs',
				title: entry.data.title,
				text: entry.data.description ?? '',
			} satisfies Card,
		})),
	];
}) satisfies GetStaticPaths;

const W = 1200;
const H = 630;
const root = process.cwd();
const font = (weight: number) => readFileSync(join(root, `node_modules/@fontsource/outfit/files/outfit-latin-${weight}-normal.woff`));
const fonts = [
	{ name: 'Outfit', data: font(400), weight: 400 as const, style: 'normal' as const },
	{ name: 'Outfit', data: font(600), weight: 600 as const, style: 'normal' as const },
	{ name: 'Outfit', data: font(700), weight: 700 as const, style: 'normal' as const },
];
const logo = `data:image/png;base64,${readFileSync(join(root, 'public/logo.png')).toString('base64')}`;

/** The sky and horizon, drawn once as a PNG and reused under every card. */
const R = 1500;
const EDGE = 548;
const skySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
	<defs>
		<radialGradient id="blue" cx="50%" cy="88%" r="62%">
			<stop offset="0" stop-color="#2f6dff" stop-opacity="0.55"/>
			<stop offset="0.55" stop-color="#2f6dff" stop-opacity="0.14"/>
			<stop offset="1" stop-color="#2f6dff" stop-opacity="0"/>
		</radialGradient>
		<radialGradient id="sun" cx="600" cy="${EDGE + 10}" r="440" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${EDGE + 10}) scale(1 0.42) translate(0 -${EDGE + 10})">
			<stop offset="0" stop-color="#ffecd2" stop-opacity="0.95"/>
			<stop offset="0.25" stop-color="#ffbe7a" stop-opacity="0.7"/>
			<stop offset="0.55" stop-color="#ff8f5a" stop-opacity="0.25"/>
			<stop offset="1" stop-color="#4d84ff" stop-opacity="0"/>
		</radialGradient>
		<radialGradient id="gridMask" cx="50%" cy="40%" r="60%">
			<stop offset="0" stop-color="#fff" stop-opacity="1"/>
			<stop offset="1" stop-color="#fff" stop-opacity="0"/>
		</radialGradient>
		<pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
			<path d="M56 0H0V56" fill="none" stroke="#8db4ff" stroke-opacity="0.09" stroke-width="1"/>
		</pattern>
		<mask id="m"><rect width="${W}" height="${H}" fill="url(#gridMask)"/></mask>
		<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
	</defs>
	<rect width="${W}" height="${H}" fill="#04061a"/>
	<rect width="${W}" height="${H}" fill="url(#blue)"/>
	<rect width="${W}" height="${H}" fill="url(#grid)" mask="url(#m)"/>
	<rect width="${W}" height="${H}" fill="url(#sun)"/>
	<circle cx="600" cy="${EDGE + R}" r="${R}" fill="none" stroke="#ff8f5a" stroke-opacity="0.55" stroke-width="10" filter="url(#soft)"/>
	<circle cx="600" cy="${EDGE + R}" r="${R}" fill="#04061a"/>
	<circle cx="600" cy="${EDGE + R}" r="${R}" fill="none" stroke="#ffe8cd" stroke-opacity="0.95" stroke-width="2"/>
</svg>`;
const sky = `data:image/png;base64,${new Resvg(skySvg).render().asPng().toString('base64')}`;

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (Node | string)[]): Node => ({
	type,
	props: { style, children: children.length === 1 ? children[0] : children },
});

export const GET: APIRoute = async ({ props }) => {
	const { kicker, title, text } = props as Card;
	const tree = h(
		'div',
		{ width: W, height: H, display: 'flex', position: 'relative', fontFamily: 'Outfit', color: '#f4f6ff', backgroundColor: '#04061a' },
		{ type: 'img', props: { src: sky, width: W, height: H, style: { position: 'absolute', left: 0, top: 0 } } },
		h(
			'div',
			{ position: 'relative', display: 'flex', flexDirection: 'column', padding: '64px 80px 0', width: '100%' },
			h(
				'div',
				{ display: 'flex', alignItems: 'center', gap: 16 },
				{ type: 'img', props: { src: logo, width: 52, height: 52, style: { borderRadius: 14 } } },
				h('div', { fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em' }, 'RevivePress'),
				h(
					'div',
					{ marginLeft: 8, padding: '6px 16px', borderRadius: 999, border: '1px solid rgba(141,180,255,0.4)', backgroundColor: 'rgba(47,109,255,0.18)', color: '#b8d0ff', fontSize: 22, fontWeight: 600 },
					kicker,
				),
			),
			h(
				'div',
				{
					display: 'block',
					marginTop: 54,
					maxWidth: 1000,
					fontSize: title.length > 48 ? 60 : 70,
					fontWeight: 700,
					lineHeight: 1.05,
					letterSpacing: '-0.035em',
					lineClamp: 3,
				},
				title,
			),
			text
				? h('div', { display: 'block', marginTop: 24, maxWidth: 900, fontSize: 28, lineHeight: 1.35, color: '#b8bfdc', lineClamp: 2 }, text)
				: h('div', {}, ''),
		),
	);

	const svg = await satori(tree as never, { width: W, height: H, fonts });
	const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
	return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
