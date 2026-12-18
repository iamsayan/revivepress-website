# RevivePress relay (api.wprevivepress.com)

A Cloudflare Worker that replaces the old PHP site at `api.wprevivepress.com`.
It holds no secrets and stores nothing, so there is nothing to update or back up.

## What it answers

| Path | What happens |
| --- | --- |
| `/auth/facebook`, `instagram`, `threads`, `linkedin`, `pinterest`, `google-business` | Sends the sign-in `code` back to the site that started it, as `auth_code`, to `admin-post.php?action=wpar_add_<network>_account` |
| `/auth/twitter`, `/auth/tumblr` | Same, with `oauth_token` and `oauth_verifier` (OAuth 1.0a) |
| `/auth/google` | Search Console: `code` or `error` to `admin-post.php?action=rvp_seo_google_callback` |
| `/auth/success?provider=…` | The "connected" page that closes the sign-in popup |
| `/go/social`, `/go/roadmap`, `/free-demo`, `/premium-demo`, `/demo-auto-login`, `/demo-auto-login-free` | Old redirects, unchanged |
| `/` | `{"message": "Welcome to RevivePress API."}` |

Old `.php` forms (`/auth/facebook.php`) still work. Anything else returns 404.

The site to return to comes from the OAuth `state` (`<site>.<token>`). The Worker
only redirects to `<site>admin-post.php` on a plain http(s) admin URL, so it
can't be used to send people to an arbitrary address. Search Console and Google
Business Profile also require the one-time token.

## Test

```bash
npm test
```

## Deploy

1. Sign in to Cloudflare once: `npx wrangler login`.
2. Deploy: `npm run deploy`. Until the DNS step below, it's only live at
   `revivepress-relay.<account>.workers.dev`. Try
   `https://revivepress-relay.<account>.workers.dev/auth/success?provider=facebook`.
3. Switch `api.wprevivepress.com` to the Worker. In Cloudflare, under DNS for
   `wprevivepress.com`, make sure the `api` record is **Proxied** (orange cloud).
   The route in `wrangler.jsonc` (`api.wprevivepress.com/*`) then answers every
   request, and the old server no longer receives any.
4. Check `https://api.wprevivepress.com/` returns the welcome JSON, then connect
   one network from a test site.
5. Once it works, shut down the old server and point the `api` record at a
   placeholder: an `AAAA` record to `100::`, still proxied. The Worker keeps
   answering.

If `wprevivepress.com` isn't on Cloudflare, move its nameservers there first,
or use a hostname that is, and change it in the plugin.

Rolling back: delete the route in Cloudflare (Workers → revivepress-relay →
Settings → Domains & Routes). Requests go back to whatever the `api` record
points at.
