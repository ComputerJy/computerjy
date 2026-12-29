import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';

const hasPhp = spawnSync('php', ['-v']).status === 0;

// Stubs: one published post, "1goal", at /2010/07/1goal/.
const stubs = `
define("ABSPATH", "/"); define("OBJECT", "OBJECT");
function add_action() {} function add_filter() {}
function home_url($p) { return "https://x.test" . $p; }
function get_page_by_path($slug) {
  return "1goal" === $slug ? (object) ["post_status" => "publish"] : null;
}
function get_permalink() { return "https://x.test/2010/07/1goal/"; }
require "inc/seo.php";
echo computerjy2_legacy_target($argv[1]);
`;
const target = (request: string) =>
  execFileSync('php', ['-r', stubs, request], { encoding: 'utf8' });

describe.skipIf(!hasPhp)('computerjy2_legacy_target', () => {
  it.each(['posts/1goal', '2008/01/1goal', '2008/01/15/1goal'])(
    '%s → the post',
    (req) => {
      expect(target(req)).toBe('https://x.test/2010/07/1goal/');
    }
  );

  it('strips the old /posts front from archive URLs', () => {
    expect(target('posts/author/computerjy')).toBe(
      'https://x.test/author/computerjy/'
    );
  });

  it.each(['posts/1go', 'posts/nope', '2008/01/15', 'category/linux'])(
    'leaves %s a 404 (exact slugs only)',
    (req) => {
      expect(target(req)).toBe('');
    }
  );
});

describe.skipIf(!hasPhp)('computerjy2_thumbnail_alt', () => {
  const thumb = (html: string) =>
    execFileSync(
      'php',
      [
        '-r',
        `define("ABSPATH", "/");
        function add_action() {} function add_filter() {}
        function get_the_title($id) { return 7 === $id ? "Rust &#038; <em>apps</em>" : "wrong post"; }
        function wp_strip_all_tags($s) { return strip_tags($s); }
        function esc_attr($s) { return htmlspecialchars($s, ENT_QUOTES); }
        require "inc/seo.php";
        echo computerjy2_thumbnail_alt($argv[1], 7);`,
        html,
      ],
      { encoding: 'utf8' }
    );

  it('falls back to the post title when the library alt is empty', () => {
    expect(thumb('<img src="a.webp" alt="" />')).toBe(
      '<img src="a.webp" alt="Rust &amp; apps" />'
    );
  });

  it('keeps a media-library alt', () => {
    const img = '<img src="a.webp" alt="Two phones" />';
    expect(thumb(img)).toBe(img);
  });
});

// Stubs for one article; $argv[1] is the case as JSON.
const articleStubs = `
define("ABSPATH", "/");
$c = json_decode($argv[1], true);
function c($k) { global $c; return $c[$k] ?? null; }
function add_action() {} function add_filter() {}
function doing_action() { return (bool) c("head"); }
function is_singular() { return !c("archive") && !c("view"); }
function get_post() { return (object) ["ID" => 7]; }
function is_front_page() { return "front" === c("view"); }
function is_page() { return "page" === c("view"); }
function is_category() { return "category" === c("view"); }
function is_tag() { return "tag" === c("view"); }
function is_author() { return "author" === c("view"); }
function get_queried_object() {
  return (object) ["ID" => 7, "name" => "Tips &amp; tricks", "display_name" => "Author"];
}
function get_term_link() { return "https://x.test/term/"; }
function get_author_posts_url($id) { return "https://x.test/author/$id/"; }
function get_post_time() { return c("published"); }
function get_permalink() { return "https://x.test/p/"; }
function get_the_title() { return "Ohio &#038; co"; }
function get_bloginfo() { return "Site"; }
function home_url($p) { return "https://x.test" . $p; }
function get_category_link($id) { return "https://x.test/category/$id/"; }
function computerjy2_primary_category() {
  return c("category") ? (object) ["term_id" => 3, "name" => c("category")] : null;
}
function wp_strip_all_tags($s) { return strip_tags($s); }
function __($s) { return $s; }
require "inc/seo.php";
`;
const runArticle = (tail: string, input: object = {}) =>
  JSON.parse(
    execFileSync('php', ['-r', articleStubs + tail, JSON.stringify(input)], {
      encoding: 'utf8',
    })
  );
