// Capture the docs screenshots from a local RevivePress site.
//
//   npm run screenshots                 # every screenshot
//   npm run screenshots -- rules-list   # only the named ones
//
// How it works: render.php renders each wp-admin screen as an administrator
// (inside a rolled-back transaction, so nothing on the site changes), a tiny
// local server hands that HTML to headless Chrome, and GET REST calls made by
// the screen's scripts are answered read-only by rest.php. Every non-GET
// request is refused. WordPress chrome (admin bar, menu, notices, avatars) is
// hidden and e-mail addresses / the site host are replaced with example.com.
//
// Settings (environment variables):
//   WP_ROOT       WordPress root with wp-load.php  (default: the Local site below)
//   WP_HOST       Site host                         (default: revivepress.local)
//   MYSQL_SOCKET  MySQL socket for PHP CLI          (default: the Local site socket)
//   CHROME        Chrome/Chromium binary            (default: macOS Google Chrome)
//   OUT_DIR       Where to save the PNGs            (default: public/screenshots)
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.resolve(HERE, '../../public/screenshots');
const WP_ROOT = process.env.WP_ROOT || '/Users/Sayan/Local Sites/revivepress/app/public';
const WP_HOST = process.env.WP_HOST || 'revivepress.local';
const SOCK = process.env.MYSQL_SOCKET || os.homedir() + '/Library/Application Support/Local/run/mOIbhFvK7/mysql/mysqld.sock';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MAX_WIDTH = 1600; // px of the saved PNG

// Screens to render: name → [wp-admin script, query]
const PAGES = {
	rules: ['admin.php', 'page=revivepress'],
	'rule-add': ['admin.php', 'page=revivepress&add=1'],
	'rule-edit': ['admin.php', 'page=revivepress&rule=first'],
	settings: ['admin.php', 'page=revivepress-settings'],
	ai: ['admin.php', 'page=revivepress-ai'],
	logs: ['admin.php', 'page=revivepress-logs'],
	tags: ['edit-tags.php', 'taxonomy=republish_tag'],
	results: ['admin.php', 'page=revivepress-results'],
	seo: ['admin.php', 'page=revivepress-seo'],
	calendar: ['admin.php', 'page=revivepress-calendar'],
	tasks: ['admin.php', 'page=revivepress-scheduled-tasks'],
	health: ['admin.php', 'page=revivepress-health&seed=health'],
	'health-republished': ['admin.php', 'page=revivepress-health&view=republished&seed=health'],
	'health-restore': ['admin.php', 'page=revivepress-health&restore=seeded&seed=health'],
	'health-overlap': ['admin.php', 'page=revivepress-health&view=overlap&seed=health'],
	'ai-usage-page': ['admin.php', 'page=revivepress-ai&seed=usage'],
	posts: ['edit.php', ''],
	'post-edit': ['post.php', 'post=first&action=edit&box=all'],
};

