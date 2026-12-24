<?php
/**
 * Plugin Name: CoGraph — Корпоративный граф
 * Description: Прикладной плагин визуализации и анализа корпоративного графа связей напрямую поверх PostgreSQL-схемы Collective-Graph (шорткоды, REST API, расчёт связности и уровня команд, подбор команды, настройки весов и виджет консоли WP).
 * Version: 1.0.1
 * Author: CoGraph
 * Text Domain: cograph-graph
 */

if (!defined('ABSPATH')) {
    exit;
}

define('COGRAPH_GRAPH_VERSION', '1.0.1');
define('COGRAPH_GRAPH_PATH', plugin_dir_path(__FILE__));
define('COGRAPH_GRAPH_URL', plugin_dir_url(__FILE__));

require_once COGRAPH_GRAPH_PATH . 'includes/class-cograph-db.php';
require_once COGRAPH_GRAPH_PATH . 'includes/class-cograph-graph-service.php';
require_once COGRAPH_GRAPH_PATH . 'includes/class-cograph-rest.php';
require_once COGRAPH_GRAPH_PATH . 'includes/class-cograph-shortcodes.php';
require_once COGRAPH_GRAPH_PATH . 'includes/class-cograph-admin.php';

function cograph_graph_default_settings(): array {
    return [
        'project_weight'     => 3.0,
        'department_weight'  => 1.5,
        'skill_weight'       => 0.8,
        'company_id'         => (int) (getenv('COGRAPH_COMPANY_ID') ?: 1),
        'pg_host'            => '',
        'pg_port'            => '',
        'pg_db'              => '',
        'pg_user'            => '',
        'pg_password'        => '',
        'show_labels'        => 1,
        'enable_physics'     => 1,
    ];
}

function cograph_graph_get_settings(): array {
    $saved = get_option('cograph_graph_settings', []);
    if (!is_array($saved)) {
        $saved = [];
    }
    return array_merge(cograph_graph_default_settings(), $saved);
}

function cograph_graph_enqueue_assets(): void {
    wp_register_style(
        'cograph-graph-css',
        COGRAPH_GRAPH_URL . 'assets/css/cograph-graph.css',
        [],
        COGRAPH_GRAPH_VERSION
    );

    wp_register_script(
        'cograph-graph-js',
        COGRAPH_GRAPH_URL . 'assets/js/cograph-graph.js',
        [],
        COGRAPH_GRAPH_VERSION,
        true
    );

    $settings = cograph_graph_get_settings();
    wp_localize_script('cograph-graph-js', 'CoGraphGraphConfig', [
        'restUrl'       => esc_url_raw(rest_url('cograph-graph/v1/')),
        'nonce'         => wp_create_nonce('cograph_action'),
        'accountUrl'    => esc_url_raw(home_url('/account/')),
        'companyId'     => (int) $settings['company_id'],
        'showLabels'    => (bool) $settings['show_labels'],
        'enablePhysics' => (bool) $settings['enable_physics'],
    ]);
}
add_action('wp_enqueue_scripts', 'cograph_graph_enqueue_assets');
add_action('admin_enqueue_scripts', 'cograph_graph_enqueue_assets');

function cograph_graph_init(): void {
    CoGraph_REST::init();
    CoGraph_Shortcodes::init();
    if (is_admin()) {
        CoGraph_Admin::init();
    }
}
add_action('plugins_loaded', 'cograph_graph_init');

register_activation_hook(__FILE__, function () {
    if (get_option('cograph_graph_settings') === false) {
        add_option('cograph_graph_settings', cograph_graph_default_settings());
    }
    flush_rewrite_rules();
});

if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('cograph stats', function () {
        try {
            $summary = CoGraph_Graph_Service::get_summary();
            WP_CLI::log(wp_json_encode($summary, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
            WP_CLI::success('Статистика корпоративного графа успешно получена из PostgreSQL.');
        } catch (Throwable $e) {
            WP_CLI::error('Ошибка PostgreSQL: ' . $e->getMessage());
        }
    });
}
