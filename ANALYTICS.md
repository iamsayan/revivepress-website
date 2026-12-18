# Analytics

The site measures visits with Google Analytics 4 (property `G-6714WNB4MZ`, set in `src/data/site.ts`) under Google Consent Mode, and can also count visits with Cloudflare Web Analytics. This page lists what is tracked and the dashboard steps that make it show up in reports.

## What the site sends

Page views and Google's automatic events (scrolls, outbound clicks, file downloads) come from GA4's enhanced measurement. On top of those:

| Event | When | Parameters | Sent from |
| --- | --- | --- | --- |
| `get_free` | A link to the free plugin on WordPress.org is clicked. | `link_location`, `link_text` | `analytics/Events.astro` |
| `cta_click` | A button (`.btn`) or an element with `data-track` is clicked. | `cta_text`, `cta_location`, `link_url` | `analytics/Events.astro` |
| `begin_trial`, `begin_checkout` | A trial or checkout link is clicked. | `items` (plan, sites, billing cycle) | `Checkout.astro` |
| `start_trial`, `purchase` | The Freemius checkout overlay finishes. | `transaction_id`, `value`, `currency`, `items` | `Checkout.astro` |
| `pricing_cycle` | Annual / Lifetime is switched on the pricing page. | `billing_cycle` | `analytics/Events.astro` |
| `faq_open` | An FAQ answer (any `<details>`) is opened. | `question`, `faq_location` | `analytics/Events.astro` |
| `tab_select` | A tab is picked, such as a network in the social previews. | `tab_text`, `tab_location` | `analytics/Events.astro` |
| `widget_use` | A demo is first used on a page (`data-track-widget`: `rule-playground`, `before-after`). | `widget` | `analytics/Events.astro` |
| `blog_check` | "Check my blog" finishes. Never the blog's address. | `check_result` (`shown`, `no_posts` or an error code), `stale_share` (`0-24%` … `75-100%`) | `BlogCheck.astro` |
| `search` | A search on the site or in the docs, once typing pauses. | `search_term` | `analytics/Consent.astro` |
| `search_no_results` | A search that found nothing. | `search_term` | `analytics/Events.astro` |
| `docs_feedback` | "Was this page helpful?" at the end of a docs page. | `helpful` (`yes`, `no`), `page_path` | `components/docs/Footer.astro` |
| `page_not_found` | The 404 page is shown. | `page_path`, `page_referrer` (host and path) | `pages/404.astro` |

The location parameters (`link_location`, `cta_location`, `faq_location`, `tab_location`) name the part of the page: a `data-track-section` attribute, the section's `id`, its `aria-labelledby`, its heading as a slug, or `header`, `nav`, `footer`, `docs-content`. Give a section `data-track-section="…"` to name it yourself.

To track another element, add `data-track` (and optionally `data-track-label="…"`) and it is sent as `cta_click`.

Links from inside the plugin carry `utm_source=wp-admin`, `utm_medium=plugin`, `utm_campaign=free` or `premium`, and `utm_content=<screen>` (`Helpers/Docs.php` in the plugin), so in GA they show as the source "wp-admin / plugin".

## One-time setup in Google Analytics

1. **Key events.** Admin → Data display → Events: mark `get_free`, `start_trial` and `purchase` as key events (and `begin_trial` and `begin_checkout` if you want the funnel steps counted too). They appear in the list after they first happen.
2. **Custom dimensions.** Admin → Data display → Custom definitions → Create custom dimension, scope **Event**, one for each parameter you want in reports: `link_location`, `cta_text`, `cta_location`, `billing_cycle`, `question`, `widget`, `check_result`, `stale_share`, `helpful`, `page_referrer`. Reports only show data collected after the dimension exists.
3. **Search Console.** Admin → Product links → Search Console links → Link, and pick the `wprevivepress.com` property. Then Reports → Library → publish the Search Console collection.
4. **Data retention.** Admin → Data collection and modification → Data retention: 14 months (the privacy policy says so).
5. **Funnel.** Explore → Funnel exploration with the steps: session start → `get_free` or `begin_trial` → `start_trial` → `purchase`. Break it down by **Session source / medium** to compare channels, including "wp-admin / plugin".

## Cloudflare Web Analytics (optional)

It is cookieless, needs no consent and counts every visitor, also those who decline Google Analytics, so it shows the true number of visits next to GA's details.

1. In the Cloudflare dashboard, open **Analytics & Logs → Web Analytics → Add a site**, and add `wprevivepress.com`.
2. Copy the `token` value from the JS snippet it shows.
3. Put it in `CF_BEACON_TOKEN` in `src/data/site.ts` (it is public: it ends up in every page), or set `PUBLIC_CF_BEACON` in the build environment, and deploy. The privacy policy then mentions Cloudflare Web Analytics by itself.

Use the token or Cloudflare's "automatic setup", not both, or each visit is counted twice.

## Testing without polluting the data

Build or run the site with `PUBLIC_GTAG_SRC=/no-gtag-in-tests.js`: gtag.js then never loads, while every event still lands in `window.dataLayer`, where you can read it in the browser console. Rebuild without the variable before deploying.

Purchases: Freemius' dashboard has the exact sales and revenue. GA's `purchase` events are for attribution (which page and channel led to a sale), and miss visitors who block or decline analytics.
