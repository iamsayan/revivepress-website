/**
 * The newest released version and its summary, for the footer's "What's new"
 * card. Read at build time from the docs changelog, skipping entries newer
 * than the version live on WordPress.org (data/wporg.ts): the changelog may
 * already describe a release that is not out yet.
 */
import changelog from '../content/docs/docs/help/changelog.mdx?raw';
import { WPORG } from './wporg';

export type Release = {
	version: string;
	/** ISO date, from the entry's "Released …" line or WordPress.org. */
	date: string;
	summary: string;
	/** The entry on the changelog page. */
	href: string;
};

/** -1, 0 or 1, comparing "2.1.0"-style versions. */
const compare = (a: string, b: string) => {
	const x = a.split('.').map(Number);
	const y = b.split('.').map(Number);
	for (let i = 0; i < Math.max(x.length, y.length); i++) {
		const d = (x[i] || 0) - (y[i] || 0);
		if (d) return Math.sign(d);
	}
	return 0;
};

/** Plain text from a line of Markdown. */
const plain = (md: string) =>
	md
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/[*_`]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

const MAX = 150;
const clip = (t: string) => (t.length <= MAX ? t : `${t.slice(0, t.lastIndexOf(' ', MAX)).replace(/[\s,;:(–-]+$/, '')}…`);

function latest(): Release | null {
	const parts = changelog.split(/^## (\d+\.\d+(?:\.\d+)?)\s*$/m);
	for (let i = 1; i < parts.length; i += 2) {
		const version = parts[i];
		if (compare(version, WPORG.version) > 0) continue;

		const body = parts[i + 1].split(/^#{2,3} /m)[0];
		const paragraphs = body.split(/\n\s*\n/).map(plain).filter(Boolean);
		const released = paragraphs.find((p) => /^Released /.test(p));
		const date = released ? new Date(`${released.replace(/^Released\s+|\.$/g, '')} UTC`) : null;

		// The summary paragraph, without an opening sentence too short to say much
		// ("A large feature release.").
		let summary = paragraphs.find((p) => !/^Released /.test(p) && !p.startsWith('<') && !p.startsWith('import ')) || '';
		const first = summary.match(/^[^.]+\.\s+/)?.[0];
		if (first && first.length < 40) summary = summary.slice(first.length);
		// "It adds …" reads oddly on its own: "Adds …".
		summary = summary.replace(/^It (\w)/, (_, c: string) => c.toUpperCase());

		return {
			version,
			date: date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : WPORG.updated,
			summary: clip(summary),
			href: `/docs/help/changelog/#${version.replace(/\./g, '')}`,
		};
	}
	return null;
}

export const RELEASE = latest();
