<?php
/**
 * Header: glass sticky bar, reading progress, search modal, mobile drawer.
 *
 * @package ComputerJy2
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo( 'charset' ); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="profile" href="https://gmpg.org/xfn/11">
    <script>
        /* Default follows the system; an explicit choice persists. Runs before paint.
           golden and blue are palettes on top of dark and light (theme.js PREFS). */
        (function () {
            var html = document.documentElement;
            var base = { dark: 'dark', light: 'light', golden: 'dark', blue: 'light' };
            var stored;
            try {
                stored = localStorage.getItem('computerjy_theme_pref');
            } catch (e) {}
            if (!base[stored]) {
                stored = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
            }
            html.setAttribute('data-theme', base[stored]);
            if (base[stored] !== stored) {
                html.setAttribute('data-palette', stored);
            }
        })();
    </script>
    <?php wp_head(); ?>
</head>

<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

<a class="skip-link" href="#primary-content"><?php esc_html_e( 'Skip to content', 'computerjy2' ); ?></a>

<?php if ( is_singular( 'post' ) ) : ?>
    <div class="reading-progress-track" aria-hidden="true"><div class="reading-progress-bar" id="readingProgressBar"></div></div>
<?php endif; ?>

<header class="site-header" id="masthead">
    <div class="container header-inner">
        <a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="site-brand" rel="home">
            <?php
            if ( has_custom_logo() ) {
                the_custom_logo();
            } else {
                printf(
                    '<img src="%1$s" alt="" width="26" height="26" aria-hidden="true">',
                    esc_url( get_template_directory_uri() . '/assets/images/logo-icon.svg' )
                );
            }
            ?>
            <span class="brand-word"><?php echo wp_kses_post( computerjy2_brand_mark() ); ?></span>
        </a>

        <nav class="site-nav" id="site-navigation" aria-label="<?php esc_attr_e( 'Primary', 'computerjy2' ); ?>" tabindex="-1">
            <?php
            if ( has_nav_menu( 'primary' ) ) {
                wp_nav_menu( array(
                    'theme_location' => 'primary',
                    'menu_class'     => 'nav-list',
                    'container'      => false,
                    'depth'          => 1,
                    'fallback_cb'    => false,
                ) );
            } else {
                ?>
                <ul class="nav-list">
                    <li><a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="active">home</a></li>
                    <li><a href="<?php echo esc_url( home_url( '/category/tech/' ) ); ?>">tech-tips</a></li>
                    <li><a href="<?php echo esc_url( home_url( '/category/entertainment/' ) ); ?>">entertainment</a></li>
                    <li><a href="<?php echo esc_url( home_url( '/contact-me/' ) ); ?>">contact</a></li>
                </ul>
                <?php
            }
            ?>
        </nav>

        <div class="header-actions">
            <a class="search-trigger-btn" href="<?php echo esc_url( add_query_arg( 's', '', home_url( '/' ) ) . '#site-search-form' ); ?>" aria-label="<?php esc_attr_e( 'Search', 'computerjy2' ); ?>">
                <svg class="search-trigger-icon" aria-hidden="true" viewBox="0 0 24 24" focusable="false"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>
                <span><?php esc_html_e( 'SEARCH', 'computerjy2' ); ?></span>
                <kbd class="search-kbd-shortcut" aria-hidden="true">&#8984;K</kbd>
            </a>
            <button class="theme-toggle-btn" type="button" popovertarget="cjy-theme-menu" aria-label="<?php esc_attr_e( 'Color theme', 'computerjy2' ); ?>" hidden>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                </svg>
            </button>
            <div class="theme-menu" id="cjy-theme-menu" popover role="group" aria-label="<?php esc_attr_e( 'Color theme', 'computerjy2' ); ?>">
                <?php
                $computerjy2_themes = array(
                    'dark'   => __( 'Dark', 'computerjy2' ),
                    'light'  => __( 'Light', 'computerjy2' ),
                    'golden' => __( 'Golden Hour', 'computerjy2' ),
                    'blue'   => __( 'Blue Hour', 'computerjy2' ),
                );
                foreach ( $computerjy2_themes as $computerjy2_pref => $computerjy2_label ) :
                    ?>
                    <button class="theme-swatch" type="button" data-pref="<?php echo esc_attr( $computerjy2_pref ); ?>" aria-pressed="false"><span class="swatch-dot" aria-hidden="true"></span><?php echo esc_html( $computerjy2_label ); ?></button>
                <?php endforeach; ?>
            </div>
            <button class="mobile-menu-btn" type="button" aria-label="<?php esc_attr_e( 'Open menu', 'computerjy2' ); ?>" aria-expanded="false" aria-controls="cjy-mobile-drawer">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <line x1="3" y1="18" x2="21" y2="18"></line>
                </svg>
            </button>
            <a class="mobile-nav-fallback" href="#site-navigation"><?php esc_html_e( 'Menu', 'computerjy2' ); ?></a>
        </div>
    </div>
