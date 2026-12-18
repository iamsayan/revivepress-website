/**
 * Navigation shared by the marketing pages and the docs (same header and
 * footer everywhere). Change a link here and both follow.
 */
import { LINKS } from './site';

export const NAV = [
	{ href: '/features/', label: 'Features' },
	{ href: '/pricing/', label: 'Pricing' },
	{ href: '/free-vs-premium/', label: 'Free vs Premium' },
	{ href: '/docs/', label: 'Docs' },
];

export const FOOTER = [
	{
		title: 'Product',
		links: [
			{ href: '/features/', label: 'Features' },
			{ href: '/pricing/', label: 'Pricing' },
			{ href: '/free-vs-premium/', label: 'Free vs Premium' },
			{ href: LINKS.demo, label: 'Try the demo' },
			{ href: LINKS.free, label: 'Free plugin on WordPress.org' },
		],
	},
	{
		title: 'Docs',
		links: [
			{ href: '/docs/getting-started/quick-start/', label: 'Quick start' },
			{ href: '/docs/rules/overview/', label: 'Republish rules' },
			{ href: '/docs/ai/overview/', label: 'AI features' },
			{ href: '/docs/help/troubleshooting/', label: 'Troubleshooting' },
			{ href: LINKS.changelog, label: 'Changelog' },
		],
	},
	{
		title: 'Help',
		links: [
			{ href: LINKS.support, label: 'Submit a ticket' },
			{ href: `mailto:${LINKS.supportEmail}`, label: LINKS.supportEmail },
			{ href: LINKS.ideas, label: 'Roadmap' },
		],
	},
	{
		title: 'Company',
		links: [
			{ href: LINKS.accountPage, label: 'My Account' },
			{ href: LINKS.affiliate, label: 'Affiliate program' },
			{ href: LINKS.terms, label: 'Licensing terms' },
		],
	},
];

/** Whether a nav item is the current section (the docs count as one). */
export function isCurrent(path: string, href: string): boolean {
	return href === '/' ? path === '/' : path.startsWith(href);
}
