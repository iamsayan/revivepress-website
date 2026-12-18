// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';

/**
 * One docs sidebar group per folder in src/content/docs/docs. Pages inside
 * a group are ordered by `sidebar.order` in their frontmatter.
 *
 * @param {string} label
 * @param {string} directory Folder under src/content/docs/docs.
 * @param {boolean} [collapsed]
 */
const group = (label, directory, collapsed = false) => ({
	label,
	collapsed,
	items: [{ autogenerate: { directory: `docs/${directory}` } }],
});

// The public address of the site (canonical links, sitemap). The docs live
// under /docs/.
export default defineConfig({
	site: 'https://wprevivepress.com',
	trailingSlash: 'always',
	// Pages that moved: old addresses keep working.
	redirects: {
		// 2.1.1: the Notifications and Newsletter tabs became Emails & Reports.
		'/docs/settings/notifications/': '/docs/settings/emails-and-reports/',
		'/docs/settings/newsletter/': '/docs/settings/emails-and-reports/',
	},
	integrations: [
		// /sitemap-index.xml (linked from robots.txt and every page's head).
		// Covers the marketing pages and the docs; redirects are left out
		// by the integration itself. Starlight uses this one instead of
		// adding its own.
		sitemap({
			// The customer portal sign-in has nothing for search results.
			filter: (page) => !new URL(page).pathname.startsWith('/account/'),
		}),
		starlight({
			title: 'RevivePress Docs',
			description:
				'Documentation for RevivePress, the WordPress plugin that republishes old posts, shares them to social networks and refreshes them with AI.',
			logo: { src: './src/assets/docs-logo.png', alt: 'RevivePress' },
			favicon: '/favicon.png',
			customCss: ['@fontsource-variable/outfit', './src/styles/docs.css'],
			lastUpdated: false,
			// The marketing site has its own 404 page.
			disable404Route: true,
			components: {
				Head: './src/components/docs/Head.astro',
				Header: './src/components/docs/Header.astro',
				ThemeProvider: './src/components/docs/ThemeProvider.astro',
				Footer: './src/components/docs/Footer.astro',
				MobileMenuFooter: './src/components/docs/MobileMenuFooter.astro',
			},
			head: [
				{ tag: 'meta', attrs: { name: 'theme-color', content: '#04061a' } },
				{ tag: 'link', attrs: { rel: 'sitemap', href: '/sitemap-index.xml' } },
			],
			// Each docs page's share image (src/pages/og/).
			routeMiddleware: './src/routeData.ts',
			sidebar: [
				group('Getting started', 'getting-started'),
				group('Republish rules', 'rules'),
				group('Single posts', 'single-posts'),
				group('Social sharing', 'social'),
				group('Social networks', 'social-networks', true),
				group('AI features', 'ai'),
				group('Results & SEO', 'insights'),
				group('More tools', 'tools'),
				group('Settings reference', 'settings'),
				group('Account & policies', 'account'),
				group('Help', 'help'),
				group('Developers', 'developers', true),
			],
		}),
	],
});
