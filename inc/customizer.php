<?php
/**
 * Customizer: brand, social, reserved slots, layout options.
 *
 * @package ComputerJy2
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * A GA4 measurement ID is G- plus 4-20 alphanumerics; anything else is dropped.
 *
 * @param string $value Raw input.
 * @return string
 */
function computerjy2_sanitize_ga4_id( $value ) {
    $value = strtoupper( trim( (string) $value ) );
    return preg_match( '/^G-[A-Z0-9]{4,20}$/', $value ) ? $value : '';
}

/**
 * An AdSense publisher ID is pub- plus 16 digits; the ca- client prefix is
 * accepted and stripped. Anything else is dropped.
 *
 * @param string $value Raw input.
 * @return string
 */
function computerjy2_sanitize_adsense_id( $value ) {
    $value = preg_replace( '/^ca-/', '', strtolower( trim( (string) $value ) ) );
    return preg_match( '/^pub-[0-9]{16}$/', $value ) ? $value : '';
}

function computerjy2_customize_register( $wp_customize ) {

    /* ---- Brand & social ---- */
    $wp_customize->add_section( 'computerjy2_brand', array(
        'title'    => __( 'ComputerJy: Brand & Social', 'computerjy2' ),
        'priority' => 30,
    ) );

    $wp_customize->add_setting( 'computerjy2_tagline', array(
        'default'           => 'entertainment, tech tips & occasional software reviews',
        'sanitize_callback' => 'sanitize_text_field',
        'transport'         => 'refresh',
    ) );
    $wp_customize->add_control( 'computerjy2_tagline', array(
        'label'       => __( 'Eyebrow tagline', 'computerjy2' ),
        'description' => __( 'Shown in the slim strip above the feed.', 'computerjy2' ),
        'section'     => 'computerjy2_brand',
        'type'        => 'text',
    ) );

    $socials = array(
        'twitter'   => __( 'X / Twitter URL', 'computerjy2' ),
        'facebook'  => __( 'Facebook URL', 'computerjy2' ),
        'instagram' => __( 'Instagram URL', 'computerjy2' ),
        'linkedin'  => __( 'LinkedIn URL', 'computerjy2' ),
        'youtube'   => __( 'YouTube URL', 'computerjy2' ),
        'github'    => __( 'GitHub URL', 'computerjy2' ),
        'rss'       => __( 'RSS URL', 'computerjy2' ),
    );
    foreach ( $socials as $key => $label ) {
        $wp_customize->add_setting( 'computerjy2_social_' . $key, array( 'default' => '', 'sanitize_callback' => 'esc_url_raw' ) );
        $wp_customize->add_control( 'computerjy2_social_' . $key, array( 'label' => $label, 'section' => 'computerjy2_brand', 'type' => 'url' ) );
    }

    $wp_customize->add_setting( 'computerjy2_ga4_id', array(
        'default'           => '',
        'sanitize_callback' => 'computerjy2_sanitize_ga4_id',
    ) );
    $wp_customize->add_control( 'computerjy2_ga4_id', array(
        'label'       => __( 'Google Analytics 4 measurement ID', 'computerjy2' ),
        'description' => __( 'e.g. G-XXXXXXXXXX. Leave blank to load no analytics.', 'computerjy2' ),
        'section'     => 'computerjy2_brand',
        'type'        => 'text',
    ) );

    $wp_customize->add_setting( 'computerjy2_adsense_id', array(
        'default'           => '',
        'sanitize_callback' => 'computerjy2_sanitize_adsense_id',
    ) );
    $wp_customize->add_control( 'computerjy2_adsense_id', array(
        'label'       => __( 'AdSense publisher ID', 'computerjy2' ),
        'description' => __( 'Your publisher ID: pub- followed by 16 digits. Loads the AdSense tag, which shows Google\'s consent message in the EEA, UK and Switzerland. Leave blank to load nothing.', 'computerjy2' ),
        'section'     => 'computerjy2_brand',
        'type'        => 'text',
    ) );

    /* ---- Layout ---- */
    $wp_customize->add_section( 'computerjy2_layout', array(
        'title'    => __( 'ComputerJy: Layout', 'computerjy2' ),
        'priority' => 31,
    ) );

    $wp_customize->add_setting( 'computerjy2_single_hero', array( 'default' => true, 'sanitize_callback' => 'wp_validate_boolean' ) );
    $wp_customize->add_control( 'computerjy2_single_hero', array(
        'label'   => __( 'Full-bleed header image on posts', 'computerjy2' ),
        'section' => 'computerjy2_layout',
        'type'    => 'checkbox',
    ) );

    $wp_customize->add_setting( 'computerjy2_use_theme_related', array( 'default' => true, 'sanitize_callback' => 'wp_validate_boolean' ) );
    $wp_customize->add_control( 'computerjy2_use_theme_related', array(
        'label'       => __( 'Use theme related posts', 'computerjy2' ),
        'description' => __( 'Uncheck to let Jetpack render related posts instead.', 'computerjy2' ),
        'section'     => 'computerjy2_layout',
        'type'        => 'checkbox',
    ) );

    $wp_customize->add_setting( 'computerjy2_fallback_image', array( 'default' => 0, 'sanitize_callback' => 'absint' ) );
    $wp_customize->add_control( new WP_Customize_Media_Control( $wp_customize, 'computerjy2_fallback_image', array(
        'label'       => __( 'Default post image', 'computerjy2' ),
        'description' => __( 'Shown on listings for posts without a featured image. Leave empty for the built-in placeholder.', 'computerjy2' ),
        'section'     => 'computerjy2_layout',
        'mime_type'   => 'image',
    ) ) );

    /* ---- Reserved slots ---- */
    $wp_customize->add_section( 'computerjy2_slots', array(
        'title'       => __( 'ComputerJy: Sponsor Slots', 'computerjy2' ),
        'description' => __( 'Paste AdSense or sponsor markup. Each slot reserves its height in CSS so filling it never shifts the layout.', 'computerjy2' ),
        'priority'    => 32,
    ) );

    $slots = array(
        'leaderboard' => __( 'Header leaderboard (below nav)', 'computerjy2' ),
        'infeed'      => __( 'In-feed unit', 'computerjy2' ),
        'inarticle'   => __( 'In-article unit', 'computerjy2' ),
        'sidebar'     => __( 'Sidebar sticky unit', 'computerjy2' ),
    );

    foreach ( $slots as $id => $label ) {
        $wp_customize->add_setting( 'computerjy2_slot_' . $id . '_enabled', array( 'default' => true, 'sanitize_callback' => 'wp_validate_boolean' ) );
        $wp_customize->add_control( 'computerjy2_slot_' . $id . '_enabled', array(
            'label' => $label, 'section' => 'computerjy2_slots', 'type' => 'checkbox',
        ) );

        $wp_customize->add_setting( 'computerjy2_slot_' . $id . '_code', array(
            'default'           => '',
            'sanitize_callback' => 'computerjy2_sanitize_slot_code',
            'validate_callback' => 'computerjy2_validate_slot_code',
        ) );
        $wp_customize->add_control( 'computerjy2_slot_' . $id . '_code', array(
            /* translators: %s: slot label */
            'label'   => sprintf( __( '%s code', 'computerjy2' ), $label ),
            'section' => 'computerjy2_slots',
            'type'    => 'textarea',
        ) );
    }

    $wp_customize->add_setting( 'computerjy2_infeed_interval', array( 'default' => 6, 'sanitize_callback' => 'absint' ) );
    $wp_customize->add_control( 'computerjy2_infeed_interval', array(
        'label'       => __( 'In-feed unit after every N posts', 'computerjy2' ),
        'section'     => 'computerjy2_slots',
        'type'        => 'number',
        'input_attrs' => array( 'min' => 2, 'max' => 20, 'step' => 1 ),
    ) );

    $wp_customize->add_setting( 'computerjy2_inarticle_paragraph', array(
        'default'           => 3,
        'sanitize_callback' => function ( $v ) { return max( 1, absint( $v ) ); },
    ) );
    $wp_customize->add_control( 'computerjy2_inarticle_paragraph', array(
        'label'       => __( 'In-article unit after paragraph', 'computerjy2' ),
        'section'     => 'computerjy2_slots',
        'type'        => 'number',
        'input_attrs' => array( 'min' => 1, 'max' => 12, 'step' => 1 ),
    ) );
}
add_action( 'customize_register', 'computerjy2_customize_register' );

