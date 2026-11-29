# ComputerJy 2.0

A hybrid classic WordPress theme for computerjy.com: PHP templates plus a full
`theme.json` so the block editor matches the front end.

Direction: **Terminal** — square corners, real gaps between cards, featured
images that zoom on hover, monospace labels around humanist body copy.

## Install

```bash
cd theme && zip -r ../computerjy-2.zip . -x ".*"
```

Upload in **Appearance → Themes → Add New → Upload Theme**, then:

1. **Appearance → Menus** — assign _Primary Navigation_ (Home, Tech Tips,
   Entertainment, Contact) and optionally _Footer Links_.
2. **Appearance → Customize → ComputerJy: Brand & Social** — eyebrow tagline
   and social URLs.
3. **Appearance → Customize → ComputerJy: Sponsor Slots** — paste AdSense or
   sponsor markup per slot.
4. **Settings → Reading** — posts per page (`computerjy2_posts_per_page`
   filter overrides it in code).
5. Copy `logo-icon.svg` into `assets/images/` or set a custom logo.

## Templates

| File                                               | Covers                                                   |
| -------------------------------------------------- | -------------------------------------------------------- |
| `index.php`                                        | Home / blog feed: lead block + Latest grid               |
| `single.php` + `template-parts/content-single.php` | Single post                                              |
| `page.php`                                         | Page (narrow reading shell; wide + leaderboard on front) |
| `page-templates/full-width.php`                    | Full-width page template                                 |
| `page-templates/landing.php`                       | Edge-to-edge landing page template                       |
| `archive.php`                                      | Generic archive                                          |
| `category.php`                                     | Category archive with hero band                          |
| `author.php`                                       | Author profile page                                      |
| `search.php`, `searchform.php`                     | Search results and form                                  |
| `404.php`                                          | Not found + latest posts                                 |
| `comments.php`                                     | Chat-bubble comment thread                               |
| `sidebar.php`                                      | Author, trending, categories, tags, sticky slot, widgets |

## Layout slots

`computerjy2_slot( $id )` renders a container with a minimum reserved height;
responsive units can grow taller. Slots: `leaderboard`, `infeed`, `inarticle`,
`sidebar`. Populated slots allow responsive units to expand beyond the column.
The sidebar's sticky group returns to normal flow at viewport widths of 900px
or less, where the sidebar moves below the article.

Fill a slot three ways:

- paste markup in the Customizer,
- `add_action( 'computerjy2_slot_inarticle', $callback )`,
- let a plugin inject into the container.

With the AdSense publisher ID configured, the theme loads `adsbygoogle.js` in
the head. Paste only each unit's `<ins>` element and its initialization script
into the slot; omit the duplicate external loader included in Google's snippet.
Keep Cloudflare's Google tag gateway off: its injected loader can read consent
before the theme sets defaults. Google's consent message is supplied separately
through AdSense Privacy & messaging.

For placements inside articles, use the reserved in-article slot. The live
site has seen in-page Auto ads insert a container directly inside an article
list, which breaks its list semantics. In the AdSense dashboard, use the
[Excluded areas control](https://support.google.com/adsense/answer/12626543)
to exclude the affected article areas. If the preview cannot reliably exclude
those areas, turn off in-page Auto ads under **In-page formats** and use
manually placed units. Verify with a signed-out article load that includes a
list and keep the AdSense loader for the units and consent message.

Filters: `computerjy2_infeed_interval`, `computerjy2_inarticle_after_paragraph`,
`computerjy2_posts_per_page`, `computerjy2_content_width`.

## Plugin support

- **Gutenberg** — `theme.json` (palette, gradients, duotones, type scale,
  spacing, block styles) plus `assets/css/editor-style.css`; two block patterns.
- **Yoast SEO / Rank Math** — breadcrumbs defer to whichever is active;
  primary-term selection is honoured by the category chip.
- **Contact Form 7** — themed inputs; CF7's CSS/JS is dequeued on pages with no
  form; `wpcf7_autop` disabled.
- **Jetpack** — newsletter signup, responsive
  videos, content options, related-posts de-duplication.
- **AdSense / sponsor plugins** — the reserved slots above.
- **Caching plugins** — related and trending queries are transient-backed and
  purge on publish, on comment, and on the common cache-flush hooks.
- **AMP** — the JS bundle is dequeued on AMP requests; all layout is CSS-only.

## Theme modes

Dark is the default token set. `data-theme="light"` flips every token. On first
visit the theme follows the OS setting; the header toggle persists an explicit
choice in `localStorage`.
