<?php
/**
 * Search results.
 *
 * @package ComputerJy2
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

get_header();
global $wp_query;
?>

<main id="primary-content" class="container" role="main">

    <?php computerjy2_breadcrumbs(); ?>

    <header class="archive-header">
        <span class="archive-kicker"><?php esc_html_e( 'Search', 'computerjy2' ); ?></span>
        <h1 class="archive-title">
            <?php if ( '' !== get_search_query( false ) ) : ?>
                &ldquo;<?php echo esc_html( get_search_query( false ) ); ?>&rdquo;
            <?php else : ?>
                <?php esc_html_e( 'Search the site', 'computerjy2' ); ?>
            <?php endif; ?>
        </h1>
        <p class="entry-meta-mono">
            <?php
            /* translators: %d: result count */
            printf( esc_html( _n( '%d RESULT', '%d RESULTS', (int) $wp_query->found_posts, 'computerjy2' ) ), (int) $wp_query->found_posts );
            ?>
        </p>
        <div class="archive-search" id="site-search-form" tabindex="-1"><?php get_search_form(); ?></div>
    </header>

    <?php if ( have_posts() ) : ?>
        <div class="tile-grid grid-3 feed-spaced" id="primary-feed">
            <?php
            while ( have_posts() ) :
                the_post();
                get_template_part( 'template-parts/content', 'card' );
            endwhile;
            ?>
        </div>
        <?php computerjy2_pagination(); ?>
    <?php else : ?>
        <?php get_template_part( 'template-parts/content', 'none' ); ?>
    <?php endif; ?>

</main>

<?php
get_footer();
