# ComputerJy 2.0 — WordPress theme

Classic PHP theme with a full `theme.json`. Text domain `computerjy2`, prefix
`computerjy2_`. Ships as the theme directory itself: this folder IS the theme
root (`style.css` + `index.php` at top level).

## Local development

```bash
# from the WordPress install (this repo folder becomes the theme dir)
cp -r /path/to/computerjy wp-content/themes/computerjy-2
wp theme activate computerjy-2

# or with wp-env / Local / Studio, symlink the folder into wp-content/themes
```

The repo also carries the deploy tooling and tests. Deploy with
`deploy/deploy-theme.sh` — it stages the theme from an allowlist and copies
`public/` (agent-discovery files, `markdown.php`) into the WordPress
DocumentRoot, then flushes the W3TC page cache and purges Cloudflare so the
new asset versions reach visitors. `STAGE_ONLY=1` builds the tree without SSH.
The script sources `.env` and its `SERVER_HOST` wins over the environment, so
never run it from the repo root without `STAGE_ONLY=1` unless you mean to deploy.

`design-system/`, `ds-bundle/`, `src/`, `workers/` and `docs/` are untracked
leftovers from the Astro era — ignore them.

`main` is protected ("Protect main" ruleset): branch, open a PR, let `ci` +
`CodeQL` pass. Never push to `main` directly.

`inc/computerjy-*.php` are standalone single-file plugins (currently the
edge-cache purge), hand-installed into `wp-content/plugins`, never required by
`functions.php`; their secrets are `wp-config.php` constants.
`deploy-theme.sh` doesn't ship them, so the origin copy drifts: `diff` it over
SSH and install with `sudo install -o www-data -g www-data -m 644`.

There is no build step. CSS and JS are hand-written; do not introduce a bundler
without asking. `functions.php` inlines `theme.css` + `fonts.css` into `<head>`
under the src-less `computerjy2-theme` handle (nothing render-blocking), so the
live HTML has no stylesheet `<link>`; the files still ship for the previews and
the block editor. `tests/head-assets.test.ts` guards this and the gtag defer.

## Verification

- `npm test` — vitest over `tests/`: `scripts/`, `deploy/`, the vhost, and
  PHP helpers driven through `php -r` (files that must load from the CLI
  return early on `PHP_SAPI === 'cli'`, e.g. `public/markdown.php`).
