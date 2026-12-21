<?php
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Шорткоды плагина cograph-graph:
 * - [cograph_network]       — полный корпоративный граф с фильтрами, поиском и легендой
 * - [cograph_project_graph] — граф команды конкретного проекта
 * - [cograph_user_graph]    — граф связей сотрудника с фильтром по навыку
 */
class CoGraph_Shortcodes {
    public static function init(): void {
        add_shortcode('cograph_network', [self::class, 'render_network']);
        add_shortcode('cograph_project_graph', [self::class, 'render_project']);
        add_shortcode('cograph_user_graph', [self::class, 'render_user']);
    }

    private static function enqueue(): void {
        wp_enqueue_style('cograph-graph-css');
        wp_enqueue_script('cograph-graph-js');
    }

    private static function render_grade_legend(): string {
        return '<div class="cg-grade-legend" title="Индекс связности / уровень (1–10)">'
            . '<span class="cg-grade-label">1</span>'
            . '<div class="cg-grade-bar">'
            . '<span style="background:#BD2C1E"></span>'
            . '<span style="background:#DD8233"></span>'
            . '<span style="background:#B6B6B6"></span>'
            . '<span style="background:#5AAFC7"></span>'
            . '<span style="background:#1B6AD2"></span>'
            . '</div>'
            . '<span class="cg-grade-label">10</span>'
            . '</div>';
    }

    public static function render_network($atts = []): string {
        self::enqueue();
        $atts = shortcode_atts([
            'height'     => '600px',
            'filter'     => 'all',
            'show_add'   => '1',
        ], $atts, 'cograph_network');

        $uid = 'cg-net-' . wp_generate_uuid4();
        $show_add = $atts['show_add'] === '1' || $atts['show_add'] === 'true';

        ob_start();
        ?>
        <div class="cg-graph-shell" data-cg-mode="network" data-cg-filter="<?php echo esc_attr($atts['filter']); ?>" id="<?php echo esc_attr($uid); ?>">
            <?php if ($show_add): ?>
                <div class="cg-add-worker-corner">
                    <button type="button" class="cg-add-worker-btn" data-cg-open-modal="create-project" title="Создать проект и подобрать команду" aria-label="Создать проект">
                        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#4657ff" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
                    </button>
                </div>
            <?php endif; ?>

            <div class="cg-graph-container" style="height: <?php echo esc_attr($atts['height']); ?>">
                <div class="cg-graph-filters" role="tablist" aria-label="Режим графа">
                    <button type="button" class="cg-graph-filter <?php echo $atts['filter'] === 'all' ? 'active' : ''; ?>" data-cg-filter-btn="all">Все</button>
                    <button type="button" class="cg-graph-filter <?php echo $atts['filter'] === 'project' ? 'active' : ''; ?>" data-cg-filter-btn="project">Проект</button>
                    <button type="button" class="cg-graph-filter <?php echo $atts['filter'] === 'department' ? 'active' : ''; ?>" data-cg-filter-btn="department">Отдел</button>
                </div>

                <div class="cg-graph-search-wrap">
                    <input type="search" class="cg-graph-search" data-cg-search placeholder="Поиск" aria-label="Поиск сотрудника или навыка">
                    <svg class="cg-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(2,7,58,0.6)" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                </div>

                <div class="cg-graph-stats" data-cg-stats>Загрузка графа...</div>

                <div class="cg-graph-canvas" data-cg-canvas></div>

                <div class="cg-graph-controls">
                    <button type="button" data-cg-zoom="in" title="Приблизить">+</button>
                    <button type="button" data-cg-zoom="out" title="Отдалить">−</button>
                    <button type="button" data-cg-zoom="fit" title="По центру">⌖</button>
                </div>

                <?php echo self::render_grade_legend(); ?>
                <div class="cg-graph-tooltip" data-cg-tooltip hidden></div>
            </div>

            <div class="cg-edge-legend">
                <span><i class="cg-dot-edge cg-edge-project"></i>Совместный проект</span>
                <span><i class="cg-dot-edge cg-edge-department"></i>Один отдел</span>
                <span><i class="cg-dot-edge cg-edge-skill"></i>Общий навык</span>
                <span><i class="cg-dot-node-leader"></i>Руководитель</span>
            </div>
        </div>
        <?php
        return ob_get_clean();
    }

    public static function render_project($atts = []): string {
        self::enqueue();
        $atts = shortcode_atts([
            'id'     => '0',
            'height' => '420px',
        ], $atts, 'cograph_project_graph');

        $uid = 'cg-proj-' . wp_generate_uuid4();
        ob_start();
        ?>
        <div class="cg-graph-shell cg-graph-compact" data-cg-mode="project" data-cg-project-id="<?php echo esc_attr($atts['id']); ?>" id="<?php echo esc_attr($uid); ?>">
            <div class="cg-graph-container" style="height: <?php echo esc_attr($atts['height']); ?>">
                <div class="cg-graph-stats" data-cg-stats></div>
                <div class="cg-graph-canvas" data-cg-canvas></div>
                <div class="cg-graph-controls">
                    <button type="button" data-cg-zoom="in" title="Приблизить">+</button>
                    <button type="button" data-cg-zoom="out" title="Отдалить">−</button>
                    <button type="button" data-cg-zoom="fit" title="По центру">⌖</button>
                </div>
                <?php echo self::render_grade_legend(); ?>
                <div class="cg-graph-tooltip" data-cg-tooltip hidden></div>
            </div>
        </div>
        <?php
        return ob_get_clean();
    }

    public static function render_user($atts = []): string {
        self::enqueue();
        $atts = shortcode_atts([
            'id'     => '1',
            'height' => '520px',
        ], $atts, 'cograph_user_graph');

        $uid = 'cg-user-' . wp_generate_uuid4();
        ob_start();
        ?>
        <div class="cg-graph-shell" data-cg-mode="user" data-cg-user-id="<?php echo esc_attr($atts['id']); ?>" id="<?php echo esc_attr($uid); ?>">
            <div class="cg-graph-container" style="height: <?php echo esc_attr($atts['height']); ?>">
                <div class="cg-graph-skill-wrap">
                    <select class="cg-graph-skill-select" data-cg-skill-select aria-label="Фильтр по навыку">
                        <option value="">Все навыки</option>
                    </select>
                </div>

                <div class="cg-graph-search-wrap cg-search-right">
                    <input type="search" class="cg-graph-search" data-cg-search placeholder="Поиск" aria-label="Поиск связи">
                    <svg class="cg-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(2,7,58,0.6)" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                </div>

                <div class="cg-graph-stats" data-cg-stats></div>
                <div class="cg-graph-canvas" data-cg-canvas></div>
                <div class="cg-graph-controls">
                    <button type="button" data-cg-zoom="in" title="Приблизить">+</button>
                    <button type="button" data-cg-zoom="out" title="Отдалить">−</button>
                    <button type="button" data-cg-zoom="fit" title="По центру">⌖</button>
                </div>
                <?php echo self::render_grade_legend(); ?>
                <div class="cg-graph-tooltip" data-cg-tooltip hidden></div>
            </div>
        </div>
        <?php
        return ob_get_clean();
    }
}
