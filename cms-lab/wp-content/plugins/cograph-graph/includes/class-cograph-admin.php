<?php
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Админ-панель плагина cograph-graph:
 * - Страница «CoGraph» в wp-admin со сводкой PostgreSQL и предпросмотром графа
 * - Settings API для весов рёбер и параметров подключения к PostgreSQL
 * - Виджет статистики графа в консоли WordPress
 */
class CoGraph_Admin {
    public static function init(): void {
        add_action('admin_menu', [self::class, 'add_menu']);
        add_action('admin_init', [self::class, 'register_settings']);
        add_action('wp_dashboard_setup', [self::class, 'add_dashboard_widget']);
    }

    public static function add_menu(): void {
        add_menu_page(
            'CoGraph — Граф',
            'CoGraph',
            'manage_options',
            'cograph-graph',
            [self::class, 'render_page'],
            'dashicons-networking',
            30
        );
    }

    public static function register_settings(): void {
        register_setting('cograph_graph_settings_group', 'cograph_graph_settings', [
            'type'              => 'array',
            'sanitize_callback' => [self::class, 'sanitize_settings'],
        ]);

        add_settings_section('cograph_weights', 'Веса рёбер и параметры графа', null, 'cograph-graph');
        add_settings_field('project_weight', 'Вес совместного проекта', [self::class, 'field_number'], 'cograph-graph', 'cograph_weights', ['key' => 'project_weight', 'step' => '0.1', 'min' => '0.1']);
        add_settings_field('department_weight', 'Вес одного отдела', [self::class, 'field_number'], 'cograph-graph', 'cograph_weights', ['key' => 'department_weight', 'step' => '0.1', 'min' => '0']);
        add_settings_field('skill_weight', 'Вес общего навыка', [self::class, 'field_number'], 'cograph-graph', 'cograph_weights', ['key' => 'skill_weight', 'step' => '0.1', 'min' => '0']);
        add_settings_field('company_id', 'ID компании (PostgreSQL)', [self::class, 'field_number'], 'cograph-graph', 'cograph_weights', ['key' => 'company_id', 'step' => '1', 'min' => '1']);
        add_settings_field('show_labels', 'Показывать подписи узлов', [self::class, 'field_checkbox'], 'cograph-graph', 'cograph_weights', ['key' => 'show_labels']);

        add_settings_section('cograph_pg', 'Переопределение подключения PostgreSQL (необязательно)', function () {
            echo '<p class="description">Если поля пустые, используются переменные окружения контейнера (<code>COGRAPH_PG_*</code>).</p>';
        }, 'cograph-graph');
        foreach (['pg_host' => 'Хост', 'pg_port' => 'Порт', 'pg_db' => 'База данных', 'pg_user' => 'Пользователь', 'pg_password' => 'Пароль'] as $key => $label) {
            add_settings_field($key, $label, [self::class, 'field_text'], 'cograph-graph', 'cograph_pg', ['key' => $key, 'type' => $key === 'pg_password' ? 'password' : 'text']);
        }
    }

    public static function sanitize_settings($input): array {
        $defaults = cograph_graph_default_settings();
        $in = is_array($input) ? $input : [];
        return [
            'project_weight'    => max(0.1, (float) ($in['project_weight'] ?? $defaults['project_weight'])),
            'department_weight' => max(0.0, (float) ($in['department_weight'] ?? $defaults['department_weight'])),
            'skill_weight'      => max(0.0, (float) ($in['skill_weight'] ?? $defaults['skill_weight'])),
            'company_id'        => max(1, (int) ($in['company_id'] ?? $defaults['company_id'])),
            'show_labels'       => !empty($in['show_labels']) ? 1 : 0,
            'enable_physics'    => 1,
            'pg_host'           => sanitize_text_field($in['pg_host'] ?? ''),
            'pg_port'           => sanitize_text_field($in['pg_port'] ?? ''),
            'pg_db'             => sanitize_text_field($in['pg_db'] ?? ''),
            'pg_user'           => sanitize_text_field($in['pg_user'] ?? ''),
            'pg_password'       => (string) ($in['pg_password'] ?? ''),
        ];
    }

    public static function field_number(array $args): void {
        $s = cograph_graph_get_settings();
        $key = $args['key'];
        printf(
            '<input type="number" name="cograph_graph_settings[%s]" value="%s" step="%s" min="%s" class="small-text">',
            esc_attr($key),
            esc_attr((string) $s[$key]),
            esc_attr($args['step']),
            esc_attr($args['min'])
        );
    }