- `composer install && composer lint` (or `vendor/bin/phpcs <file>` when
  `composer` isn't on PATH) — phpcs with the security / i18n /
  prefix rules in `phpcs.xml`; `npm run lint:php` is the plain `php -l` sweep.
- CI (`.github/workflows/ci.yml`) is one job running exactly those commands
  plus `npm run format:check`, `npm test` and actionlint; `ci` and `CodeQL`
  are the required checks on `main`.
- Scheduled workflows (cert / Cloudflare monitors) never run on a PR: verify
  with `gh workflow run <file> --ref <branch>` before the owner merges. actionlint
  (reviewdog) fails past 10 annotations per step in a touched file; ignores go
  in `.github/actionlint.yaml`.
- No WordPress runs locally. WP-bound code is verified against the origin
  through an SSH tunnel (creds in `.env`):
  `ssh -i $KEY_PATH -f -N -L 8443:127.0.0.1:443 $SERVER_USER@$SERVER_HOST`, then
  `CONNECT_TO=www.computerjy.com:443:127.0.0.1:8443 MODE=wordpress LIVE_SLUGS=1 scripts/check-urls.sh`
  (or `curl --connect-to …`). On the server itself:
  `curl -sk --resolve www.computerjy.com:443:127.0.0.1 https://www.computerjy.com/…`.
  Run the same check without `CONNECT_TO` against the live edge after a deploy,
  with `EDGE=1` to assert the Cloudflare cache matrix (`cf-cache-status` per
  cookie / `Accept: text/markdown` / REST / static row, and the `s-maxage`).
- Without SSH, read public facts from `/wp-json/` and the live HTML.
- Check the visitor view with the Chrome DevTools MCP in an `isolatedContext`.
  Claude in Chrome is logged in as admin, and its JavaScript tool failed on
  article pages here.
- Jetpack markup can't run locally or in the previews, so check signup and
  comment changes on the live site after deploy.
- The owner merges and deploys, so hand over a green PR rather than merging.
- `deploy/lightsail-apache.conf` is read by `tests/apache-vhost.test.ts`: the
  `Link` header (the agent-discovery contract), the edge `Cache-Control`
  expression and the redirect rules it asserts must stay byte-identical.
- The vhost isn't shipped by `deploy-theme.sh`. On the origin it is
  `/etc/apache2/sites-available/computerjy-headless.conf`: diff, back up, `install`, then
  `sudo apache2ctl configtest && sudo systemctl reload apache2`.

Two static previews render the real `assets/css/theme.css` and
`assets/js/theme.js` with no WordPress: `preview-home.html`,
`preview-single.html`. Open them in a browser to check styling changes fast.
Keep them in sync when you change markup structure: `tests/site-interactions.test.ts`
drives `preview-single.html` in headless Chrome (header, search, drawer, theme menu).
To view them in the in-app browser, serve the folder (`python3 -m http.server 8765`);
opened straight from disk, the page is shown to you but Claude can't read or screenshot it.

## Production (origin + Cloudflare)

- wp-cli on the origin: `sudo -u www-data wp --path=/var/www/wordpress …`.
  W3TC's `flush all` / `fix_environment` can take minutes — wrap in `timeout`.
- Cloudflare caches anonymous HTML for 1 h from the vhost's `s-maxage`. The
  Cache Rule **must** keep the `wordpress_logged_in_` / `wp-postpass_` /
  `comment_author_` cookie bypasses and the `Accept: text/markdown` bypass
  (`not any(http.request.headers["accept"][*] contains "text/markdown")`) —
  Cloudflare ignores `Vary`, so without it agents receive cached HTML. Manual
  purge: `wp eval 'computerjy_edge_cache_purge();'`.
- Cloudflare's **Google tag gateway must stay off** — it injects its own gtag
  snippet (`/wow2/`) at the edge, and once carried the dead Astro property
  `G-0E6WH95Q6Z` (still in `.env`). The only GA4 property is `G-MYP6LK1T99`
  (theme mod `computerjy2_ga4_id`); the theme loads it after first
  interaction / idle. Cloudflare Web Analytics (`beacon.min.js`) stays on.
  Edge injections only appear with a browser UA **and** `Accept: text/html` —
  plain `curl` gets a clean page, so verify with both headers.
- Consent: Google's certified CMP (AdSense → Privacy & messaging, European
  regulations message with consent mode on for ads + analytics), loaded by the
  AdSense tag (theme mod `computerjy2_adsense_id`, publisher
  `pub-4480676073741111`, `public/ads.txt`). `computerjy2_analytics()` sets the
  Consent Mode v2 defaults first: denied in the EEA/UK/CH, granted elsewhere.
  The footer's "Privacy and cookie settings" button only appears where GDPR
  applies. Keep Auto ads off until ads are wanted. The CMP only shows to EU
  visitors, so check it on the live site from an EU IP.
- Traffic data lives only in GA4 (property ID `551843372`): Jetpack Stats is off, so
  WordPress.com stats tools fail. Read the GA4 Data API by impersonating
  `ga4-reader@computerjy-analytics.iam.gserviceaccount.com` (Viewer); ADC login is blocked.
- W3TC: page cache Disk:Enhanced, object cache Redis (shared with wp-cli via
  `objectcache.enabled_for_wp_cli`, so cron and deploy flushes are real),
  database cache **off**. Keep **off**: Browser Cache → HTML and "Other"
  `Cache-Control`/`Expires` (the latter put a 1-year `max-age` on REST JSON),
  `minify.*.http2push` (emits a `103` preload for a file that doesn't exist),
  the duplicate security headers. `search-index.json` and `markdown.php` are in
  the never-cache list.
- W3TC's Cloudflare extension is active with credentials but
  `cloudflare.pagecache` is off, so it purges only on flush-all; the edge-cache
  plugin is the only purge on publish/comment/term/menu/Customizer. Keep it
  (its token is cache-purge-scoped and lives in `wp-config.php`).
- Jetpack is trimmed to what the theme uses (comments, protect, monitor,
  subscriptions, publicize, SEO tools, sitemaps). Sharing, Photon / Site
  Accelerator, Carousel and the WAF are off on purpose: the theme
  renders its own share block and image lightbox, images must stay
  same-origin, Cloudflare is the WAF. Jetpack's related posts are suppressed
  by the theme (Customizer toggle). Nothing checks for broken links: the
  broken-link-checker plugin and its `link-check` workflow replacement are both
  gone (the workflow took about 8 minutes a run).
- The WordPress MCP Adapter endpoint is `/wp-json/mcp/mcp-adapter-default-server`. It exposes only
  core site/user/environment info and Jetpack Forms; use wp-cli for plugins, users and comments.
- SEO is Jetpack SEO tools (title, description, canonical, OG/Twitter, JSON-LD
  for the site, articles and author) plus `inc/seo.php` (breadcrumb
  JSON-LD, with the category on posts, so Jetpack → SEO → Schema → Breadcrumbs stays
  **off**; `og:image:alt`, noindex on date/author archives,
  legacy-URL 301s); Yoast is gone. Jetpack serves `/sitemap.xml`; the vhost
  301s `/sitemap-index.xml` and `/sitemap_index.xml` there.
- Permalinks are `/%year%/%monthnum%/%postname%/`. The old `/posts/<slug>`
  and wrong-date URLs are 301'd by `inc/seo.php` on exact slug match (core's
  fuzzy 404 guess is off); the vhost must not rewrite them.
