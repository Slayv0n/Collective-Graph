</main>

<!-- Модальное окно: Новый проект с алгоритмом подбора команды -->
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
                    <label class="form-field">
                        <span>Руководитель</span>
                        <select name="leadId" class="field-input" id="cp-lead-select" required></select>
                    </label>
                    <div class="form-field">
                        <span>Размер команды</span>
                        <div class="inline-2">
                            <input type="number" name="teamSizeMin" class="field-input" value="3" min="2" max="15" placeholder="От">
                            <input type="number" name="teamSizeMax" class="field-input" value="5" min="2" max="15" placeholder="До">
                        </div>
                    </div>
                    <label class="form-field">
                        <span>Необходимые навыки</span>
                        <select name="requiredSkills" class="field-input field-multi" id="cp-skills-select" multiple size="4"></select>
                    </label>
                </div>

                <div class="form-col">
                    <label class="form-field">
                        <span>Обязательные сотрудники</span>
                        <select name="mandatoryIds" class="field-input field-multi" id="cp-mandatory-select" multiple size="4"></select>
                    </label>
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
                    <span class="status-pill" id="pd-status">—</span>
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
                    <span class="info-title">Сроки</span>
                    <span class="pm-val" id="pd-dates">—</span>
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

<!-- Модальное окно: Новый отдел -->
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
            <label class="form-field">
                <span>Руководитель</span>
                <select name="headId" id="cd-head-select" class="field-input" required></select>
            </label>
            <label class="form-field">
                <span>Сотрудники (удерживайте Ctrl/⌘ для выбора нескольких)</span>
                <select name="employersIds" id="cd-members-select" class="field-input field-multi" multiple size="5"></select>
            </label>
            <div class="form-error" id="cd-error" hidden></div>
            <div class="modal-actions">
                <button type="button" class="btn-secondary" data-cg-close-modal>Отмена</button>
                <button type="submit" class="btn-primary">Создать отдел</button>
            </div>
        </form>
    </div>
</div>

<!-- Модальное окно: Новый сотрудник -->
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
            <label class="form-field">
                <span>Отдел</span>
                <select name="departmentId" id="ce-dept-select" class="field-input">
                    <option value="">Без отдела</option>
                </select>
            </label>
            <div class="form-error" id="ce-error" hidden></div>
            <div class="modal-actions">
                <button type="button" class="btn-secondary" data-cg-close-modal>Отмена</button>
                <button type="submit" class="btn-primary">Добавить</button>
            </div>
        </form>
    </div>
</div>

<!-- Модальное окно: Вход / Регистрация -->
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