    public static function field_text(array $args): void {
        $s = cograph_graph_get_settings();
        $key = $args['key'];
        $type = $args['type'] ?? 'text';
        printf(
            '<input type="%s" name="cograph_graph_settings[%s]" value="%s" class="regular-text">',
            esc_attr($type),
            esc_attr($key),
            esc_attr((string) $s[$key])
        );
    }

    public static function field_checkbox(array $args): void {
        $s = cograph_graph_get_settings();
        $key = $args['key'];
        printf(
            '<input type="checkbox" name="cograph_graph_settings[%s]" value="1" %s>',
            esc_attr($key),
            checked(!empty($s[$key]), true, false)
        );
    }

    public static function add_dashboard_widget(): void {
        wp_add_dashboard_widget(
            'cograph_dashboard_widget',
            'CoGraph — Корпоративный граф (PostgreSQL)',
            [self::class, 'render_dashboard_widget']
        );
    }

    public static function render_dashboard_widget(): void {
        try {
            $summary = CoGraph_Graph_Service::get_summary();
            $c = $summary['health']['counts'];
            echo '<ul style="margin:0;padding-left:18px;line-height:1.8">';
            echo '<li><strong>БД PostgreSQL:</strong> подключена (<code>' . esc_html($summary['health']['database']) . '</code>)</li>';
            echo '<li><strong>Узлов (сотрудников):</strong> ' . esc_html((string) $summary['nodeCount']) . '</li>';
            echo '<li><strong>Рёбер (связей):</strong> ' . esc_html((string) $summary['edgeCount']) . ' (плотность ' . esc_html((string) $summary['density']) . ')</li>';
            echo '<li><strong>Отделов:</strong> ' . esc_html((string) $c['departments']) . ' · <strong>Проектов:</strong> ' . esc_html((string) $c['projects']) . ' · <strong>Навыков:</strong> ' . esc_html((string) $c['skills']) . '</li>';
            echo '<li><strong>Средний уровень команд:</strong> ' . esc_html((string) $summary['avgTeamGrade']) . ' / 10</li>';
            echo '</ul>';
            echo '<p style="margin-top:12px"><a class="button button-primary" href="' . esc_url(admin_url('admin.php?page=cograph-graph')) . '">Настройки и граф</a> ';
            echo '<a class="button" href="' . esc_url(home_url('/')) . '">Открыть сайт</a></p>';
        } catch (Throwable $e) {
            echo '<p style="color:#b32d2e"><strong>Ошибка подключения к PostgreSQL:</strong> ' . esc_html($e->getMessage()) . '</p>';
        }
    }

    public static function render_page(): void {
        if (!current_user_can('manage_options')) {
            return;
        }
        ?>
        <div class="wrap">
            <h1>CoGraph — Плагин корпоративного графа</h1>
            <p>Самостоятельный модуль поверх исходной PostgreSQL-схемы <code>Collective-Graph</code> (без Spring Boot). Доступные шорткоды: <code>[cograph_network]</code>, <code>[cograph_project_graph id="1"]</code>, <code>[cograph_user_graph id="1"]</code>.</p>

            <?php
            try {
                $summary = CoGraph_Graph_Service::get_summary();
                $c = $summary['health']['counts'];
                ?>
                <div class="notice notice-success inline"><p><strong>PostgreSQL подключена:</strong> <code><?php echo esc_html($summary['health']['database']); ?></code> — сотрудников: <?php echo esc_html((string) $c['users']); ?>, отделов: <?php echo esc_html((string) $c['departments']); ?>, проектов: <?php echo esc_html((string) $c['projects']); ?>, навыков: <?php echo esc_html((string) $c['skills']); ?>, связей: <?php echo esc_html((string) $summary['edgeCount']); ?>.</p></div>
                <?php
            } catch (Throwable $e) {
                echo '<div class="notice notice-error inline"><p><strong>Ошибка PostgreSQL:</strong> ' . esc_html($e->getMessage()) . '</p></div>';
            }
            ?>

            <form method="post" action="options.php">
                <?php
                settings_fields('cograph_graph_settings_group');
                do_settings_sections('cograph-graph');
                submit_button('Сохранить настройки графа');
                ?>
            </form>

            <hr>
            <h2>Предпросмотр графа</h2>
            <div style="max-width:1100px">
                <?php echo do_shortcode('[cograph_network height="460px" show_add="0"]'); ?>
            </div>
        </div>
        <?php
    }
}
