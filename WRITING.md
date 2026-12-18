> The docs are the Starlight part of this website, served at https://wprevivepress.com/docs/.
> Pages live in `src/content/docs/docs/`; a page's URL is `/docs/<section>/<page>/`.
> Build everything with `npm run build`; retake screenshots with `npm run screenshots`.

# Writing guide for the RevivePress docs

Read this before writing or editing any page. The docs describe RevivePress 2.1.0.

Plugin source (the only source of truth):
`/Users/Sayan/Local Sites/revivepress/app/public/wp-content/plugins/wp-auto-republish`
Start with its `AGENTS.md` (architecture map), `readme.txt` (feature list and
changelog), `templates/settings.php` (Settings screen) and
`includes/Core/Rules/RulesPage.php` (rule builder).

## Accuracy rules (most important)

1. **Every statement must come from the code.** Read the class, template or
   JS before describing a screen, option, default or behavior. If you cannot
   confirm something, leave it out. Never invent options, limits, defaults,
   menu names or behavior.
2. **Use the exact UI wording.** Menu items, page titles, card titles, field
   labels, buttons and notices are quoted exactly as the `__()` /
   `esc_html_e()` strings in the code. Write UI labels in **bold**:
   "Open **RevivePress → Settings** and select the **Emails & Reports** tab".
3. **Defaults and limits** come from the sanitizer or defaults array (for
   rules: `RuleStore` defaults and `sanitize_config()`; for settings:
   `Api/Callbacks/ManagerCallbacks.php` and `Helpers/SettingsData.php`).
4. **Free vs Premium.** Premium code lives in `includes/Core/Premium/`,
   `includes/Helpers/Premium/`, `assets/js/premium/`, or behind
   `can_use_premium_code__premium_only()` / `Support::is_premium()`. Mark a
   Premium-only page with `<Badge text="Premium" variant="tip" />` right
   under the frontmatter imports (first line of the body) and add
   `sidebar: { badge: { text: 'Premium', variant: 'tip' } }` to the
   frontmatter. Mark a Premium-only option inside a free page with
   "(Premium)" after its name. The free edition has one rule.
5. Never write secrets, real emails, real API keys or customer data. Use
   placeholders like `YOUR_APP_ID`.
6. Requirements that matter: WordPress 5.3+, PHP 7.4+. AI features need a
   recent WordPress with the Abilities API and the core AI client plus a
   connected AI provider (check `includes/AI/Support.php` for the exact checks
   and the wording the plugin shows).

## Audience and tone

Write for a **non-technical site owner** who has never used RevivePress and
may be new to WordPress. If a reader who only knows how to write a blog post
cannot follow a page, the page is not done. (The Developers section is the
only exception; it may stay technical.)

- **Start every page with an "In short" box** right after the imports:
  `<Aside type="tip" title="In short">` with 1–3 plain sentences: what this
  does for you and when you would use it. No jargon in this box.
- **Explain words the first time you use them.** "Republish" = give an old
  post today's date so it shows up as new again. Other words that need a
  short plain explanation (or a link to `/docs/getting-started/glossary/`):
  rule, schedule, run, cron / background task, slug, permalink, post type,
  taxonomy, metabox, UTM, OAuth, API key, token, MCP, provider, webhook,
  cache, sitemap, indexing.
- **Tasks first, details later.** Order: In short → what you need first (if
  anything) → step-by-step setup with `<Steps>` → what each option does →
  "How it works" / technical details → common questions. Put internals (meta
  keys, hooks, table names, Action Scheduler) in a final section titled
  "Technical details" or move them to the Developers section.
- **One idea per sentence.** Sentences under ~20 words. Paragraphs of 1–3
  sentences. Use lists for anything with 3+ parts.
- **Say where to click, every time.** "Go to **RevivePress → Settings**, open
  the **Emails & Reports** tab, then turn on **Enable email notifications**."
