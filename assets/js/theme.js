/**
 * ComputerJy 2.0 - front-end behaviour.
 * No dependencies. Progressive: every feature no-ops if its markup is absent.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'computerjy_theme_pref';
  var doc = document.documentElement;

  /* ---- Theme menu (default follows system, choice persists) ----
     Each choice is a base data-theme plus an optional data-palette; the
     pre-paint script in header.php holds the same map. */
  var PREFS = { dark: 'dark', light: 'light', golden: 'dark', blue: 'light' };
  var themeToggle = document.querySelector('.theme-toggle-btn');
  var themeMenu = document.getElementById('cjy-theme-menu');
  if (themeToggle && themeMenu) {
    var chosenTheme;
    try {
      chosenTheme = localStorage.getItem(STORAGE_KEY);
    } catch (err) {}
    var swatches = themeMenu.querySelectorAll('.theme-swatch');

    function syncSwatches(pref) {
      for (var i = 0; i < swatches.length; i++) {
        swatches[i].setAttribute(
          'aria-pressed',
          String(swatches[i].getAttribute('data-pref') === pref)
        );
      }
    }

    function applyTheme(pref) {
      doc.setAttribute('data-theme', PREFS[pref]);
      if (PREFS[pref] === pref) doc.removeAttribute('data-palette');
      else doc.setAttribute('data-palette', pref);
      syncSwatches(pref);
    }

    function chooseTheme(pref) {
      chosenTheme = pref;
      applyTheme(pref);
      try {
        localStorage.setItem(STORAGE_KEY, pref);
      } catch (err) {}
    }

    // The pre-paint script in header.php already set the attributes.
    syncSwatches(doc.dataset.palette || doc.dataset.theme);
    themeToggle.hidden = false;
    if ('popover' in themeMenu) {
      themeMenu.addEventListener('click', function (e) {
        var swatch = e.target.closest('.theme-swatch');
        if (!swatch) return;
        chooseTheme(swatch.getAttribute('data-pref'));
        themeMenu.hidePopover();
      });
    } else {
      // No Popover API: the button flips between dark and light as before.
      themeToggle.removeAttribute('popovertarget');
      themeToggle.addEventListener('click', function () {
        chooseTheme(doc.dataset.theme === 'light' ? 'dark' : 'light');
      });
    }

    var colorScheme = window.matchMedia('(prefers-color-scheme: light)');
    colorScheme.addEventListener('change', function (e) {
      if (!PREFS.hasOwnProperty(chosenTheme)) {
        applyTheme(e.matches ? 'light' : 'dark');
      }
    });
  }

  /* ---- Reading progress ---- */
  var bar = document.getElementById('readingProgressBar');
  if (bar) {
    var article = document.querySelector('.single-main') || document.body;
    var tick = function () {
      var rect = article.getBoundingClientRect();
      var total = rect.height - window.innerHeight;
      var done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      bar.style.width = (done * 100).toFixed(2) + '%';
    };
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();
  }

  /* ---- Search modal and mobile drawer ---- */
  var search = document.querySelector('.search-modal-card');
  var searchTrigger = document.querySelector('.search-trigger-btn');
  var drawer = document.querySelector('.mobile-drawer');
  var menuBtn = document.querySelector('.mobile-menu-btn');
  var supportsDialog =
    typeof HTMLDialogElement !== 'undefined' &&
    typeof HTMLDialogElement.prototype.showModal === 'function';

  if (supportsDialog && search && searchTrigger && drawer && menuBtn) {
    var searchInput = search.querySelector('.search-modal-input');
    var searchStatus = search.querySelector('.search-status');
    var recent = search.querySelector('.search-recent');
    var results = search.querySelector('.search-results-list');
    var indexRequest;
    var searchVersion = 0;

    function clearResults(hasQuery) {
      recent.hidden = hasQuery;
      results.hidden = true;
      results.replaceChildren();
    }

    function renderResults(index, query) {
      var hits = index.filter(function (post) {
        return (post.title + ' ' + post.excerpt + ' ' + post.category)
          .toLowerCase()
          .includes(query);
      });

      hits.slice(0, 12).forEach(function (post) {
        var link = document.createElement('a');
        var url = new URL(
          post.url || 'posts/' + encodeURIComponent(post.slug),
          searchInput.form.action
        );
        if (url.protocol !== 'https:' && url.protocol !== 'http:') return;

        link.className = 'search-result-item';
        link.href = url.href;

        var title = document.createElement('div');
        title.className = 'search-result-title';
        title.textContent = post.title;

        var snippet = document.createElement('div');
        snippet.className = 'search-result-snippet';
        snippet.textContent = post.date + ' · ' + post.category;

        link.append(title, snippet);
        results.append(link);
      });

      var count = results.childElementCount;
      results.hidden = !count;
      searchStatus.textContent = count
        ? (count === 1 ? search.dataset.one : search.dataset.many).replace(
            '%s',
            count
          )
        : search.dataset.empty;
    }

    async function updateResults() {
      var version = ++searchVersion;
      var query = searchInput.value.trim().toLowerCase();
      clearResults(Boolean(query));
      searchStatus.textContent = query ? search.dataset.loading : '';
      if (!query) return;

      if (!indexRequest) {
        indexRequest = searchIndex().catch(function (err) {
          indexRequest = null;
          throw err;
        });
      }

      try {
        var index = await indexRequest;
        if (version === searchVersion && search.open)
          renderResults(index, query);
      } catch (err) {
        if (version === searchVersion && search.open) {
          clearResults(true);
          searchStatus.textContent = search.dataset.error;
        }
      }
    }

    function bindDismiss(dialog) {
      dialog
        .querySelector('.search-close-btn')
        .addEventListener('click', function () {
          dialog.close();
        });
      dialog.addEventListener('click', function (e) {
        if (e.target !== dialog) return;
        var rect = dialog.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          dialog.close();
      });
    }

    function openSearch() {
      var active = document.querySelector('dialog[open]');
      if (active && active !== drawer) return false;
      if (drawer.open) drawer.close();
      search.showModal();
      updateResults();
      return true;
    }

    bindDismiss(search);
    bindDismiss(drawer);
    searchInput.addEventListener('input', updateResults);
    searchTrigger.setAttribute('aria-haspopup', 'dialog');
    searchTrigger.setAttribute('aria-controls', search.id);
    searchTrigger.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      searchTrigger.focus({ preventScroll: true });
      if (openSearch()) e.preventDefault();
    });
    menuBtn.addEventListener('click', function () {
      if (document.querySelector('dialog[open]')) return;
      menuBtn.focus({ preventScroll: true });
      drawer.showModal();
      menuBtn.setAttribute('aria-expanded', 'true');
    });
    drawer.addEventListener('close', function () {
      menuBtn.setAttribute('aria-expanded', String(drawer.open));
    });
    window
      .matchMedia('(max-width: 720px)')
      .addEventListener('change', function (e) {
        if (!e.matches && drawer.open) drawer.close();
      });
    document.addEventListener('keydown', function (e) {
      if (
        e.defaultPrevented ||
        !(e.metaKey || e.ctrlKey) ||
        e.altKey ||
        e.shiftKey ||
        e.key.toLowerCase() !== 'k'
      )
        return;
      if (search.open || openSearch()) e.preventDefault();
    });
    doc.setAttribute('data-site-dialogs', '');
  }

  /* ---- Copy link ---- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy-link]');
    if (!btn) return;
    e.preventDefault();
    var url = btn.getAttribute('data-copy-link') || window.location.href;
    var done = function () {
      btn.classList.add('is-copied');
      setTimeout(function () {
        btn.classList.remove('is-copied');
      }, 1600);
    };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        done();
      } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  /* ---- Back to top ---- */
  var top = document.querySelector('.back-to-top');
  if (top) {
    window.addEventListener(
      'scroll',
      function () {
        top.classList.toggle('is-visible', window.scrollY > 600);
      },
      { passive: true }
    );
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0 });
    });
  }

  /* ---- Image lightbox: click an article image to zoom and pan ----
     Unlinked content images and the single-post hero. Opens over the
     article column so the sidebar and
     sponsor slots stay in view; the FULL button (or F) fills the screen.
     Zoom: + / − / FIT buttons and keys, mouse wheel or trackpad pinch,
     touch pinch, double-click or double-tap. Pan: drag, scrollbars.
     Esc and the native <dialog> handle close and focus. */
  var ZOOMABLE = '.entry-content img:not(a img):not(.emoji)';
  var box, stage, pic, cap, want;
  var zoom = 1;
  var fitW = 0;
  var fitH = 0;
  var pts = {};
  var pinch = 0;
  var drag = null;
  var lastTap = 0;

  var heroImage = document.querySelector('.single-hero img.hero-img');
  var heroTrigger = document.querySelector('.hero-viewer-trigger');
  if (supportsDialog && heroImage && heroTrigger) {
    heroTrigger.hidden = false;
    heroTrigger.addEventListener('click', function () {
      heroTrigger.focus({ preventScroll: true });
      openBox(heroImage);
    });
    heroImage.addEventListener('click', function () {
      heroTrigger.click();
    });
  }

  if (supportsDialog)
    document.querySelectorAll(ZOOMABLE).forEach(function (img) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute(
        'aria-label',
        (img.alt ? img.alt + ' — ' : '') + 'enlarge image'
      );
    });

  /* The largest srcset candidate, so zooming in stays sharp. */
  function fullSrc(img) {
    var best = img.currentSrc || img.src;
    var bestW = 0;
    (img.getAttribute('srcset') || '').split(',').forEach(function (c) {
      var p = c.trim().split(/\s+/);
      var w = parseInt(p[1], 10);
      if (w > bestW) {
        bestW = w;
        best = p[0];
      }
    });
    return best;
  }

  /* z is relative to the fitted size; (px, py) is the stage point that
     stays put, the stage centre by default. */
  function setZoom(z, px, py) {
    z = Math.min(8, Math.max(1, z));
    if (zoom === 1) {
      fitW = pic.getBoundingClientRect().width;
      fitH = stage.clientHeight;
    }
    if (px == null) {
      px = stage.clientWidth / 2;
      py = stage.clientHeight / 2;
    }
    var r = z / zoom;
    var x = (stage.scrollLeft + px) * r - px;
    var y = (stage.scrollTop + py) * r - py;
    zoom = z;
    box.classList.toggle('is-zoomed', z > 1);
    pic.style.width = z > 1 ? fitW * z + 'px' : '';
    // Keep the frame the fitted size, so zooming happens inside it.
    stage.style.height = z > 1 ? fitH + 'px' : '';
    stage.scrollLeft = x;
    stage.scrollTop = y;
  }

  function stagePoint(x, y) {
    var rect = stage.getBoundingClientRect();
    return [x - rect.left, y - rect.top];
  }

  function toggleZoom(x, y) {
    var p = stagePoint(x, y);
    setZoom(zoom > 1 ? 1 : 2.5, p[0], p[1]);
  }

  function buildBox() {
    box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', 'Image viewer');
    box.innerHTML =
      '<div class="lightbox-bar">' +
      '<button type="button" data-zoom="full" aria-label="Full screen" aria-pressed="false">FULL</button>' +
      '<button type="button" data-zoom="out" aria-label="Zoom out">&minus;</button>' +
      '<button type="button" data-zoom="fit" aria-label="Fit to screen">FIT</button>' +
      '<button type="button" data-zoom="in" aria-label="Zoom in">+</button>' +
      '<button type="button" data-zoom="close" aria-label="Close">&times;</button>' +
      '</div>' +
      '<div class="lightbox-stage"><img alt="" draggable="false"></div>' +
      '<p class="lightbox-cap"></p>';
    document.body.appendChild(box);
    stage = box.querySelector('.lightbox-stage');
    pic = stage.querySelector('img');
    cap = box.querySelector('.lightbox-cap');

    function zoomBy(action) {
      if (action === 'in') setZoom(zoom * 1.5);
      else if (action === 'out') setZoom(zoom / 1.5);
      else if (action === 'fit') setZoom(1);
      else if (action === 'full') setFull(!box.classList.contains('is-full'));
      else if (action === 'close') box.close();
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-zoom]');
      if (b) {
        zoomBy(b.getAttribute('data-zoom'));
      } else if (e.target === box || (e.target === stage && zoom === 1)) {
        // e.target === box is the backdrop: the page around the viewer
        box.close();
      }
    });
    box.addEventListener('keydown', function (e) {
      var map = { '+': 'in', '=': 'in', '-': 'out', 0: 'fit', f: 'full' };
      if (map[e.key]) {
        e.preventDefault();
        zoomBy(map[e.key]);
      }
    });
    stage.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        // Pinch arrives as ctrl+wheel in small steps; a mouse notch is
        // ~100px (3 lines in Firefox) and zooms ~1.2x.
        var dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
        dy = Math.max(-100, Math.min(100, dy));
        var p = stagePoint(e.clientX, e.clientY);
        setZoom(zoom * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.002)), p[0], p[1]);
      },
      { passive: false }
    );
    stage.addEventListener('dblclick', function (e) {
      if (e.timeStamp - lastTap < 500) return; // a double-tap, handled below
      toggleZoom(e.clientX, e.clientY);
    });

    /* touch-action: none on the stage, so pan and pinch are ours. */
    stage.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = e;
      // Only while zoomed: capture retargets the click, and at fit a click
      // on the stage closes the viewer.
      if (zoom > 1) stage.setPointerCapture(e.pointerId);
      drag = {
        x: e.clientX,
        y: e.clientY,
        l: stage.scrollLeft,
        t: stage.scrollTop,
      };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = e;
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]];
        var b = pts[ids[1]];
        var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (pinch) {
          var p = stagePoint(
            (a.clientX + b.clientX) / 2,
            (a.clientY + b.clientY) / 2
          );
          setZoom((zoom * d) / pinch, p[0], p[1]);
        }
        pinch = d;
        drag = null;
      } else if (drag && zoom > 1) {
        stage.scrollLeft = drag.l - (e.clientX - drag.x);
        stage.scrollTop = drag.t - (e.clientY - drag.y);
      }
    });
    function lift(e) {
      delete pts[e.pointerId];
      pinch = 0;
      drag = null;
    }
    stage.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch' && !pinch) {
        if (e.timeStamp - lastTap < 300) {
          toggleZoom(e.clientX, e.clientY);
        }
        lastTap = e.timeStamp;
      }
      lift(e);
    });
    stage.addEventListener('pointercancel', lift);
    window.addEventListener('resize', function () {
      if (box.open) refit();
    });
  }

  /* Pin the viewer to the article column (the whole viewport where there
     is none, or when .is-full), then refit the image to the new size. */
  function refit() {
    var col = document.querySelector('.single-main, .entry-content');
    var r = col && col.getBoundingClientRect();
    box.style.setProperty('--lb-left', r ? r.left + 'px' : '0px');
    box.style.setProperty('--lb-width', r ? r.width + 'px' : '100%');
    zoom = 1;
    box.classList.remove('is-zoomed');
    pic.style.width = '';
    stage.style.height = '';
  }

  function setFull(on) {
    var b = box.querySelector('[data-zoom="full"]');
    box.classList.toggle('is-full', on);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'EXIT' : 'FULL';
    refit();
  }

  function openBox(img) {
    if (!box) buildBox();
    pic.src = img.currentSrc || img.src; // already loaded: shows at once
    pic.alt = img.alt;
    want = fullSrc(img);
    if (want !== pic.src) {
      var hi = new Image();
      var url = want;
      hi.onload = function () {
        if (want === url) pic.src = url;
      };
      hi.src = url;
    }
    var fig = img.closest('figure');
    var fc = fig && fig.querySelector('figcaption');
    cap.textContent = fc ? fc.textContent.trim() : '';
    cap.hidden = !cap.textContent;
    box.showModal();
    // Each open starts at column width. Measured after showModal: the scroll
    // lock drops the scrollbar and re-centres the page.
    setFull(false);
  }

  document.addEventListener('click', function (e) {
    var img = e.target.closest(ZOOMABLE);
    if (supportsDialog && img) openBox(img);
  });
  document.addEventListener('keydown', function (e) {
    if (
      supportsDialog &&
      (e.key === 'Enter' || e.key === ' ') &&
      e.target.matches(ZOOMABLE)
    ) {
      e.preventDefault();
      openBox(e.target);
    }
  });

  /* ---- Mark reserved slots that a plugin actually filled ---- */
  document.querySelectorAll('.reserved-unit').forEach(function (slot) {
    if (slot.children.length || (slot.textContent || '').trim().length > 40) {
      slot.classList.add('is-filled');
    }
  });

  /* ---- WebMCP: expose browser tools to AI agents (idle-loaded) ----
     Tool names and schemas match /.well-known/mcp/server-card.json and the
     search-articles agent skill; both read /search-index.json. */
  function searchIndex() {
    var url = (search && search.dataset.indexUrl) || '/search-index.json';
    return fetch(url, { credentials: 'omit' })
      .then(function (response) {
        if (!response.ok)
          throw new Error('search-index.json ' + response.status);
        return response.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error('Invalid search index');
        return data;
      });
  }
  function registerWebMcp() {
    var tools = [
      {
        name: 'search_articles',
        description:
          'Search across 413+ historical tech tutorials, guides, and humor articles on ComputerJy World',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search term or keywords' },
          },
          required: ['query'],
        },
        execute: function (params) {
          var q = String((params && params.query) || '').toLowerCase();
          return searchIndex()
            .then(function (data) {
              var results = data
                .filter(function (p) {
                  return (
                    (p.title && p.title.toLowerCase().indexOf(q) !== -1) ||
                    (p.excerpt && p.excerpt.toLowerCase().indexOf(q) !== -1)
                  );
                })
                .slice(0, 5);
              return { success: true, results: results };
            })
            .catch(function (e) {
              return { success: false, error: e.message };
            });
        },
      },
      {
        name: 'get_latest_articles',
        description:
          'Fetch the most recent tech and entertainment articles from ComputerJy World',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Number of articles to fetch (max 10)',
            },
          },
        },
        execute: function (params) {
          var limit = Math.min((params && params.limit) || 5, 10);
          return searchIndex()
            .then(function (data) {
              return { success: true, articles: data.slice(0, limit) };
            })
            .catch(function (e) {
              return { success: false, error: e.message };
            });
        },
      },
    ];
    [navigator.modelContext, window.modelContext].forEach(function (ctx) {
      if (!ctx) {
        return;
      }
      if (typeof ctx.registerTool === 'function') {
        tools.forEach(function (tool) {
          try {
            ctx.registerTool(tool);
          } catch (e) {}
        });
      } else if (typeof ctx.provideContext === 'function') {
        try {
          ctx.provideContext({ tools: tools });
        } catch (e) {}
      }
    });
  }
  /* ---- Privacy and cookie settings (Google's CMP via the AdSense tag) ---- */
  var prefs = document.querySelector('.credit-prefs');
  if (prefs) {
    window.googlefc = window.googlefc || {};
    window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
    window.googlefc.callbackQueue.push({
      CONSENT_API_READY: function () {
        window.__tcfapi('addEventListener', 2, function (data, ok) {
          if (ok && data.gdprApplies) {
            prefs.hidden = false;
          }
        });
      },
    });
    prefs.addEventListener('click', function () {
      window.googlefc.showRevocationMessage();
    });
  }

  if ('requestIdleCallback' in window) {
    requestIdleCallback(registerWebMcp, { timeout: 2500 });
  } else {
    window.addEventListener('load', function () {
      setTimeout(registerWebMcp, 1000);
    });
  }
})();