- Newsletter signup is Jetpack's block, not the shortcode, which posts back with
  a nonce and silently drops signups once a cached page's nonce expires. The
  block sets inline styles, so `.newsletter-box` overrides use `!important`.
- The site icon must be opaque. WordPress.com emails use it, and a transparent
  lossy WebP showed black and color blocks there. Uploads are served as WebP.
- `sidebar-1` widgets are database settings, shown under the theme's sidebar.
  Check them in the live HTML, because a Tag Cloud has no title.
- Comments render through Jetpack's hosted form, which mounts the submit button
  in `span.jetpack-comments__submit` (no `.form-submit`), disabled until there
  is text. WP-Cron runs from
  `/etc/cron.d/computerjy-wp-cron`, not page loads.
- The monitors SSH in as `cjy-monitor`, whose key is forced to `deploy/cjy-monitor`
  (`cert` / `ufw` only, backed by `/etc/sudoers.d/cjy-monitor`). A new remote
  command means updating that script and the sudoers rule on the origin first.
  The origin host key is pinned in the `LIGHTSAIL_KNOWN_HOSTS` secret.
- `public/` files are served straight from the docroot by the vhost's real-file
  check.

## Architecture

- `functions.php` — setup, image sizes, menus, widget areas, enqueues; requires
  everything in `inc/`.
- `template-parts/` — `content-{card,lead,side,single,page,none}.php`,
  `sidebar-list.php` and `feed-grid.php` (the post loop + in-feed slot);
  top-level templates only compose these. `page-templates/` — `full-width.php`,
  `landing.php`.
- `inc/template-tags.php` — `computerjy2_reading_time()`,
  `computerjy2_category_chip()`, `computerjy2_breadcrumbs()`,
  `computerjy2_pagination()`, `computerjy2_eyebrow_strip()`,
  `computerjy2_byline_links()`, `computerjy2_card_tags()`,
  `computerjy2_card_date()`, `computerjy2_newsletter_form()`,
  `computerjy2_thumb()` (falls back to
  `computerjy2_fallback_image_url()`: the Customizer "Default post image" or
  `assets/images/post-placeholder.svg`), `computerjy2_brand_mark()`.
- `inc/icons.php` — `computerjy2_icon()`, inline network logos.
- `inc/slots.php` — `computerjy2_slot( $id )` renders a height-reserved sponsor
  container, or nothing when the slot has no sponsor. Slot ids: `leaderboard`,
  `infeed`, `inarticle`, `sidebar`. The in-article slot is injected by a
  `the_content` filter, not by a template.
- `inc/related.php` — related + trending queries, transient-cached, purged on
  `save_post`, `wp_insert_comment`, and common cache-plugin flush hooks.
- `inc/search-index.php` — serves `/search-index.json` (the ⌘K dataset the
  discovery layer advertises) in the shape the Astro build produced; transient
  `cjy2_search_index`, flushed with the related/trending caches.
- `inc/plugin-compat.php` — CF7, Jetpack, AMP, SEO plugins, cache plugins.
- `inc/seo.php` — breadcrumb JSON-LD, robots/OG tweaks, legacy `/posts/` redirects.
- `public/markdown.php` — `Accept: text/markdown` handler for agents, reads
  WordPress via `wp-load.php`. Contract: `.agents/rules/ai-agent-discovery.md`.