// Screenshot file name → [page, #hash (settings / AI tab), CSS selector, max height in CSS px]
// Keep this list in step with the table in WRITING.md.
const SHOTS = {
	'rules-list': ['rules', '', '.wrap', 700],
	'rule-add': ['rule-add', '', '.wrap', 1300],
	'rule-builder': ['rule-edit', '', '.wrap', 1000],
	'rule-schedule': ['rule-edit', '', '#rvp-rule-sec-schedule', 1600],
	'rule-selection': ['rule-edit', '', '#rvp-rule-sec-selection', 2400],
	'rule-action': ['rule-edit', '', '#rvp-rule-sec-action', 1400],
	'rule-ai': ['rule-edit', '', '#rvp-rule-sec-ai', 2000],
	'rule-social': ['rule-edit', '', '#rvp-rule-sec-social', 1200],
	'settings-display': ['settings', '#display', '.wrap', 1500],
	'settings-editor': ['settings', '#editor', '.wrap', 1500],
	'settings-notifications': ['settings', '#emails', '.wrap', 1500],
	'settings-social': ['settings', '#social', '.wrap', 1500],
	'social-queue': ['settings', '#social', '#rvp-sec-social-queue', 1200],
	'settings-system': ['settings', '#system', '.wrap', 1500],
	'settings-tools': ['settings', '#tools', '.wrap', 1500],
	'ai-assistant': ['ai', '#assistant', '.wrap', 1000],
	'ai-provider': ['ai', '#provider', '.wrap', 1450],
	'ai-writer': ['ai', '#writer', '.wrap', 1300],
	'ai-apps': ['ai', '#apps', '.wrap', 1500],
	'event-logs': ['logs', '', '.wrap', 900],
	'republish-tags': ['tags', '', '#wpbody-content', 700],
	results: ['results', '', '.wrap', 1300],
	'results-hours': ['results', '', '#rvp-insights-hours', 1200],
	'search-seo': ['seo', '', '.wrap', 1300],
	calendar: ['calendar', '', '.wrap', 1100],
	'scheduled-tasks': ['tasks', '', '#wpbody-content', 900],
	'content-health': ['health', '', '.wrap', 1000],
	'content-health-republished': ['health-republished', '', '.wrap', 700],
	'undo-republish': ['health-restore', '', '.wrap', 500],
	'content-health-overlap': ['health-overlap', '', '.wrap', 1100],
	'ai-usage': ['ai-usage-page', '#usage', '.wrap', 1500],
	'posts-list': ['posts', '', '#wpbody-content', 700],
	// 5th value: a tab of the box to click before the shot.
	'post-metabox': ['post-edit', '', '#wpar_meta_box', 700],
	'ai-writer-box': ['post-edit', '', '#rvp_ai_box', 900, '[data-rvp-box-tab="write"]'],
	'ai-refresh-box': ['post-edit', '', '#rvp_ai_box', 900, '[data-rvp-box-tab="refresh"]'],
};

// Hide WordPress chrome and anything personal; screenshots show the screen only.
const CLEAN = `
	html.wp-toolbar { padding-top: 0 !important; }
	#wpadminbar, #adminmenumain, #wpfooter, #screen-meta-links, #screen-meta,
	.notice:not(.rvp-notice):not(.inline), .fs-notice, .update-nag, #rvp-rating-notice { display: none !important; }
	#wpcontent { margin-left: 0 !important; padding-left: 20px !important; }
	.rvp-ai-page .sticky, .rvp-settings aside.sticky { position: static !important; }
	img.avatar { visibility: hidden !important; }
`;

const php = (script, args) =>
	execFileSync('php', ['-d', 'mysqli.default_socket=' + SOCK, path.join(HERE, script), WP_ROOT, WP_HOST, ...args], {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
		stdio: ['ignore', 'pipe', 'ignore'],
	});

function rest(url) {
	const u = new URL(url);
	let route = u.searchParams.get('rest_route');
	if (!route) route = decodeURIComponent(u.pathname.replace(/^.*\/wp-json/, ''));
	u.searchParams.delete('rest_route');
	u.searchParams.delete('_locale');
	const q = u.searchParams.toString();
	try {
		const out = php('rest.php', [route + (q ? '?' + q : '')]);
		const j = JSON.parse(out.slice(out.indexOf('{')));
		return { status: j.status, body: JSON.stringify(j.data) };
	} catch {
		return { status: 500, body: '{}' };
	}
}

const only = process.argv.slice(2);
const wanted = Object.entries(SHOTS).filter(([name]) => !only.length || only.includes(name));
if (!wanted.length) {
	console.error('Unknown screenshot name. Known: ' + Object.keys(SHOTS).join(', '));
	process.exit(1);
}

// 1. Render the screens we need.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rvp-shots-'));
for (const name of new Set(wanted.map(([, [p]]) => p))) {
	const [script, query] = PAGES[name];
	const html = php('render.php', [script, query]);
	if (/Fatal error|<b>Warning<\/b>|<b>Notice<\/b>/.test(html)) console.warn(`! ${name}: PHP error in the rendered page`);
	fs.writeFileSync(path.join(tmp, name + '.html'), html);
}

