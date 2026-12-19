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
			{ href: LINKS.demo, label: 'Live demo' },
			{ href: LINKS.changelog, label: 'Changelog' },
		],
	},
	{
		title: 'Docs',
		links: [
			{ href: '/docs/', label: 'Documentation' },
			{ href: '/docs/getting-started/quick-start/', label: 'Quick start' },
			{ href: '/docs/help/troubleshooting/', label: 'Troubleshooting' },
			{ href: '/docs/help/faq/', label: 'FAQ' },
			{ href: '/docs/developers/hooks/', label: 'For developers' },
		],
	},
	{
		title: 'Support',
		links: [
			{ href: LINKS.support, label: 'Submit a ticket' },
			{ href: `mailto:${LINKS.supportEmail}`, label: 'Email support' },
			{ href: LINKS.ideas, label: 'Roadmap' },
		],
	},
	{
		title: 'Account',
		links: [
			{ href: LINKS.accountPage, label: 'My account' },
			{ href: LINKS.trial, label: 'Start free trial' },
			{ href: LINKS.affiliate, label: 'Affiliate program' },
		],
	},
];

/** The footer's bottom row: the policies that apply to every purchase. */
export const FOOTER_LEGAL = [
	{ href: LINKS.terms, label: 'Terms of service' },
	{ href: LINKS.privacy, label: 'Privacy policy' },
	{ href: LINKS.licensingTerms, label: 'Licensing terms' },
	{ href: '/docs/account/refund-policy/', label: 'Refund policy' },
	{ href: '/docs/account/support-policy/', label: 'Support policy' },
];

/** Whether a nav item is the current section (the docs count as one). */
export function isCurrent(path: string, href: string): boolean {
	return href === '/' ? path === '/' : path.startsWith(href);
}