- `scripts/check-urls.sh` — URL parity checker (`MODE=astro|wordpress`,
  `LIVE_SLUGS=1`, `--print-urls`); run after any permalink or vhost change.
- `inc/customizer.php` — brand/social, layout, sponsor slots.
- `inc/comment-walker.php` — `computerjy2_comment()` callback (chat bubbles).
- `inc/block-patterns.php` — two patterns in the `computerjy2` category.

## Conventions

- **Styling lives in `assets/css/theme.css`**, organised in numbered sections.
  Fonts are self-hosted: `assets/css/fonts.css` holds the `@font-face` rules for
  the variable woff2 files in `assets/fonts/` (OFL); `functions.php` enqueues it
  on the front end and in the block editor and preloads the two latin files.
  Colors come from the token block in §1 — never hardcode a hex in a component
  rule; add or reuse a `var(--*)`.
- **Dark is the default token set.** `[data-theme="light"]` overrides it, and the
  time-of-day palettes `[data-palette="golden"|"blue"]` recolour on top of
  dark/light. A new color token goes in the dark and light blocks (palette blocks
  only where they differ; one that is the same everywhere or derived from
  `--bg-base`, like `--swatch-*` / `--scrim-*`, lives only in `:root`), and must clear WCAG AA (4.5:1) for body text on
  `--bg-base` in every palette (`tests/contrast.test.ts` checks every `--text-*`
  token against every `--bg-*`). The pref → theme/palette map lives twice: the
  pre-paint script in `header.php` and `PREFS` in `assets/js/theme.js`; change
  both. `--brand-blue/purple/pink/orange`
  are for borders, backgrounds and gradients only — as text use
  `--text-accent-blue`, `--text-accent-purple`, `--text-error`.
- **Avoid class names containing `ad`, `ads`, `banner`, `share`, `social`** —
  browser filter lists hide them and the element vanishes for real visitors.
  This is why the share rails are `.byline-links` / `.post-links-row` and the
  footer icons are `.profile-links`.
- Square corners, real gaps between cards (`--gutter` via `.tile-grid`),
  monospace for small labels (`--font-mono`) and humanist for body copy
  (`--font-body`).
- Network logos are inline SVGs from `inc/icons.php` on plain links, never the
  networks' own widgets. `--net-*` tokens must clear 3:1 under `--net-fg`.
- Keep `computerjy2_posts_per_page` a multiple of 3. The Lead block takes 3 posts
  and the Feed has 3 columns, so other values leave a hole in the grid.
- Use the terms in `GLOSSARY.md` in code comments, PRs and docs.
- The ComputerJy Design System artifact mirrors `theme.css` and the templates, so
  update it after a deploy that changes them.
- Escape on output (`esc_html`, `esc_url`, `esc_attr`, `wp_kses_post`). The one
  deliberate exception is admin-entered sponsor markup in `inc/slots.php`.
- `phpcs.xml` enforces `WordPress.Security`, `WordPress.DB`, deprecated-API
  checks, the `computerjy2` text domain and global prefixing (prefix
  `computerjy` is allowed only for the standalone plugins). WordPress style —
  4-space indent, Yoda conditions (`'publish' === $status`), spaces inside
  parentheses — is convention here, not lint-enforced.
- Transients use the `cjy2_` prefix. `inc/related.php` stamps its keys with a
  generation number (`computerjy2_cache_key()`); `computerjy2_flush_caches()`
  bumps it on real saves (not autosaves/revisions), approved comments and
  `switch_theme`, which invalidates through any object cache (the origin runs
  Redis), then fires the `computerjy2_flush_caches` action. Use
  `computerjy2_cache_key()` for new cached queries, or hook
  `computerjy2_flush_caches` and `delete_transient()` as
  `inc/search-index.php` does.

## Extension points

```php
add_filter( 'computerjy2_posts_per_page', fn() => 12 );
add_filter( 'computerjy2_infeed_interval', fn() => 4 );
add_filter( 'computerjy2_inarticle_after_paragraph', fn() => 2 );
add_filter( 'computerjy2_brand_accent', fn() => 'Jy' );
add_action( 'computerjy2_slot_sidebar', 'my_sponsor_render' );
```

## Not done yet

- No `languages/*.pot` — run `wp i18n make-pot . languages/computerjy2.pot`.
- No RTL stylesheet (`rtl.css`).
- Trending is comment-count based; swap in real analytics if you have them.