// 2. Serve them locally.
const server = http.createServer((req, res) => {
	const file = path.join(tmp, path.basename(decodeURIComponent(req.url.split('?')[0])));
	if (!fs.existsSync(file)) return res.writeHead(404).end();
	res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const CORS = {
	'Access-Control-Allow-Origin': ORIGIN,
	'Access-Control-Allow-Credentials': 'true',
	'Access-Control-Allow-Headers': 'X-WP-Nonce, Content-Type, Accept, X-HTTP-Method-Override',
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

// 3. Screenshot each one.
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run', '--disable-extensions'] });
fs.mkdirSync(OUT, { recursive: true });
for (const [name, [file, hash, sel, maxH, click]] of wanted) {
	const page = await browser.newPage();
	await page.setViewport({ width: Number(process.env.VIEW_WIDTH) || 1240, height: 900, deviceScaleFactor: 2 });
	await page.setRequestInterception(true);
	page.on('request', (req) => {
		const u = req.url();
		if (/\/wp-json\/|rest_route=/.test(u)) {
			if (req.method() === 'OPTIONS') return req.respond({ status: 204, headers: CORS, body: '' });
			if (req.method() !== 'GET') return req.respond({ status: 403, headers: CORS, contentType: 'application/json', body: '{}' });
			const r = rest(u);
			return req.respond({ status: r.status, headers: CORS, contentType: 'application/json', body: r.body });
		}
		if (/admin-ajax\.php|heartbeat/.test(u)) return req.respond({ status: 200, contentType: 'application/json', body: '[]' });
		return req.continue();
	});
	try {
		await page.goto(`${ORIGIN}/${file}.html${hash}`, { waitUntil: 'networkidle0', timeout: 60000 });
		await page.addStyleTag({ content: CLEAN });
		await page.evaluate((host) => {
			const mail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
			const site = new RegExp('https?://' + host.replace(/\./g, '\\.') + '|' + host.replace(/\./g, '\\.'), 'g');
			const fix = (v) => v.replace(mail, 'you@example.com').replace(site, (m) => (m.startsWith('http') ? 'https://example.com' : 'example.com'));
			document.querySelectorAll('input, textarea').forEach((el) => {
				el.value = fix(el.value);
				if (el.placeholder) el.placeholder = fix(el.placeholder);
			});
			const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
			let n;
			while ((n = walker.nextNode())) {
				const v = fix(n.nodeValue);
				if (v !== n.nodeValue) n.nodeValue = v;
			}
			window.scrollTo(0, 0);
		}, WP_HOST);
		if (click) await page.click(click);
		await new Promise((r) => setTimeout(r, 600));
		// Element screenshots handle scrolling themselves (the post editor
		// scrolls after load); long elements are cut at maxH afterwards.
		const el = await page.$(sel);
		if (!el) throw new Error('selector not found: ' + sel);
		const png = await el.screenshot({ captureBeyondViewport: true });
		const img = sharp(png);
		const meta = await img.metadata();
		const height = Math.min(meta.height, maxH * 2);
		const shot = sharp(await img.extract({ left: 0, top: 0, width: meta.width, height }).toBuffer()).resize({
			width: MAX_WIDTH,
			withoutEnlargement: true,
		});
		await shot.clone().png().toFile(path.join(OUT, name + '.png'));
		// The docs show the smaller WebP; the PNG is the full-size link.
		await shot.clone().webp({ quality: 82 }).toFile(path.join(OUT, name + '.webp'));
		const clip = { width: meta.width / 2, height: height / 2 };
		console.log(`✓ ${name} (${Math.round(clip.width)}×${Math.round(clip.height)})`);
	} catch (e) {
		console.log(`✗ ${name}: ${e.message}`);
	}
	await page.close();
}
await browser.close();
server.close();
fs.rmSync(tmp, { recursive: true, force: true });
