<?php
/**
 * Collective Graph Custom Styles
 * Enqueues custom CSS for the Collective Graph WordPress site
 */

function cg_enqueue_custom_styles() {
    wp_enqueue_style(
        'cg-custom-styles',
        plugins_url( 'custom-styles.css', __FILE__ ),
        array(),
        '1.0.0'
    );
}
add_action( 'wp_enqueue_scripts', 'cg_enqueue_custom_styles' );