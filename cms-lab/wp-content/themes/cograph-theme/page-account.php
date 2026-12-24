<?php
get_header();

$employee = null;
$skills = [];
$projects = [];
$pg_error = null;
$user_id = isset($_GET['id']) ? max(1, (int) $_GET['id']) : 1;

if (class_exists('CoGraph_DB')) {
    try {
        $employee = CoGraph_DB::get_user_by_id($user_id);
        if (!$employee) {
            $all = CoGraph_DB::get_users();
            if (!empty($all)) {
                $employee = $all[0];
                $user_id = (int) $employee['id'];
            }
        }
        if ($employee) {
            $cid = (int) $employee['company_id'];
            foreach (CoGraph_DB::get_all_user_skills($cid) as $s) {
                if ((int) $s['user_id'] === $user_id) {
                    $skills[] = [
                        'name'  => $s['skill_name'],
                        'level' => (int) $s['level'],
                        'color' => CoGraph_Graph_Service::get_grade_color((float) ($s['level'] * 2)),
                    ];
                }
            }
            $user_pids = [];
            foreach (CoGraph_DB::get_all_project_members($cid) as $pm) {
                if ((int) $pm['user_id'] === $user_id) {
                    $user_pids[(int) $pm['project_id']] = true;
                }
            }
            foreach (CoGraph_DB::get_projects($cid) as $p) {
                if (isset($user_pids[(int) $p['id']])) {
                    $g = $p['team_grade'] !== null ? (float) $p['team_grade'] : 5.0;
                    $projects[] = [
                        'id'        => (int) $p['id'],
                        'name'      => $p['name'],
                        'leadName'  => $p['lead_name'] ?: 'Не назначен',
                        'teamSize'  => (int) ($p['team_size'] ?? 0),
                        'teamGrade' => round($g, 1),
                        'color'     => CoGraph_Graph_Service::get_grade_color($g),
                        'dates'     => cograph_format_date($p['start_date']) . ' – ' . cograph_format_date($p['end_date']),
                        'status'    => $p['status'],
                    ];
                }
            }
        }
    } catch (Throwable $e) {
        $pg_error = $e->getMessage();
    }
}
?>

<section class="account-page">
    <?php if ($pg_error): ?>
        <div class="empty-card error-card">Ошибка подключения к PostgreSQL: <?php echo esc_html($pg_error); ?></div>
    <?php elseif (!$employee): ?>
        <div class="empty-card">Сотрудник не найден.</div>
    <?php else:
        $initials = '';
        foreach (array_slice(preg_split('/\s+/u', trim($employee['name'])), 0, 2) as $part) {
            $initials .= mb_strtoupper(mb_substr($part, 0, 1));
        }
    ?>
        <div class="account-header">
            <div class="employee-profile-card">
                <div class="account-avatar"><?php echo esc_html($initials ?: 'CG'); ?></div>
                <div class="account-info" data-user-id="<?php echo esc_attr((string) $user_id); ?>">
                    <div class="account-name-row">
                        <h1 class="account-name" id="acc-name-display"><?php echo esc_html($employee['name']); ?></h1>
                        <input type="text" class="field-input edit-inline" id="acc-name-input" value="<?php echo esc_attr($employee['name']); ?>" hidden>
                        <button type="button" class="icon-btn" id="acc-edit-toggle" title="Редактировать профиль">
                            <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/pen.svg'); ?>" alt="Редактировать" width="24" height="24">
                        </button>
                    </div>
                    <div class="account-email-row">
                        <span class="account-email" id="acc-email-display"><?php echo esc_html($employee['email']); ?></span>
                        <input type="email" class="field-input edit-inline" id="acc-email-input" value="<?php echo esc_attr($employee['email']); ?>" hidden>
                    </div>
                    <div class="account-meta">
                        <span><strong>Отдел:</strong> <?php echo esc_html($employee['department_name'] ?: 'Не назначен'); ?></span>
                        <span><strong>Должность:</strong> <?php echo esc_html($employee['position'] ?: 'Не указана'); ?></span>
                    </div>
                    <div class="account-edit-actions" id="acc-save-row" hidden>
                        <button type="button" class="btn-primary" id="acc-save-btn">Сохранить</button>
                        <button type="button" class="btn-secondary" id="acc-cancel-btn">Отмена</button>
                        <span class="form-error" id="acc-save-error" hidden></span>
                    </div>
                </div>
            </div>

            <div class="skills-panel">
                <div class="skills-header">
                    <h2 class="section-subtitle">Навыки</h2>
                    <button
                        type="button"
                        class="btn-outline-pill"
                        data-cg-open-modal="add-skill"
                        data-user-id="<?php echo esc_attr((string) $user_id); ?>"
                    >
                        <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/plus.svg'); ?>" alt="" width="20" height="20">
                        <span>Добавить навык</span>
                    </button>
                </div>
                <div class="skills-list">
                    <?php if (empty($skills)): ?>
                        <span class="empty-inline">Навыки не указаны</span>
                    <?php else: ?>
                        <?php foreach ($skills as $sk): ?>
                            <span class="skill-chip" style="border-color: var(--grade-<?php echo esc_attr($sk['color']); ?>)">
                                <?php echo esc_html($sk['name']); ?> <strong><?php echo esc_html((string) $sk['level']); ?></strong>
                            </span>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </div>
            </div>
        </div>

        <section class="account-section">
            <h2 class="section-subtitle">Проекты</h2>
            <div class="account-projects-list">
                <?php if (empty($projects)): ?>
                    <div class="empty-card">Сотрудник пока не участвует в проектах</div>
                <?php else: ?>
                    <?php foreach ($projects as $p): ?>
                        <article class="account-project-row" data-project-id="<?php echo esc_attr((string) $p['id']); ?>">
                            <div>
                                <div class="apr-name"><?php echo esc_html($p['name']); ?></div>
                                <div class="apr-lead"><?php echo esc_html($p['leadName']); ?></div>
                            </div>
                            <div class="apr-metrics">
                                <span title="Размер команды"><?php echo esc_html((string) $p['teamSize']); ?> чел.</span>
                                <span class="grade-num grade-color-<?php echo esc_attr($p['color']); ?>" title="Уровень команды"><?php echo esc_html((string) $p['teamGrade']); ?></span>
                                <span class="apr-dates"><?php echo esc_html($p['dates']); ?></span>
                                <span class="status-pill status-<?php echo esc_attr(strtolower($p['status'])); ?>"><?php echo esc_html(cograph_status_label($p['status'])); ?></span>
                            </div>
                        </article>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
        </section>

        <section class="account-section">
            <h2 class="section-subtitle">Связи сотрудника</h2>
            <?php
            if (shortcode_exists('cograph_user_graph')) {
                echo do_shortcode('[cograph_user_graph id="' . (int) $user_id . '" height="500px"]');
            }
            ?>
        </section>
    <?php endif; ?>
</section>

<?php get_footer(); ?>
