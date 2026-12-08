import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

const chrome = process.env.CHROME_BIN || 'google-chrome';
const hasChrome = spawnSync(chrome, ['--version']).status === 0;

it.skipIf(!hasChrome)(
  'keeps search, navigation, and the article image viewer operable',
  () => {
    const dir = mkdtempSync(join(tmpdir(), 'cjy-interactions-'));
    try {
      const preview = readFileSync('preview-single.html', 'utf8');
      const base = pathToFileURL(process.cwd() + '/').href;
      const fixture = preview
        .replace('<head>', `<head><base href="${base}">`)
        .replace(
          '<script src="assets/js/theme.js" defer></script>',
          `<pre id="result"></pre><script>
            const find = (selector) => document.querySelector(selector);
            const report = {};
            const search = find('.search-modal-card');
            const drawer = find('.mobile-drawer');
            const menu = find('.mobile-menu-btn');
            const trigger = find('.search-trigger-btn');
            const theme = find('.theme-toggle-btn');
            const fallbackMenu = find('.mobile-nav-fallback');
            location.hash = fallbackMenu.hash;
            report.fallbackNavigation = getComputedStyle(fallbackMenu).display !== 'none' &&
              getComputedStyle(find('.site-nav')).display !== 'none';
            history.replaceState(null, '', location.pathname);
            report.fallbackSearch = trigger.search === '?s=' && trigger.hash === '#site-search-form';
            document.documentElement.dataset.theme = 'light';
            let requests = 0;
            window.fetch = async () => ++requests === 1
              ? new Response(null, { status: 503 })
              : new Response(JSON.stringify([
                  { title: 'Article', url: 'https://example.com/article/', date: '10/11/2026' }
                ]));

            document.addEventListener('DOMContentLoaded', async () => {
              const swatch = (pref) => find('.theme-swatch[data-pref="' + pref + '"]');
              report.lightToggle = swatch('light').getAttribute('aria-pressed');
              theme.click();
              report.themeMenu = find('.theme-menu').matches(':popover-open');
              swatch('golden').click();
              report.darkToggle = swatch('light').getAttribute('aria-pressed');
              report.goldenPalette = [
                document.documentElement.dataset.theme,
                document.documentElement.dataset.palette,
                swatch('golden').getAttribute('aria-pressed'),
                find('.theme-menu').matches(':popover-open'),
              ].join();

              menu.click();
              report.drawerFocus = document.activeElement.getAttribute('aria-label');
              document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'k', ctrlKey: true, bubbles: true, cancelable: true
              }));
              report.oneDialog = search.open && !drawer.open;
              const input = find('.search-modal-input');
              find('.site-brand').focus();
              report.inertBackground = document.activeElement === input;
              report.recentPosts = !find('.search-recent').hidden;
              find('.search-modal-card .search-close-btn').click();
              report.returnedToMenu = document.activeElement === menu;

              trigger.click();
              const status = find('[role="status"]');
              async function query(value) {
                input.value = value;
                input.dispatchEvent(new Event('input'));
                await new Promise((resolve) => setTimeout(resolve, 10));
                return status.textContent;
              }
              const firstQuery = query('article');
              report.loading = status.textContent;
              report.error = await firstQuery;
              report.match = await query('article');
              report.empty = await query('missing');
              report.requests = requests;
              find('.search-modal-card .search-close-btn').click();
              report.returnedToSearch = document.activeElement === trigger;

              const hero = find('.hero-viewer-trigger');
              hero.click();
              report.heroDialog = find('dialog.lightbox').open;
              find('.lightbox [data-zoom="close"]').click();
              report.returnedToHero = document.activeElement === hero;

              const inlineImage = find('.entry-content figure img');
              await inlineImage.decode();
              inlineImage.scrollIntoView({ block: 'center', behavior: 'instant' });
              const readingPosition = () => {
                const { x, y, width } = inlineImage.getBoundingClientRect();
                return [x, y, width, scrollY].join();
              };
              const beforeOpening = readingPosition();
              report.scrolledIntoArticle = scrollY > 0;
              inlineImage.click();
              const viewer = find('dialog.lightbox');
              const closeViewer = find('.lightbox [data-zoom="close"]');
              report.imageDialog = viewer.open && document.activeElement === closeViewer;
              report.dimmedArticle = getComputedStyle(viewer).backgroundColor !==
                'rgba(0, 0, 0, 0)';
              // The scrollbar gutter, which the viewer can't reach, is dimmed too.
              report.dimmedGutter = getComputedStyle(document.documentElement).backgroundColor !==
                'rgba(0, 0, 0, 0)';
              // A tap that starts zoomed and ends at fit (double-tap out) keeps it open.
              const stage = find('.lightbox-stage');
              find('.lightbox [data-zoom="in"]').click();
              stage.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
              find('.lightbox [data-zoom="fit"]').click();
              stage.click();
              report.zoomOutStaysOpen = viewer.open;
              report.stationaryArticle = readingPosition() === beforeOpening;
              closeViewer.click();
              report.returnedToImage = document.activeElement === inlineImage &&
                readingPosition() === beforeOpening;
              // Space opens on keyup, like a button, so its keyup can't hit the close button.
              const space = (type) => inlineImage.dispatchEvent(
                new KeyboardEvent(type, { key: ' ', bubbles: true, cancelable: true })
              );
              space('keydown');
              report.spaceOpensOnKeyup = !viewer.open;
              space('keyup');
              report.spaceOpensOnKeyup &&= viewer.open;
              closeViewer.click();
              find('#result').textContent = JSON.stringify(report);
            });
          </script><script src="assets/js/theme.js" defer></script>`
        );
      const file = join(dir, 'fixture.html');
      writeFileSync(file, fixture);
      const dom = execFileSync(
        chrome,
        [
          '--headless',
          '--no-sandbox',
          '--disable-gpu',
          '--disable-background-networking',
          '--window-size=600,800',
          `--user-data-dir=${join(dir, 'profile')}`,
          '--virtual-time-budget=1000',
          '--dump-dom',
          pathToFileURL(file).href,
        ],
        { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }
      );
      const report = JSON.parse(
        dom.match(/<pre id="result">([^<]+)<\/pre>/)?.[1] || '{}'
      );
      expect(report).toEqual({
        fallbackNavigation: true,
        fallbackSearch: true,
        lightToggle: 'true',
        themeMenu: true,
        darkToggle: 'false',
        goldenPalette: 'dark,golden,true,false',
        drawerFocus: 'Close menu',
        oneDialog: true,
        inertBackground: true,
        recentPosts: true,
        returnedToMenu: true,
        loading: 'Searching…',
        error:
          'Instant search is unavailable. Press Enter to search the whole site.',
        match: '1 instant match shown',
        empty: 'No instant matches. Press Enter to search the whole site.',
        requests: 2,
        returnedToSearch: true,
        heroDialog: true,
        returnedToHero: true,
        scrolledIntoArticle: true,
        imageDialog: true,
        dimmedArticle: true,
        dimmedGutter: true,
        zoomOutStaysOpen: true,
        stationaryArticle: true,
        returnedToImage: true,
        spaceOpensOnKeyup: true,
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
  25000
);
