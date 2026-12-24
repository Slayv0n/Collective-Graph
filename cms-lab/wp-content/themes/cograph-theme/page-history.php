<?php
get_header();

$projects = [];
$pg_error = null;
if (class_exists('CoGraph_DB')) {
    try {
        $rows = CoGraph_DB::get_projects();
        $members = CoGraph_DB::get_all_project_members();
        $count_map = [];
        foreach ($members as $m) {
            $pid = (int) $m['project_id'];
            $count_map[$pid] = ($count_map[$pid] ?? 0) + 1;
        }
        foreach ($rows as $p) {
            $pid = (int) $p['id'];
            $grade = $p['team_grade'] !== null ? (float) $p['team_grade'] : 5.0;
            $projects[] = [
                'id'         => $pid,
                'name'       => $p['name'],
                'status'     => $p['status'],
                'leadName'   => $p['lead_name'] ?: 'Не назначен',
                'teamSize'   => $count_map[$pid] ?? (int) ($p['team_size'] ?? 0),
                'teamGrade'  => round($grade, 1),
                'gradeColor' => CoGraph_Graph_Service::get_grade_color($grade),
                'startDate'  => cograph_format_date($p['start_date']),
                'endDate'    => cograph_format_date($p['end_date']),
            ];
        }
    } catch (Throwable $e) {
        $pg_error = $e->getMessage();
    }
}
?>

<section class="text-container">
    <h1 class="main-text">История проектов</h1>
    <span class="pre-main-text">Отслеживайте проекты или выберите карточку для просмотра графа команды</span>
</section>

<section class="main-container">
    <div class="toolbar-row">
        <div class="search-input-wrap">
            <input type="search" id="projects-search" class="toolbar-search" placeholder="Поиск проекта или руководителя">
            <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/search.svg'); ?>" alt="" width="18" height="18">
        </div>

        <div class="toolbar-actions">
            <select id="projects-sort" class="filter-select" aria-label="Сортировка проектов">
                <option value="newest">Новые</option>
                <option value="oldest">Старые</option>
                <option value="alpha">По алфавиту</option>
                <option value="status">По статусу</option>
            </select>
            <button type="button" class="btn-outline-pill" data-cg-open-modal="create-project">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/plus.svg'); ?>" alt="" width="20" height="20">
                <span>Новый проект</span>
            </button>
        </div>
    </div>

    <?php if ($pg_error): ?>
        <div class="empty-card error-card">Ошибка подключения к PostgreSQL: <?php echo esc_html($pg_error); ?></div>
    <?php endif; ?>

    <div class="projects-grid" id="projects-list">
        <?php if (empty($projects) && !$pg_error): ?>
            <div class="empty-card">Проекты не найдены</div>
        <?php else: ?>
            <?php foreach ($projects as $p): ?>
                <article class="project-card" data-project-id="<?php echo esc_attr((string) $p['id']); ?>">
                    <div class="project-card-top">
                        <span class="project-card-title"><?php echo esc_html($p['name']); ?></span>
                        <div class="project-card-right">
                            <div class="project-status-picker" data-project-status-picker data-status-project-id="<?php echo esc_attr((string) $p['id']); ?>" data-status="<?php echo esc_attr($p['status']); ?>">
                                <button type="button" class="status-pill project-status-trigger status-<?php echo esc_attr(strtolower($p['status'])); ?>" data-project-status-trigger aria-haspopup="listbox" aria-expanded="false" aria-label="Статус проекта: <?php echo esc_attr(cograph_status_label($p['status'])); ?>. Изменить статус" title="Изменить статус">
                                    <?php echo esc_html(cograph_status_label($p['status'])); ?>
                                    <span class="project-status-caret" aria-hidden="true">▾</span>
                                </button>
                                <div class="project-status-menu" role="listbox" aria-label="Выберите статус проекта" data-project-status-menu hidden>
                                    <?php foreach (cograph_status_options() as $status_code => $status_label): ?>
                                        <button type="button" class="project-status-option<?php echo $status_code === $p['status'] ? ' is-current' : ''; ?>" role="option" aria-selected="<?php echo $status_code === $p['status'] ? 'true' : 'false'; ?>" data-project-status-option data-project-status="<?php echo esc_attr($status_code); ?>">
                                            <span><?php echo esc_html($status_label); ?></span>
                                            <?php if ($status_code === $p['status']): ?>
                                                <span aria-hidden="true">✓</span>
                                            <?php endif; ?>
                                        </button>
                                    <?php endforeach; ?>
                                </div>
                            </div>
                            <img class="icon-menu" src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/menu.svg'); ?>" alt="Открыть" width="22" height="22">
                        </div>
                    </div>
                    <div class="project-card-bottom">
                        <div class="info-cell info-lead">
                            <span class="info-title">Руководитель</span>
                            <span class="info-value"><?php echo esc_html($p['leadName']); ?></span>
                        </div>
                        <div class="info-cell">
                            <span class="info-title">Размер команды</span>
                            <span class="info-value"><?php echo esc_html((string) $p['teamSize']); ?></span>
                        </div>
                        <div class="info-cell">
                            <span class="info-title">Уровень команды</span>
                            <span class="info-value grade-num grade-color-<?php echo esc_attr($p['gradeColor']); ?>"><?php echo esc_html((string) $p['teamGrade']); ?></span>
                        </div>
                        <div class="info-cell">
                            <span class="info-title">Дата начала – завершения</span>
                            <span class="info-value"><?php echo esc_html($p['startDate'] . ' – ' . $p['endDate']); ?></span>
                        </div>
                    </div>
                </article>
            <?php endforeach; ?>
        <?php endif; ?>
    </div>
</section>

<?php get_footer(); ?>
