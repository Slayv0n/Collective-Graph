</main>

<div class="modal-overlay" id="modal-create-project" hidden>
    <div class="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="title-create-project">
        <div class="modal-header">
            <h2 id="title-create-project" class="modal-title">Новый проект</h2>
            <button type="button" class="modal-close" data-cg-close-modal aria-label="Закрыть">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/x.svg'); ?>" alt="Закрыть" width="28" height="28">
            </button>
        </div>

        <form id="form-create-project" class="modal-form">
            <div class="form-grid-2">
                <div class="form-col">
                    <label class="form-field">
                        <span>Название проекта</span>
                        <input type="text" name="name" class="field-input" placeholder="Например, Платформа аналитики" required>
                    </label>
                    <div class="form-field">
                        <span>Руководитель</span>
                        <div id="cp-lead-select" class="cg-combo"></div>
                    </div>
                    <div class="form-field">
                        <span>Размер команды</span>
                        <div class="team-size-grid">
                            <input type="number" name="teamSizeMin" class="field-input team-size-input team-size-field" value="3" min="0" max="99" placeholder="От" aria-label="Минимальный размер команды">
                            <input type="number" name="teamSizeMax" class="field-input team-size-input team-size-field" value="5" min="0" max="99" placeholder="До" aria-label="Максимальный размер команды">
                        </div>
                        <span class="field-hint">Допустимый диапазон: от 0 до 99</span>
                    </div>
                    <div class="form-field">
                        <span>Необходимые навыки</span>
                        <div id="cp-skills-select" class="cg-combo"></div>
                    </div>
                </div>

                <div class="form-col">
                    <div class="form-field">
                        <span>Обязательные сотрудники</span>
                        <div id="cp-mandatory-select" class="cg-combo"></div>
                    </div>
                    <label class="form-field">
                        <span>Целевой процент новых связей: <strong id="cp-new-pct-val">35%</strong></span>
                        <input type="range" name="newConnectionsPct" id="cp-new-pct" min="0" max="100" value="35" class="range-input">
                    </label>
                    <div class="recommend-box" id="cp-recommend-box" hidden>
                        <div class="recommend-title">Предварительный расчёт команды</div>
                        <div id="cp-recommend-body"></div>
                    </div>
                </div>
            </div>

            <div class="form-error" id="cp-error" hidden></div>

            <div class="modal-actions">
                <button type="button" class="btn-secondary" id="cp-preview-btn">Подобрать команду</button>
                <button type="button" class="btn-secondary" data-cg-close-modal>Отмена</button>
                <button type="submit" class="btn-primary">Создать проект</button>
            </div>
        </form>
    </div>
</div>

