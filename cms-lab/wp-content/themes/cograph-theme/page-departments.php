<?php
get_header();

$departments = [];
$pg_error = null;
if (class_exists('CoGraph_Graph_Service')) {
    try {
        $departments = CoGraph_Graph_Service::get_departments_with_grades();
    } catch (Throwable $e) {
        $pg_error = $e->getMessage();
    }
}
?>

<section class="text-container">
    <h1 class="main-text">Отделы</h1>
    <span class="pre-main-text">Создавайте отделы, просматривайте индекс связности и переходите в профили сотрудников</span>
</section>

<section class="main-container">
    <div class="toolbar-row">
        <div class="search-input-wrap">
            <input type="search" id="departments-search" class="toolbar-search" placeholder="Найти отдел или сотрудника">
            <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/search.svg'); ?>" alt="" width="18" height="18">
        </div>

        <button type="button" class="btn-outline-pill" data-cg-open-modal="create-department">
            <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/plus.svg'); ?>" alt="" width="22" height="22">
            <span>Добавить отдел</span>
        </button>
    </div>

    <?php if ($pg_error): ?>
        <div class="empty-card error-card">Ошибка подключения к PostgreSQL: <?php echo esc_html($pg_error); ?></div>
    <?php endif; ?>

    <div class="departments-list" id="departments-list">
        <?php if (empty($departments) && !$pg_error): ?>
            <div class="empty-card">Отделы не найдены</div>
        <?php else: ?>
            <?php foreach ($departments as $d): ?>
                <article class="department-card" data-dept-search="<?php echo esc_attr(mb_strtolower($d['name'] . ' ' . $d['headName'] . ' ' . implode(' ', array_column($d['employers'], 'name')))); ?>">
                    <div class="dept-card-top" data-toggle-dept>
                        <div class="dept-left">
                            <span class="dept-name"><?php echo esc_html($d['name']); ?></span>
                            <span class="dept-head">Руководитель: <?php echo esc_html($d['headName']); ?></span>
                        </div>
                        <div class="dept-right">
                            <div class="dept-metric">
                                <span class="metric-label">Численность</span>
                                <span class="metric-val"><?php echo esc_html((string) $d['employeeCount']); ?></span>
                            </div>
                            <div class="dept-metric">
                                <span class="metric-label">Связность</span>
                                <span class="metric-val grade-num grade-color-<?php echo esc_attr($d['gradeColor']); ?>"><?php echo esc_html((string) $d['grade']); ?></span>
                            </div>
                            <button
                                type="button"
                                class="icon-btn dept-edit-btn"
                                data-edit-dept="<?php echo esc_attr((string) $d['id']); ?>"
                                title="Редактировать отдел"
                                aria-label="Редактировать отдел <?php echo esc_attr($d['name']); ?>"
                            >
                                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/pen.svg'); ?>" alt="" width="22" height="22">
                            </button>
                            <img class="dept-chevron" src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/arr-down.svg'); ?>" alt="Развернуть" width="22" height="22">
                        </div>
                    </div>

                    <div class="dept-employers" hidden>
                        <?php if (empty($d['employers'])): ?>
                            <div class="empty-inline">В этом отделе пока нет сотрудников</div>
                        <?php else: ?>
                            <?php foreach ($d['employers'] as $emp): ?>
                                <a class="dept-employee-row" href="<?php echo esc_url(add_query_arg('id', $emp['id'], home_url('/account/'))); ?>">
                                    <span class="emp-name"><?php echo esc_html($emp['name']); ?><?php echo $emp['isHead'] ? ' <em class="lead-badge">Рук.</em>' : ''; ?></span>
                                    <span class="emp-pos"><?php echo esc_html($emp['position']); ?></span>
                                    <span class="emp-email"><?php echo esc_html($emp['email']); ?></span>
                                    <span class="emp-grade grade-num grade-color-<?php echo esc_attr(CoGraph_Graph_Service::get_grade_color((float) $emp['grade'])); ?>"><?php echo esc_html((string) $emp['grade']); ?></span>
                                </a>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </div>
                </article>
            <?php endforeach; ?>
        <?php endif; ?>
    </div>
</section>

<?php get_footer(); ?>
