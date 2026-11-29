<?php
/**
 * Single post: full-bleed tinted header, reading column, sticky sidebar.
 *
 * @package ComputerJy2
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

get_header();

while ( have_posts() ) :
    the_post();
    $cjy_hero = get_theme_mod( 'computerjy2_single_hero', true ) && has_post_thumbnail();
    ?>

    <main id="primary-content" role="main">

        <?php if ( $cjy_hero ) : ?>
            <div class="single-hero">
                <?php the_post_thumbnail( 'computerjy2-hero', array( 'class' => 'hero-img', 'fetchpriority' => 'high' ) ); ?>
                <div class="hero-scrim" aria-hidden="true"></div>
                <div class="hero-copy">
                    <div class="container">
                        <?php computerjy2_breadcrumbs(); ?>
                        <?php echo wp_kses_post( computerjy2_category_chip() ); ?>
                        <h1 class="entry-title"><?php the_title(); ?></h1>
                    </div>
                </div>
                <button class="hero-viewer-trigger" type="button" aria-label="<?php esc_attr_e( 'Enlarge featured image', 'computerjy2' ); ?>" aria-haspopup="dialog" hidden>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" focusable="false"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/></svg>
                </button>
            </div>
        <?php else : ?>
            <div class="container single-no-hero">
                <?php computerjy2_breadcrumbs(); ?>
                <?php echo wp_kses_post( computerjy2_category_chip() ); ?>
                <h1 class="entry-title"><?php the_title(); ?></h1>
            </div>
        <?php endif; ?>

        <div class="single-shell">
            <div class="single-main">
                <?php get_template_part( 'template-parts/content', 'single' ); ?>
            </div>

            <aside class="single-aside" role="complementary">
                <?php get_sidebar(); ?>
            </aside>
        </div>

    </main>

    <?php
endwhile;

get_footer();