<!-- Модальное окно: Просмотр проекта и граф команды -->
<div class="modal-overlay" id="modal-project-detail" hidden>
    <div class="modal-card modal-xl" role="dialog" aria-modal="true" aria-labelledby="pd-title">
        <div class="modal-header">
            <h2 id="pd-title" class="modal-title">Проект</h2>
            <button type="button" class="modal-close" data-cg-close-modal aria-label="Закрыть">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/x.svg'); ?>" alt="Закрыть" width="28" height="28">
            </button>
        </div>

        <div class="project-modal-grid">
            <div class="project-modal-info">
                <div class="pm-block">
                    <span class="info-title">Статус</span>
                    <div class="project-status-picker" id="pd-status-picker" data-project-status-picker data-status-project-id=""></div>
                </div>
                <div class="pm-block">
                    <span class="info-title">Руководитель</span>
                    <span class="pm-val" id="pd-lead">—</span>
                </div>
                <div class="pm-block">
                    <span class="info-title">Уровень успешности команды</span>
                    <span class="pm-grade" id="pd-grade">—</span>
                </div>
                <div class="pm-block">
                    <span class="info-title">Участники</span>
                    <div class="pm-members" id="pd-members">—</div>
                </div>
                <div class="pm-block">
                    <div class="pm-dates-head">
                        <span class="info-title">Сроки</span>
                        <button type="button" class="pm-dates-edit-btn" id="pd-dates-edit-btn">Изменить даты</button>
                    </div>
                    <span class="pm-val" id="pd-dates">—</span>
                    <div class="pm-dates-editor" id="pd-dates-editor" hidden>
                        <label class="project-date-field">
                            <span>Начало</span>
                            <input type="date" class="field-input" id="pd-start-date">
                        </label>
                        <label class="project-date-field">
                            <span>Окончание</span>
                            <input type="date" class="field-input" id="pd-end-date">
                        </label>
                        <div class="pm-dates-actions">
                            <button type="button" class="btn-primary" id="pd-dates-save-btn">Сохранить</button>
                            <button type="button" class="btn-secondary" id="pd-dates-cancel-btn">Отмена</button>
                        </div>
                        <div class="form-error" id="pd-dates-error" hidden></div>
                    </div>
                </div>
                <div class="pm-actions">
                    <button type="button" class="btn-primary" id="pd-confirm-btn" hidden>Подтвердить проект</button>
                    <button type="button" class="btn-danger-outline" id="pd-delete-btn">Удалить</button>
                </div>
            </div>

            <div class="project-modal-graph">
                <div class="cg-graph-shell cg-graph-compact" id="pd-graph-root">
                    <div class="cg-graph-container" style="height: 430px">
                        <div class="cg-graph-stats" data-cg-stats></div>
                        <div class="cg-graph-canvas" data-cg-canvas></div>
                        <div class="cg-graph-controls">
                            <button type="button" data-cg-zoom="in">+</button>
                            <button type="button" data-cg-zoom="out">−</button>
                            <button type="button" data-cg-zoom="fit">⌖</button>
                        </div>
                        <div class="cg-graph-tooltip" data-cg-tooltip hidden></div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<div class="modal-overlay" id="modal-create-department" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="title-create-dept">
        <div class="modal-header">
            <h2 id="title-create-dept" class="modal-title">Новый отдел</h2>
            <button type="button" class="modal-close" data-cg-close-modal aria-label="Закрыть">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/x.svg'); ?>" alt="Закрыть" width="28" height="28">
            </button>
        </div>

        <form id="form-create-department" class="modal-form">
            <label class="form-field">
                <span>Название отдела</span>
                <input type="text" name="name" class="field-input" placeholder="Например, Мобильная разработка" required>
            </label>
            <div class="form-field">
                <span>Руководитель</span>
                <div id="cd-head-select" class="cg-combo"></div>
                <span class="field-hint" id="cd-head-hint">Руководителем можно назначить только сотрудника без отдела.</span>
            </div>
            <div class="form-field">
                <span>Сотрудники отдела</span>
                <div id="cd-members-select" class="cg-combo"></div>
            </div>
            <div class="form-error" id="cd-error" hidden></div>
            <div class="modal-actions">
                <button type="button" class="btn-secondary" data-cg-close-modal>Отмена</button>
                <button type="submit" class="btn-primary" id="cd-submit-btn">Создать отдел</button>
            </div>
        </form>
    </div>
</div>

<div class="modal-overlay" id="modal-create-employee" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="title-create-emp">
        <div class="modal-header">
            <h2 id="title-create-emp" class="modal-title">Новый сотрудник</h2>
            <button type="button" class="modal-close" data-cg-close-modal aria-label="Закрыть">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/x.svg'); ?>" alt="Закрыть" width="28" height="28">
            </button>
        </div>

        <form id="form-create-employee" class="modal-form">
            <label class="form-field">
                <span>ФИО</span>
                <input type="text" name="name" class="field-input" placeholder="Иванов Иван" required>
            </label>
            <label class="form-field">
                <span>Электронная почта</span>
                <input type="email" name="email" class="field-input" placeholder="ivanov@cograph.local" required>
            </label>
            <label class="form-field">
                <span>Должность</span>
                <input type="text" name="position" class="field-input" placeholder="Разработчик" required>
            </label>
            <div class="form-field">
                <span>Отдел</span>
                <div id="ce-dept-select" class="cg-combo"></div>
            </div>
            <div class="form-error" id="ce-error" hidden></div>
            <div class="modal-actions">
                <button type="button" class="btn-secondary" data-cg-close-modal>Отмена</button>
                <button type="submit" class="btn-primary">Добавить</button>
            </div>
        </form>
    </div>