describe.skipIf(!hasPhp)('computerjy2_breadcrumb_schema', () => {
  const crumbs = (input: object = {}) =>
    runArticle('echo json_encode(computerjy2_breadcrumb_schema());', input);

  it('puts the category between the site and the post', () => {
    const items = crumbs({ category: 'Linux' }).itemListElement;
    expect(
      items.map((i: { name: string; item: string }) => [i.name, i.item])
    ).toEqual([
      ['Site', 'https://x.test/'],
      ['Linux', 'https://x.test/category/3/'],
      ['Ohio & co', 'https://x.test/p/'],
    ]);
  });

  it('skips the category when there is none', () => {
    expect(crumbs().itemListElement).toHaveLength(2);
  });

  it.each([
    ['page', 'Ohio & co', 'https://x.test/p/'],
    ['category', 'Tips & tricks', 'https://x.test/term/'],
    ['tag', 'Tips & tricks', 'https://x.test/term/'],
    ['author', 'Author', 'https://x.test/author/7/'],
  ])('puts the site before a %s', (view, name, item) => {
    // A category is set to show that only posts use it.
    const items = crumbs({ view, category: 'Linux' }).itemListElement;
    expect(items).toHaveLength(2);
    expect(items[1]).toMatchObject({ position: 2, name, item });
  });

  it('prints nothing on the front page or other archives', () => {
    expect(crumbs({ view: 'front' })).toEqual([]);
    expect(crumbs({ archive: true })).toEqual([]);
  });
});

describe.skipIf(!hasPhp)('computerjy2_schema_modified_time', () => {
  const published = '2026-11-02T11:27:00+00:00';
  const early = '2026-11-01T23:34:46+00:00';
  const modified = (time: string, input: object = {}, args = '"c", true') =>
    runArticle(
      `echo json_encode(computerjy2_schema_modified_time("${time}", ${args}));`,
      { head: true, published, ...input }
    );

  it('never puts dateModified before datePublished', () => {
    expect(modified(early)).toBe(published);
  });

  it('keeps a later modified time', () => {
    const later = '2026-11-03T08:00:00+00:00';
    expect(modified(later)).toBe(later);
  });

  it.each([
    ['outside wp_head', { head: false }, '"c", true'],
    ['off a post', { archive: true }, '"c", true'],
    ['in local time', {}, '"c", false'],
    ['in other formats', {}, '"Y-m-d", true'],
  ])('leaves the time alone %s', (_, input, args) => {
    expect(modified(early, input, args)).toBe(early);
  });
});

describe.skipIf(!hasPhp)('descriptions for posts with no text', () => {
  const fallback = 'Ohio & co: a post from Site';

  it("replaces Jetpack's default og:description on a post", () => {
    const tail =
      'echo json_encode(computerjy2_og_fallback_description("Visit the post for more."));';
    expect(runArticle(tail)).toBe(fallback);
  });

  it("leaves Jetpack's default alone off a post", () => {
    const tail =
      'echo json_encode(computerjy2_og_fallback_description("Visit the post for more."));';
    expect(runArticle(tail, { archive: true })).toBe(
      'Visit the post for more.'
    );
  });

  it('fills an empty meta description on a post', () => {
    const tail = 'echo json_encode(computerjy2_seo_meta_tags([]));';
    expect(runArticle(tail).description).toBe(fallback);
  });

  it('keeps an existing meta description', () => {
    const tail =
      'echo json_encode(computerjy2_seo_meta_tags(["description" => "Mine"]));';
    expect(runArticle(tail).description).toBe('Mine');
  });

  it('adds no meta description off a post', () => {
    const tail = 'echo json_encode(computerjy2_seo_meta_tags([]));';
    expect(runArticle(tail, { archive: true })).toEqual([]);
  });
});

describe.skipIf(!hasPhp)('computerjy2_og_modified_time', () => {
  const tags = (modified: string) =>
    runArticle(
      `echo json_encode(computerjy2_og_modified_time([
        "article:published_time" => "2026-11-02T11:27:00+00:00",
        "article:modified_time" => "${modified}",
      ]));`
    )['article:modified_time'];

  it('lifts a modified time that precedes publication', () => {
    expect(tags('2026-11-01T23:34:46+00:00')).toBe('2026-11-02T11:27:00+00:00');
  });

  it('keeps a modified time after publication', () => {
    expect(tags('2026-11-03T08:00:00+00:00')).toBe('2026-11-03T08:00:00+00:00');
  });
});