/**
 * Tell the user when kses would strip their snippet, instead of silently
 * saving a slot that never fills.
 *
 * @param WP_Error $validity Validity.
 * @param string   $value    Submitted value.
 * @return WP_Error
 */
function computerjy2_validate_slot_code( $validity, $value ) {
    if ( ! current_user_can( 'unfiltered_html' ) && $value !== wp_kses_post( $value ) ) {
        $validity->add( 'kses', __( 'Script tags require the unfiltered_html capability; this snippet would be stripped.', 'computerjy2' ) );
    }
    return $validity;
}

/**
 * Slot markup is admin-entered script/HTML; only unfiltered_html users may save it.
 */
function computerjy2_sanitize_slot_code( $value ) {
    if ( current_user_can( 'unfiltered_html' ) ) {
        return $value;
    }
    return wp_kses_post( $value );
}

/**
 * Output social links from the Customizer.
 */
function computerjy2_profile_links() {
    // Theme mod key => icon key and label.
    $map = array(
        'twitter'   => array( 'x', 'X' ),
        'facebook'  => array( 'facebook', 'Facebook' ),
        'instagram' => array( 'instagram', 'Instagram' ),
        'linkedin'  => array( 'linkedin', 'LinkedIn' ),
        'youtube'   => array( 'youtube', 'YouTube' ),
        'github'    => array( 'github', 'GitHub' ),
        'rss'       => array( 'rss', 'RSS' ),
    );
    $out = '';
    foreach ( $map as $key => list( $icon, $label ) ) {
        $url = get_theme_mod( 'computerjy2_social_' . $key );
        if ( $url ) {
            $out .= sprintf(
                '<a class="net-link net-%1$s" href="%2$s" target="_blank" rel="noopener noreferrer" aria-label="%3$s" title="%3$s">%4$s</a>',
                esc_attr( $icon ), esc_url( $url ), esc_attr( $label ), computerjy2_icon( $icon )
            );
        }
    }
    if ( $out ) {
        echo '<div class="profile-links">' . $out . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
    }
}
