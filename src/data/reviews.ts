/**
 * The reviews on the home page: the newest real five-star reviews WordPress.org
 * lists (data/wporg.ts, read at build time), then the hand-picked ones in
 * REVIEWS (data/site.ts) to fill the remaining places.
 */
import { REVIEWS } from './site';
import { WPORG } from './wporg';

export type ShownReview = {
	name: string;
	text: string;
	title?: string;
	/** ISO date, when known. */
	date?: string;
};

/** Cards shown, and at most how many of them come from the latest reviews. */
const LIMIT = 6;
const FROM_LATEST = 3;
/** A review needs this much text to say something useful. */
const MIN_TEXT = 80;
const MAX_TEXT = 240;

/** Long reviews end at a word, with an ellipsis. */
const clip = (t: string) =>
	t.length <= MAX_TEXT ? t : `${t.slice(0, t.lastIndexOf(' ', MAX_TEXT)).replace(/[\s,;:.–-]+$/, '')}…`;

const latest: ShownReview[] = WPORG.reviews
	.filter((r) => r.rating === 5 && r.text.length >= MIN_TEXT)
	.slice(0, FROM_LATEST)
	.map((r) => ({ name: r.name, title: r.title, text: clip(r.text), date: r.date }));

const seen = new Set(latest.map((r) => r.name.toLowerCase()));

export const SHOWN_REVIEWS: ShownReview[] = [
	...latest,
	...REVIEWS.filter((r) => !seen.has(r.name.toLowerCase())),
].slice(0, LIMIT);
