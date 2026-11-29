<?php
/**
 * Lead card: the only card in the feed that carries an excerpt.
 *
 * @package ComputerJy2
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }
?>
<article id="post-<?php the_ID(); ?>" <?php post_class( 'lead-card' ); ?>>
    <a href="<?php the_permalink(); ?>" tabindex="-1" aria-hidden="true">
        <?php computerjy2_thumb( 'computerjy2-lead', array(
            'fetchpriority' => 'high',
            'loading'       => 'eager',
            'sizes'         => '(max-width: 720px) calc(100vw - 48px), (max-width: 1010px) calc(50vw - 36px), 469px',
        ) ); ?>
    </a>
    <div class="card-body">
        <?php computerjy2_card_tags(); ?>
        <h2 class="entry-title"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
        <p class="entry-excerpt"><?php echo esc_html( wp_trim_words( get_the_excerpt(), 28, '…' ) ); ?></p>
        <?php computerjy2_card_date(); ?>
    </div>
</article>