</div>

<div class="modal-overlay" id="modal-add-skill" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="title-add-skill">
        <div class="modal-header">
            <h2 id="title-add-skill" class="modal-title">Добавить навык</h2>
            <button type="button" class="modal-close" data-cg-close-modal aria-label="Закрыть">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/x.svg'); ?>" alt="Закрыть" width="28" height="28">
            </button>
        </div>
        <form id="form-add-skill" class="modal-form">
            <div class="form-field">
                <span>Навык</span>
                <div id="as-skill-select" class="cg-combo"></div>
                <span class="field-hint">Если навыка нет в справочнике, введите название и выберите «Создать навык».</span>
            </div>
            <label class="form-field">
                <span>Уровень владения: <strong id="as-level-val">3 — Средний</strong></span>
                <input type="range" name="level" id="as-level" min="1" max="5" step="1" value="3" class="range-input">
                <span class="range-labels"><span>1 — начальный</span><span>5 — экспертный</span></span>
            </label>
            <div class="form-error" id="as-error" hidden></div>
            <div class="modal-actions">
                <button type="button" class="btn-secondary" data-cg-close-modal>Отмена</button>
                <button type="submit" class="btn-primary">Назначить навык</button>
            </div>
        </form>
    </div>
</div>

<div class="modal-overlay" id="modal-auth" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="title-auth">
        <div class="modal-header">
            <h2 id="title-auth" class="modal-title">Вход и регистрация</h2>
            <button type="button" class="modal-close" data-cg-close-modal aria-label="Закрыть">
                <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/x.svg'); ?>" alt="Закрыть" width="28" height="28">
            </button>
        </div>

        <div class="auth-tabs">
            <button type="button" class="auth-tab active" data-auth-tab="login">Вход</button>
            <button type="button" class="auth-tab" data-auth-tab="register">Регистрация</button>
        </div>

        <form id="form-login" class="modal-form">
            <label class="form-field">
                <span>Email</span>
                <input type="email" name="email" class="field-input" placeholder="a.sokolov@cograph.local" required>
            </label>
            <label class="form-field">
                <span>Пароль</span>
                <input type="password" name="password" class="field-input" placeholder="••••••" required>
            </label>
            <div class="form-error" id="login-error" hidden></div>
            <div class="modal-actions">
                <button type="submit" class="btn-primary">Войти</button>
            </div>
        </form>

        <form id="form-register" class="modal-form" hidden>
            <label class="form-field">
                <span>ФИО</span>
                <input type="text" name="name" class="field-input" placeholder="Петров Пётр" required>
            </label>
            <label class="form-field">
                <span>Email</span>
                <input type="email" name="email" class="field-input" placeholder="petrov@cograph.local" required>
            </label>
            <label class="form-field">
                <span>Должность</span>
                <input type="text" name="position" class="field-input" placeholder="HR-аналитик" value="HR-аналитик">
            </label>
            <label class="form-field">
                <span>Пароль</span>
                <input type="password" name="password" class="field-input" placeholder="Минимум 6 символов" required minlength="6">
            </label>
            <div class="form-error" id="register-error" hidden></div>
            <div class="modal-actions">
                <button type="submit" class="btn-primary">Зарегистрироваться</button>
            </div>
        </form>
    </div>
</div>

<?php wp_footer(); ?>
</body>
</html>
