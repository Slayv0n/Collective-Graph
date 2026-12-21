<?php
if (!defined('ABSPATH')) {
    exit;
}

define('COGRAPH_THEME_VERSION', '1.0.1');
define('COGRAPH_THEME_URL', get_template_directory_uri());

add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('html5', ['search-form', 'comment-form', 'gallery', 'caption', 'style', 'script']);
});

add_action('wp_enqueue_scripts', function () {
    wp_enqueue_style(
        'cograph-theme-css',
        COGRAPH_THEME_URL . '/assets/css/theme.css',
        [],
        COGRAPH_THEME_VERSION
    );

    // Подключаем стили/скрипты графа из плагина cograph-graph (для модалки проекта и страниц)
    if (wp_style_is('cograph-graph-css', 'registered')) {
        wp_enqueue_style('cograph-graph-css');
    }
    if (wp_script_is('cograph-graph-js', 'registered')) {
        wp_enqueue_script('cograph-graph-js');
    }

    wp_enqueue_script(
        'cograph-theme-js',
        COGRAPH_THEME_URL . '/assets/js/theme.js',
        wp_script_is('cograph-graph-js', 'registered') ? ['cograph-graph-js'] : [],
        COGRAPH_THEME_VERSION,
        true
    );

    wp_localize_script('cograph-theme-js', 'CoGraphConfig', [
        'restUrl'        => esc_url_raw(rest_url('cograph-graph/v1/')),
        'nonce'          => wp_create_nonce('cograph_action'),
        'homeUrl'        => esc_url_raw(home_url('/')),
        'historyUrl'     => esc_url_raw(home_url('/history/')),
        'departmentsUrl' => esc_url_raw(home_url('/departments/')),
        'accountUrl'     => esc_url_raw(home_url('/account/')),
        'iconsUrl'       => esc_url_raw(COGRAPH_THEME_URL . '/assets/icons/'),
        'companyId'      => (int) (function_exists('cograph_graph_get_settings') ? cograph_graph_get_settings()['company_id'] : 1),
    ]);
});

function cograph_is_nav_active(string $slug): bool {
    if ($slug === 'graph') {
        return is_front_page();
    }
    return is_page($slug);
}

function cograph_status_label(string $status): string {
    $map = [
        'ACTIVE'     => 'В работе',
        'PLANNED'    => 'Запланировано',
        'COMPLETED'  => 'Завершено',
        'CANCELLED'  => 'Отменено',
        'NOT_ACTIVE' => 'Неактивен',
    ];
    return $map[$status] ?? $status;
}

function cograph_format_date(?string $date): string {
    if (!$date) {
        return '—';
    }
    $parts = explode('-', substr($date, 0, 10));
    if (count($parts) !== 3) {
        return $date;
    }
    return "{$parts[2]}.{$parts[1]}.{$parts[0]}";
}