- **Give a real-world example** for any option whose effect isn't obvious
  ("For example, with **Repeats every** set to 2 days, a post picked on
  Monday is next picked on Wednesday").
- **Tell readers what is safe.** If an option can't break anything, say so;
  if it can surprise them (changes dates, deletes data, posts publicly), use
  a `caution` Aside before the step.
- US English, second person ("you"), present tense. No marketing hype, no
  "simply", "just", "easily", "seamlessly".
- Page titles and headings in sentence case ("Connect Facebook").
- The edition is "Premium" (never "Pro" for the edition; "AI Content Refresh
  Pro" is a feature name and stays).

## Page format (MDX)

```mdx
---
title: Republish actions
description: One sentence for search results and link previews.
sidebar:
  order: 3
---

import { Aside, Badge, Steps, Tabs, TabItem, Card, CardGrid, LinkCard } from '@astrojs/starlight/components';
import Screenshot from '~/components/Screenshot.astro';

Intro paragraph…
```

- Only import components you use (unused imports are fine but avoid them).
- Do not repeat the title as an `#` heading; start body headings at `##`.
- Procedures use `<Steps>` around an ordered list.
- Option references: a table (`| Option | What it does | Default |`) or
  `###` per option when options need more than one sentence. Tables are
  better for long lists of simple options.
- Notes: `<Aside type="note|tip|caution|danger" title="…">`. Use `caution`
  for things that can surprise users (e.g. changing permalinks, deleting
  data) and `danger` only for data loss.
- Screenshots: `<Screenshot src="/screenshots/<file>.png" caption="Where it is and what it shows" />`.
  Images live in `public/screenshots/` (list below). Put one where a screen
  is first introduced, right after the step that opens it. Max ~3 per page.
  A `<Screenshot>` without `src` renders a "coming soon" box; only use that
  when no image exists yet, and list it in your report.
  The caption must describe exactly what the image shows.
- Code (hooks, REST, PHP snippets) in fenced blocks with a language.
- Internal links are root-relative with trailing slash:
  `[Schedule](/docs/rules/schedule/)` (docs pages live under `/docs/` on the website). Only link to slugs in the page list
  below. Link generously between related pages.
- `sidebar.order` follows the order in the page list.
- Escape `{` `}` and `<` in MDX prose (e.g. write `%post_title%` in
  backticks; template tags in backticks are safe).

## Page list (slug → topic)

Files go in `src/content/docs/docs/<slug>.mdx`; the page is served at `/docs/<slug>/`.

### getting-started/
1. `getting-started/introduction` — What RevivePress is, why republish, how republishing works (re-dating, front page/archives/RSS), main concepts (rules, single post schedules, republish actions), Free vs Premium overview table.
2. `getting-started/installation` — Requirements, install from WordPress.org, activate, install/activate Premium (Freemius), first-run (legacy settings migration from 1.x into a rule if applicable), where menus are.
3. `getting-started/free-vs-premium` — Detailed feature comparison table.
4. `getting-started/quick-start` — Create your first rule step by step and verify it.
5. `getting-started/dashboard` — The RevivePress dashboard screen, dashboard widget (Premium), admin bar or notices if any.
6. `getting-started/how-scheduling-works` — Engine in user terms: schedule rows, Action Scheduler, WP-Cron requirement, timezone/DST behavior, retries, what "Run now" does, Scheduled Tasks screen.
7. `getting-started/glossary` — Plain-language definitions of every term the docs use; other pages link to its anchors.

### rules/
1. `rules/overview` — What a rule is, rule list screen (cards, status, pills, enable/disable, run now, duplicate, delete), free limit of one rule.
2. `rules/create-a-rule` — Add Rule start screen: blank, templates (list each template and its settings), Build with AI; the two-pane builder, section list, live preview, saving (save bar), rule name.
3. `rules/schedule` — Schedule card: every option (frequency/interval, days, times/windows, start/end, etc.), time zone handling.
4. `rules/post-selection` — Post types, statuses, order (oldest first etc.), randomness, age min/max, exclude before date, include/exclude IDs, taxonomies & terms, thumbnail, sticky, posts per run, daily limit, more filters; WooCommerce and Search Console filters summary (link to their pages).
5. `rules/republish-actions` — Republish action (Update / Duplicate / Rewrite & Republish), post position, Advanced: silent publish, keep GUID, jitter, what changes on the post (dates, modified, GUID, permalinks note).
6. `rules/ai-options` — AI refresh & selection card in a rule (title, note, excerpt, facts, meta, review; evergreen selection with min score) — short, link to AI pages.
7. `rules/social-options` — Social sharing card in a rule.
8. `rules/preview-and-testing` — Live preview pane, preview schedule, Run now, checking results in Event Logs.
9. `rules/import-export` — Import/export rules (what's included, never credentials or state).

### single-posts/
1. `single-posts/post-metabox` — Per-post republish scheduling in the editor (metabox fields, block editor and classic), Premium.
2. `single-posts/republish-now` — Instant republish / Republish now actions, row actions, bulk actions.
3. `single-posts/rewrite-and-republish` — Rewrite & Republish flow and Duplicate (clone) in detail.
4. `single-posts/republish-tags` — Republish Tags taxonomy: what it is, manage screen, using it in rules.
5. `single-posts/post-list-columns` — Admin column view, filters/post status filters on the Posts screen.
6. `single-posts/undo-a-republish` — Undo the last republish of a post (date back, AI changes with Premium), where and when it works.

### social/
1. `social/overview` — How social sharing works: accounts, per-rule sharing, auto-publish on republish, dispatcher, retries, reconnect warnings.
2. `social/connect-accounts` — Settings → Social Sharing tab: bring-your-own app, OAuth relay, token networks, account list, reconnecting, removing.
3. `social/share-templates` — Message templates and every template tag (`%post_title%`, `%post_url%`, `%post_content_N%`, `%cf_FIELD%`, Woo `%product_*%`…), per-network length limits, per-account templates.
4. `social/ai-captions` — AI captions for social posts.
5. `social/image-cards` — Image cards generation.
6. `social/evergreen-queue` — Evergreen re-share queue.
7. `social/click-tracking` — UTM click tracking.
8. `social/troubleshooting` — Common sharing errors and fixes.

### social-networks/ (one page each: create the app, required permissions/scopes, callback URL, paste credentials, connect, limits)
1. `social-networks/facebook` 2. `social-networks/x-twitter` 3. `social-networks/linkedin` 4. `social-networks/pinterest` 5. `social-networks/tumblr` 6. `social-networks/threads` 7. `social-networks/instagram` 8. `social-networks/mastodon` 9. `social-networks/bluesky` 10. `social-networks/telegram` 11. `social-networks/discord` 12. `social-networks/google-business-profile`

### ai/
1. `ai/overview` — AI features list, requirements (Abilities API, AI client, connectors), how to connect a provider (Settings → Connectors in WordPress), RevivePress → AI Tools screen.
2. `ai/provider-and-model` — Choosing provider/model (Automatic vs pinned), budgets/limits, Usage & Costs (tokens, estimated cost, monthly token limit).
3. `ai/ai-refresh` — AI refresh on republish (refresh levels, title, note, excerpt, facts with web check, meta), backup and undo.
4. `ai/evergreen-selection` — AI evergreen scoring (AiSelect).
5. `ai/content-refresh-pro` — AI Content Refresh Pro: analyzer, proposals, review queue, editor panel, SEO meta (Yoast, Rank Math, SEOPress, AIOSEO), link checker, applying and undoing.
6. `ai/write-with-ai` — "Write with AI" in the editor (titles, update note, captions…).
7. `ai/assistant` — AI Assistant chat: what it can do, approvals for writes, chat history.
8. `ai/build-rule-with-ai` — Build with AI (RuleDrafter).
9. `ai/mcp` — MCP server: endpoint, OAuth 2.1 / application passwords, connecting Claude/ChatGPT/other clients, rate limits, self-test.
10. `ai/abilities` — Abilities reference (each ability, what it does, inputs, premium or not).

### insights/
1. `insights/results` — Results dashboard (before/after windows, views, channels), free teaser.
2. `insights/view-tracking` — View counting settings (Settings → System & Diagnostics → Data & tracking), the tracker (privacy: no IP/cookies, bots/editors skipped).
3. `insights/weekly-report` — Weekly email report (set in Settings → Emails & Reports).
4. `insights/client-reports` — Monthly client report for agencies (branding, monthly email, print-ready PDF, Send now).
5. `insights/search-console` — Google Search Console connection, sync, metrics.
6. `insights/search-targeting` — Rule Search Console targeting (`search` key).
7. `insights/indexnow` — IndexNow.

### tools/
0. `tools/content-health` — Content Health screen: stale posts in three age bands, exclude/include, Overlap tab (keyphrase/title overlap), Recently republished tab with Undo, editor status line, weekly email section.
1. `tools/archive-block` — "From the archive" block and `[revivepress_archive]` shortcode: recently republished posts on the front end, block options, shortcode options, caching.
2. `tools/calendar` — Content Calendar (view, drag to move, limits).
3. `tools/woocommerce` — WooCommerce rule filters and product housekeeping.
4. `tools/linkboost` — LinkBoost internal link suggestions.
5. `tools/event-logs` — Event Logs screen: events list, levels, filters, search, export CSV, delete, retention/cleanup.
6. `tools/notifications` — Email notifications (Premium).
7. `tools/newsletter-digest` — "From the archive" newsletter digest (Premium): weekly/monthly digest of republished posts to Mailchimp, Kit, Brevo or email, draft vs send, preview and test, schedule, Event Logs.

### settings/
One page per Settings tab, every option with what it does and default.
1. `settings/overview` — Settings screen layout, save bar, tabs list.
2. `settings/display-and-ordering` 3. `settings/editor-and-actions` 5. `settings/social-sharing` 5.5. `settings/emails-and-reports` (Premium: republish alerts, weekly report, monthly client report, newsletter digest; replaced `settings/notifications` and `settings/newsletter`, which redirect here via `redirects` in `astro.config.mjs`) 6. `settings/system-and-diagnostics` 7. `settings/tools-and-database` (import/export settings, reset, database tools, uninstall data).

### account/
These pages describe the store and its policies, not plugin code. Their facts
come from the policies themselves (and the pricing page), so keep them in step
with the RevivePress website.
1. `account/activate-your-license` — Find the license key, activate it (Agree & Activate License), failed activation (cURL, Site Health), move a license (Deactivate License).
2. `account/licenses-and-plans` — Sites per plan, moving domains, multisite, subdomains, lifetime plans, free trial, no chat or phone support, what happens when a yearly license ends.
3. `account/support-policy` — What free and Premium support cover, channels, response times, bug reports, customization.
4. `account/refund-policy` — 7-day money-back guarantee, what it excludes, how to request a refund.
5. `account/licensing-terms` — License length, reselling, updates, support, renewals, refunds.

### help/
1. `help/troubleshooting` — Posts not republishing (WP-Cron, Action Scheduler, caching, time zone), checking Scheduled Tasks and Event Logs, conflicts.
2. `help/faq` — Frequent questions (SEO impact, permalinks with dates, multilingual WPML/Polylang, multisite if supported, caches).
3. `help/critical-error-after-update` — "Critical error" after install/update from missing Action Scheduler tables: rename the folder, Action Scheduler plugin, Tools → Scheduled Actions, restore.
4. `help/give-support-temporary-access` — Temporary login link or a temporary administrator for support, and removing it.
5. `help/keep-revivepress-updated` — Why to update, automatic updates, three ways to update by hand.
6. `help/changelog` — Version history from readme.txt (summarize 2.x in detail, older versions briefly).

### developers/
1. `developers/hooks` — Actions and filters reference (`revivepress/…` hooks; search the code for `do_action`, `apply_filters`, `$this->do_action`, `$this->do_filter`). Name, when it fires, parameters, example.
2. `developers/rest-api` — REST routes under `revivepress/v1` (route, method, permission, purpose).
3. `developers/data-reference` — Tables, options, post meta, Action Scheduler hooks, uninstall behavior.
4. `developers/capabilities` — Capability filter `revivepress/manage_options_capability`, Capabilities class.
5. `developers/wp-cli` — `wp revivepress` WP-CLI commands (rules, schedule, Content Health, republish, undo, reconcile): synopsis, options, examples (`includes/Cli/`, Premium `includes/Core/Premium/Cli/`).

## Screenshots

Captured from a real site at 2× (1200 px wide content), with the WordPress
admin bar, menu and personal data removed. Available files in
`public/screenshots/`:

| File | Shows |
|---|---|
| rules-list.png | RevivePress → Dashboard: Republish Rules list with the Global Republish card |
| rule-add.png | Add Rule start screen: Build with AI, Start from scratch, templates |
| rule-builder.png | Rule builder top: Schedule card, section list, Schedule preview, Save Rule / Duplicate / Export |
| rule-schedule.png | Rule builder: Schedule card only (One-time / Recurring / Custom dates, Best time to republish suggestion, weekdays, daily window, starts/ends) |
| rule-selection.png | Rule builder: Post selection card |
| rule-action.png | Rule builder: Republish action card |
| rule-ai.png | Rule builder: AI refresh & selection card (Premium) |
| rule-social.png | Rule builder: Social sharing card |
| settings-display.png | Settings → Display & Ordering (tab list on the left) |
| settings-editor.png | Settings → Editor & Actions |
| settings-notifications.png | Settings → Emails & Reports (Republish alerts card) |
| settings-social.png | Settings → Social Sharing: tracking card, network tabs (Facebook selected, no accounts), image cards |
| social-queue.png | Settings → Social Sharing: Evergreen re-share queue card (off) |
| settings-system.png | Settings → System & Diagnostics |
| settings-tools.png | Settings → Tools & Database |
| ai-assistant.png | RevivePress → AI Tools → Assistant with a health-check chat |
| ai-usage.png | RevivePress → AI Tools → Usage & Costs with seeded sample usage, limits and prices |
| content-health-overlap.png | Content Health → Overlap tab with seeded keyphrase and title groups |
| ai-provider.png | RevivePress → AI Tools → AI Provider (status, provider and model, connectors) |
| ai-writer.png | RevivePress → AI Tools → In the Editor (AI box in the editor, Write with AI) |
| ai-apps.png | RevivePress → AI Tools → AI Apps (MCP): MCP server on, Claude setup steps, connected apps, health |
| ai-writer-box.png | RevivePress AI box, Write with AI tab (Title ideas and Update note cards) |
| ai-refresh-box.png | RevivePress AI box, Refresh with AI tab (What to look for tiles, Refresh with AI button) |
| post-metabox.png | Post editor RevivePress box: When to republish + Republish behavior |
| posts-list.png | Posts list with RevivePress columns / row actions |
| event-logs.png | RevivePress → Event Logs with filter card |
| republish-tags.png | Republish Tags screen |
| results.png | RevivePress → Results: tiles, daily views chart, every republish table |
| results-hours.png | RevivePress → Results: When your readers arrive card (busiest windows, weekday × hour heatmap) with seeded sample views |
| search-seo.png | RevivePress → Search & SEO |
| calendar.png | RevivePress → Calendar, month view with upcoming Global Republish runs |
| scheduled-tasks.png | Scheduled Tasks screen |

To capture new ones after a UI change, see "Keeping the docs in sync" in the
plugin's `AGENTS.md`.