</header>

<dialog class="mobile-drawer" id="cjy-mobile-drawer" aria-label="<?php esc_attr_e( 'Mobile menu', 'computerjy2' ); ?>">
    <div class="mobile-drawer-header">
        <span class="brand-word"><?php echo wp_kses_post( computerjy2_brand_mark() ); ?></span>
        <button class="search-close-btn" type="button" aria-label="<?php esc_attr_e( 'Close menu', 'computerjy2' ); ?>" autofocus>ESC</button>
    </div>
    <nav aria-label="<?php esc_attr_e( 'Mobile', 'computerjy2' ); ?>">
        <?php
        if ( has_nav_menu( 'primary' ) ) {
            wp_nav_menu( array( 'theme_location' => 'primary', 'menu_class' => 'mobile-nav-list', 'container' => false, 'depth' => 1, 'fallback_cb' => false ) );
        } else {
            ?>
            <ul class="mobile-nav-list">
                <li><a href="<?php echo esc_url( home_url( '/' ) ); ?>">/home</a></li>
                <li><a href="<?php echo esc_url( home_url( '/category/tech/' ) ); ?>">/tech-tips</a></li>
                <li><a href="<?php echo esc_url( home_url( '/category/entertainment/' ) ); ?>">/entertainment</a></li>
                <li><a href="<?php echo esc_url( home_url( '/contact-me/' ) ); ?>">/contact</a></li>
            </ul>
            <?php
        }
        ?>
    </nav>
</dialog>

<dialog class="search-modal-card" id="cjy-search-dialog" aria-label="<?php esc_attr_e( 'Search', 'computerjy2' ); ?>"
    data-index-url="<?php echo esc_url( home_url( '/search-index.json' ) ); ?>"
    data-loading="<?php esc_attr_e( 'Searching…', 'computerjy2' ); ?>"
    data-one="<?php esc_attr_e( '1 instant match shown', 'computerjy2' ); ?>"
    <?php /* translators: %s: number of instant search results shown. */ ?>
    data-many="<?php esc_attr_e( '%s instant matches shown', 'computerjy2' ); ?>"
    data-empty="<?php esc_attr_e( 'No instant matches. Press Enter to search the whole site.', 'computerjy2' ); ?>"
    data-error="<?php esc_attr_e( 'Instant search is unavailable. Press Enter to search the whole site.', 'computerjy2' ); ?>">
    <div class="search-modal-header">
        <form role="search" method="get" class="search-modal-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
            <label class="screen-reader-text" for="cjy-search"><?php esc_html_e( 'Search for:', 'computerjy2' ); ?></label>
            <input type="search" id="cjy-search" class="search-modal-input" name="s" value="<?php echo esc_attr( get_search_query() ); ?>" placeholder="<?php esc_attr_e( 'Type keywords and press Enter…', 'computerjy2' ); ?>" autocomplete="off" enterkeyhint="search" autofocus>
        </form>
        <button class="search-close-btn" type="button" aria-label="<?php esc_attr_e( 'Close search', 'computerjy2' ); ?>">ESC</button>
    </div>
    <p class="search-hint search-status" role="status"></p>
    <div class="search-results-list" hidden></div>
    <div class="search-results-list search-recent">
        <div class="search-hint"><?php esc_html_e( 'Recent posts', 'computerjy2' ); ?></div>
        <?php
        $cjy_recent = computerjy2_recent_posts( 4 );
        while ( $cjy_recent->have_posts() ) :
            $cjy_recent->the_post();
            ?>
            <a href="<?php the_permalink(); ?>" class="search-result-item">
                <div class="search-result-title"><?php the_title(); ?></div>
                <div class="search-result-snippet"><?php echo esc_html( get_the_date( 'd/m/Y' ) ); ?> &middot; <?php echo esc_html( computerjy2_reading_time() ); ?></div>
            </a>
            <?php
        endwhile;
        wp_reset_postdata();
        ?>
    </div>
</dialog>
