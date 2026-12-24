(function () {
  'use strict';

  const cfg = window.CoGraphConfig || {
    restUrl: '/wp-json/cograph-graph/v1/',
    nonce: '',
    accountUrl: '/account/',
    companyId: 1,
  };

  const STATUS_LABELS = {
    ACTIVE: 'В работе',
    PLANNED: 'Запланировано',
    COMPLETED: 'Завершено',
    CANCELLED: 'Отменено',
    NOT_ACTIVE: 'Неактивен',
  };
  const PROJECT_STATUS_OPTIONS = ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'NOT_ACTIVE'];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const parts = String(iso).slice(0, 10).split('-');
    return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : iso;
  }

  function statusPickerContentHtml(projectId, status) {
    const currentStatus = String(status || '');
    const currentLabel = STATUS_LABELS[currentStatus] || currentStatus;
    const options = PROJECT_STATUS_OPTIONS.map((code) => `
      <button type="button" role="option" aria-selected="${code === currentStatus ? 'true' : 'false'}"
        class="project-status-option${code === currentStatus ? ' is-current' : ''}"
        data-project-status-option data-project-status="${esc(code)}">
        <span>${esc(STATUS_LABELS[code] || code)}</span>
        ${code === currentStatus ? '<span aria-hidden="true">✓</span>' : ''}
      </button>`).join('');
    return `
      <button type="button" class="status-pill project-status-trigger status-${esc(currentStatus.toLowerCase())}"
        data-project-status-trigger aria-haspopup="listbox" aria-expanded="false"
        aria-label="Статус проекта: ${esc(currentLabel)}. Изменить статус" title="Изменить статус">
        <span>${esc(currentLabel)}</span>
        <span class="project-status-caret" aria-hidden="true">▾</span>
      </button>
      <div class="project-status-menu" role="listbox" aria-label="Выберите статус проекта" data-project-status-menu hidden>
        ${options}
      </div>`;
  }

  function closeAllStatusMenus() {
    document.querySelectorAll('[data-project-status-menu]').forEach((menu) => { menu.hidden = true; });
    document.querySelectorAll('[data-project-status-trigger]').forEach((trigger) => {
      trigger.setAttribute('aria-expanded', 'false');
    });
  }

  async function changeProjectStatus(projectId, nextStatus, picker) {
    const previousStatus = picker?.dataset.status || '';
    if (!projectId || !nextStatus) return;
    if (nextStatus === previousStatus) {
      closeAllStatusMenus();
      return;
    }
    const trigger = picker?.querySelector('[data-project-status-trigger]');
    if (trigger) {
      trigger.disabled = true;
      trigger.classList.add('is-busy');
      trigger.innerHTML = '<span>Сохранение…</span>';
    }
    closeAllStatusMenus();
    try {
      await api(`projects/${encodeURIComponent(projectId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      window.location.reload();
    } catch (err) {
      if (picker && previousStatus) {
        picker.dataset.status = previousStatus;
        picker.innerHTML = statusPickerContentHtml(projectId, previousStatus);
        const error = document.createElement('div');
        error.className = 'project-status-error';
        error.setAttribute('role', 'alert');
        error.textContent = `Не удалось изменить статус: ${err.message}`;
        picker.appendChild(error);
        picker.querySelector('[data-project-status-trigger]')?.focus();
      }
    }
  }

  async function api(path, options = {}) {
    const headers = Object.assign({ 'X-CoGraph-Nonce': cfg.nonce }, options.headers || {});
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(cfg.restUrl + path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Ошибка сервера (${res.status})`);
    }
    return data;
  }

  // Управление текущим пользователем (localStorage для демо-сессии)
  function getSavedUser() {
    try {
      return JSON.parse(localStorage.getItem('cograph_user') || 'null');
    } catch {
      return null;
    }
  }

  // ===== Переиспользуемый combobox с поиском и тегами =====
  const comboInstances = new Map();

  document.addEventListener('mousedown', (e) => {
    comboInstances.forEach((instance) => instance.handleOutside(e.target));
  });

  function createTagCombo(rootId, opts) {
    const root = document.getElementById(rootId);
    if (!root) return null;
    const multiple = Boolean(opts.multiple);
    let options = (opts.options || []).map((o) => ({
      value: String(o.value),
      label: o.label ?? String(o.value),
      sublabel: o.sublabel || '',
    }));
    let value = multiple
      ? Array.from(opts.value || []).map(String).filter((v) => v !== '')
      : (opts.value === undefined || opts.value === null || opts.value === '' ? '' : String(opts.value));
    let query = '';
    let open = false;
    let highlighted = 0;
    let creating = false;
    let entries = [];
    const arrowSrc = `${cfg.iconsUrl || '/wp-content/themes/cograph-theme/assets/icons/'}arr-down.svg`;

    root.classList.add('cg-combo');
    root.innerHTML = `
      <div class="cg-combo-input-wrap">
        <input type="text" class="field-input cg-combo-input" autocomplete="off" role="combobox" aria-expanded="false">
        <img class="cg-combo-arrow" src="${esc(arrowSrc)}" alt="" width="16" height="16">
      </div>
      <div class="cg-combo-tags"></div>
      <div class="cg-combo-dropdown" role="listbox" hidden></div>`;
    const input = root.querySelector('.cg-combo-input');
    const tagsEl = root.querySelector('.cg-combo-tags');
    const drop = root.querySelector('.cg-combo-dropdown');
    input.placeholder = opts.placeholder || 'Начните вводить для поиска';
    input.setAttribute('aria-label', opts.ariaLabel || opts.placeholder || 'Выбор из списка');

    const getValue = () => (multiple ? [...value] : value);
    const currentValues = () => (multiple ? value : (value ? [value] : []));
    const selectedOptions = () => currentValues().map((v) => (
      options.find((o) => o.value === v) || { value: v, label: v, sublabel: '' }
    ));
    const onChange = () => { if (opts.onChange) opts.onChange(getValue()); };

    function renderTags() {
      tagsEl.innerHTML = selectedOptions().map((o) => `
        <span class="cg-combo-tag">${esc(o.label)}
          <button type="button" data-combo-remove="${esc(o.value)}" aria-label="Убрать ${esc(o.label)}">×</button>
        </span>`).join('');
    }

    function renderDropdown() {
      root.classList.toggle('is-open', open);
      input.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) {
        drop.hidden = true;
        entries = [];
        return;
      }
      const q = query.trim().toLowerCase();
      const selected = currentValues();
      const available = options.filter((o) => !selected.includes(o.value));
      const filtered = available.filter((o) => (
        !q || o.label.toLowerCase().includes(q) || o.sublabel.toLowerCase().includes(q)
      ));
      const exact = options.some((o) => o.label.toLowerCase() === q);
      entries = [...filtered];
      if (opts.allowCreate && q && !exact) {
        entries.push({ value: '__create__', label: `Создать навык «${query.trim()}»`, sublabel: '', isCreate: true });
      }
      if (highlighted >= entries.length) highlighted = Math.max(0, entries.length - 1);
      drop.innerHTML = entries.length
        ? entries.map((o, index) => `
          <button type="button" class="cg-combo-option${index === highlighted ? ' is-active' : ''}${o.isCreate ? ' is-create' : ''}"
            data-combo-index="${index}" role="option" ${creating && o.isCreate ? 'disabled' : ''}>
            <span>${creating && o.isCreate ? 'Создание...' : esc(o.label)}</span>
            ${o.sublabel ? `<small>${esc(o.sublabel)}</small>` : ''}
          </button>`).join('')
        : `<div class="cg-combo-empty">${esc(opts.emptyText || 'Ничего не найдено')}</div>`;
      drop.hidden = false;
    }

    function render() {
      renderTags();
      renderDropdown();
    }

    async function createOption() {
      if (!opts.allowCreate || creating || !query.trim()) return;
      creating = true;
      renderDropdown();
      try {
        const created = await opts.onCreate(query.trim());
        if (created && created.value !== undefined) {
          const newOption = {
            value: String(created.value),
            label: created.label ?? String(created.value),
            sublabel: created.sublabel || '',
          };
          if (!options.some((o) => o.value === newOption.value)) options.push(newOption);
          if (multiple) {
            if (!value.includes(newOption.value)) value.push(newOption.value);
          } else {
            value = newOption.value;
          }
        }
        query = '';
        input.value = '';
        open = false;
        onChange();
      } catch (err) {
        if (opts.onError) opts.onError(err);
      } finally {
        creating = false;
        render();
      }
    }

    function choose(option) {
      if (!option || creating) return;
      if (option.isCreate) {
        createOption();
        return;
      }
      if (multiple) {
        if (!value.includes(option.value)) value.push(option.value);
      } else {
        value = option.value;
      }
      query = '';
      input.value = '';
      open = false;
      render();
      onChange();
    }

    function close() {
      if (!open && !query) return;
      open = false;
      query = '';
      input.value = '';
      renderDropdown();
    }

    root.onclick = (e) => {
      const removeBtn = e.target.closest('[data-combo-remove]');
      if (removeBtn) {
        e.preventDefault();
        const removeValue = removeBtn.dataset.comboRemove;
        value = multiple ? value.filter((v) => v !== removeValue) : '';
        render();
        onChange();
        input.focus();
        return;
      }
      const optionBtn = e.target.closest('[data-combo-index]');
      if (optionBtn) choose(entries[Number(optionBtn.dataset.comboIndex)]);
    };
    drop.addEventListener('mousedown', (e) => e.preventDefault());
    root.onfocusout = (e) => {
      if (!root.contains(e.relatedTarget)) close();
    };
    input.addEventListener('focus', () => {
      open = true;
      query = '';
      input.value = '';
      highlighted = 0;
      renderDropdown();
    });
    input.addEventListener('input', () => {
      query = input.value;
      open = true;
      highlighted = 0;
      renderDropdown();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!open) {
          open = true;
          highlighted = 0;
          renderDropdown();
        } else if (entries.length) {
          highlighted = (highlighted + 1) % entries.length;
          renderDropdown();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (entries.length) {
          highlighted = (highlighted - 1 + entries.length) % entries.length;
          renderDropdown();
        }
      } else if (e.key === 'Enter') {
        if (open && entries[highlighted]) {
          e.preventDefault();
          choose(entries[highlighted]);
        }
      } else if (e.key === 'Escape') {
        close();
      } else if (e.key === 'Backspace' && !input.value && multiple && value.length) {
        value = value.slice(0, -1);
        render();
        onChange();
      }
    });

    const instance = {
      getValue,
      setValue(nextValue) {
        value = multiple
          ? Array.from(nextValue || []).map(String).filter((v) => v !== '')
          : (nextValue === undefined || nextValue === null ? '' : String(nextValue));
        render();
      },
      setOptions(nextOptions) {
        options = (nextOptions || []).map((o) => ({
          value: String(o.value),
          label: o.label ?? String(o.value),
          sublabel: o.sublabel || '',
        }));
        render();
      },
      handleOutside(target) {
        if (open && !root.contains(target)) close();
      },
    };
    comboInstances.set(rootId, instance);
    render();
    return instance;
  }

  function refreshAuthButton() {
    const btn = document.getElementById('cg-auth-btn');
    const lbl = document.getElementById('cg-auth-label');
    if (!btn || !lbl) return;
    const u = getSavedUser();
    if (u && u.id) {
      lbl.textContent = u.name.split(' ')[0] || 'Профиль';
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const sep = cfg.accountUrl.includes('?') ? '&' : '?';
        window.location.href = `${cfg.accountUrl}${sep}id=${encodeURIComponent(u.id)}`;
      };
    } else {
      lbl.textContent = 'Вход';
      btn.onclick = null;
    }
  }
  function applyAuthState() {
    const saved = getSavedUser();
    document.body.classList.toggle('cg-guest', !(saved && saved.id));
    refreshAuthButton();
  }
  applyAuthState();

  // Модальные окна
  function setAuthTab(mode) {
    document.querySelectorAll('[data-auth-tab]').forEach((t) => {
      t.classList.toggle('active', t.dataset.authTab === mode);
    });
    const login = document.getElementById('form-login');
    const register = document.getElementById('form-register');
    if (login) login.hidden = mode !== 'login';
    if (register) register.hidden = mode !== 'register';
  }

  function openModal(id, options = {}) {
    const el = document.getElementById('modal-' + id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    if (id === 'auth') setAuthTab(options.mode || 'login');
    if (id === 'create-project') populateProjectForm();
    if (id === 'create-department') populateDepartmentForm(options.editId || null);
    if (id === 'create-employee') populateEmployeeForm();
    if (id === 'add-skill') populateAddSkillForm(options.userId || null);
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => { m.hidden = true; });
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const editDeptBtn = e.target.closest('[data-edit-dept]');
    if (editDeptBtn) {
      openModal('create-department', { editId: editDeptBtn.dataset.editDept });
      return;
    }
    const opener = e.target.closest('[data-cg-open-modal]');
    if (opener) {
      const m = opener.dataset.cgOpenModal;
      if (m === 'auth' && getSavedUser()?.id) return;
      if (m !== 'auth' && !getSavedUser()?.id) {
        openModal('auth', { mode: 'login' });
        return;
      }
      openModal(m, {
        mode: opener.dataset.authMode || 'login',
        userId: opener.dataset.userId || null,
      });
      return;
    }
    if (e.target.closest('[data-cg-close-modal]')) {
      closeAllModals();
      return;
    }
    if (e.target.classList && e.target.classList.contains('modal-overlay')) {
      closeAllModals();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (document.querySelector('[data-project-status-menu]:not([hidden])')) {
        closeAllStatusMenus();
        return;
      }
      closeAllModals();
    }
  });

  // Загрузка справочников в модалки
  let activeSkillUserId = null;
  const SKILL_LEVEL_LABELS = {
    1: 'Начальный',
    2: 'Базовый',
    3: 'Средний',
    4: 'Продвинутый',
    5: 'Экспертный',
  };

  function userComboOptions(users) {
    return users.map((u) => ({
      value: String(u.id),
      label: u.name,
      sublabel: [u.position, u.department].filter(Boolean).join(' · '),
    }));
  }

  async function populateProjectForm() {
    try {
      const [users, skills] = await Promise.all([api('users'), api('skills')]);
      const userOpts = userComboOptions(users);
      const initialLead = userOpts[0]?.value || '';
      createTagCombo('cp-lead-select', {
        options: userOpts,
        value: initialLead,
        placeholder: 'Начните вводить ФИО руководителя',
        emptyText: 'Сотрудники не найдены',
        ariaLabel: 'Руководитель проекта',
        onChange: (val) => {
          const mand = comboInstances.get('cp-mandatory-select');
          if (!mand) return;
          mand.setOptions(userOpts.filter((o) => o.value !== String(val)));
          const current = mand.getValue();
          if (Array.isArray(current) && current.includes(String(val))) {
            mand.setValue(current.filter((v) => v !== String(val)));
          }
        },
      });
      createTagCombo('cp-mandatory-select', {
        options: userOpts.filter((o) => o.value !== initialLead),
        value: [],
        multiple: true,
        placeholder: 'Начните вводить имя сотрудника',
        emptyText: 'Сотрудники не найдены',
        ariaLabel: 'Обязательные сотрудники проекта',
      });
      createTagCombo('cp-skills-select', {
        options: skills.map((s) => ({ value: String(s.id), label: s.name })),
        value: [],
        multiple: true,
        allowCreate: true,
        placeholder: 'Начните вводить название навыка',
        emptyText: 'Навыки не найдены',
        ariaLabel: 'Необходимые навыки проекта',
        onCreate: async (name) => {
          const created = await api('skills', {
            method: 'POST',
            body: JSON.stringify({ name }),
          });
          return { value: String(created.id), label: created.name };
        },
        onError: (err) => {
          const errEl = document.getElementById('cp-error');
          if (errEl) {
            errEl.textContent = err.message;
            errEl.hidden = false;
          }
        },
      });
    } catch (err) {
      console.error('Ошибка загрузки справочников:', err);
    }
  }

  async function populateDepartmentForm(editId = null) {
    try {
      const [users, departments] = await Promise.all([api('users'), api('departments')]);
      const form = document.getElementById('form-create-department');
      const editDept = editId
        ? departments.find((d) => Number(d.id) === Number(editId))
        : null;
      if (editId && !editDept) {
        throw new Error('Отдел не найден');
      }
      const headUsers = users.filter((u) => {
        if (editDept) {
          return Number(u.departmentId) === Number(editDept.id)
            || Number(u.id) === Number(editDept.headId);
        }
        return !u.departmentId;
      });
      const headOpts = userComboOptions(headUsers);
      const allOpts = userComboOptions(users);
      const selectedHead = editDept
        ? String(editDept.headId || '')
        : (headOpts[0]?.value || '');
      const selectedMembers = editDept
        ? (editDept.employers || [])
          .filter((emp) => !emp.isHead && Number(emp.id) !== Number(editDept.headId))
          .map((emp) => String(emp.id))
        : [];

      if (editDept) {
        form.dataset.editId = String(editDept.id);
        form.name.value = editDept.name || '';
        document.getElementById('title-create-dept').textContent = 'Редактировать отдел';
        document.getElementById('cd-submit-btn').textContent = 'Сохранить изменения';
        document.getElementById('cd-head-hint').textContent =
          'Руководителем можно назначить сотрудника этого отдела или сотрудника без отдела.';
      } else {
        form.dataset.editId = '';
        form.reset();
        document.getElementById('title-create-dept').textContent = 'Новый отдел';
        document.getElementById('cd-submit-btn').textContent = 'Создать отдел';
        document.getElementById('cd-head-hint').textContent =
          'Руководителем можно назначить только сотрудника без отдела.';
      }

      createTagCombo('cd-head-select', {
        options: headOpts,
        value: selectedHead,
        placeholder: 'Начните вводить ФИО руководителя',
        emptyText: editDept ? 'В отделе нет подходящих сотрудников' : 'Нет сотрудников без отдела',
        ariaLabel: 'Руководитель отдела',
        onChange: (val) => {
          const members = comboInstances.get('cd-members-select');
          if (!members) return;
          members.setOptions(allOpts.filter((o) => o.value !== String(val)));
          const current = members.getValue();
          if (Array.isArray(current) && current.includes(String(val))) {
            members.setValue(current.filter((v) => v !== String(val)));
          }
        },
      });
      createTagCombo('cd-members-select', {
        options: allOpts.filter((o) => o.value !== String(selectedHead)),
        value: selectedMembers,
        multiple: true,
        placeholder: 'Начните вводить имя сотрудника',
        emptyText: 'Сотрудники не найдены',
        ariaLabel: 'Сотрудники отдела',
      });
    } catch (err) {
      console.error(err);
    }
  }

  async function populateEmployeeForm() {
    try {
      const depts = await api('departments');
      createTagCombo('ce-dept-select', {
        options: depts.map((d) => ({
          value: String(d.id),
          label: d.name,
          sublabel: d.headName ? `Руководитель: ${d.headName}` : '',
        })),
        value: '',
        placeholder: 'Начните вводить название отдела',
        emptyText: 'Отделы не найдены',
        ariaLabel: 'Отдел сотрудника',
      });
    } catch (err) {
      console.error(err);
    }
  }

  function updateAddSkillLevelLabel() {
    const levelEl = document.getElementById('as-level');
    const labelEl = document.getElementById('as-level-val');
    if (!levelEl || !labelEl) return;
    const level = Number(levelEl.value);
    labelEl.textContent = `${level} — ${SKILL_LEVEL_LABELS[level] || ''}`;
  }

  async function populateAddSkillForm(userId) {
    try {
      activeSkillUserId = Number(userId) || null;
      const form = document.getElementById('form-add-skill');
      if (form) {
        form.reset();
        form.level.value = '3';
        updateAddSkillLevelLabel();
      }
      const errEl = document.getElementById('as-error');
      if (errEl) errEl.hidden = true;
      const skills = await api('skills');
      createTagCombo('as-skill-select', {
        options: skills.map((s) => ({ value: String(s.id), label: s.name })),
        value: '',
        allowCreate: true,
        placeholder: 'Начните вводить название навыка',
        emptyText: 'Навыки не найдены',
        ariaLabel: 'Навык сотрудника',
        onCreate: async (name) => {
          const created = await api('skills', {
            method: 'POST',
            body: JSON.stringify({ name }),
          });
          return { value: String(created.id), label: created.name };
        },
        onError: (err) => {
          if (errEl) {
            errEl.textContent = err.message;
            errEl.hidden = false;
          }
        },
      });
    } catch (err) {
      console.error(err);
    }
  }

  // Ползунок новых связей
  const rangeEl = document.getElementById('cp-new-pct');
  const rangeVal = document.getElementById('cp-new-pct-val');
  if (rangeEl && rangeVal) {
    rangeEl.addEventListener('input', () => {
      rangeVal.textContent = `${rangeEl.value}%`;
    });
  }

  const skillLevelEl = document.getElementById('as-level');
  if (skillLevelEl) {
    skillLevelEl.addEventListener('input', updateAddSkillLevelLabel);
  }

  function collectProjectPayload(form) {
    const comboValue = (id, fallback) => {
      const combo = comboInstances.get(id);
      if (combo) return combo.getValue();
      return fallback;
    };
    const leadId = Number(comboValue('cp-lead-select', 0));
    const mandatoryIds = Array.from(comboValue('cp-mandatory-select', []))
      .map(Number)
      .filter((id) => id && id !== leadId);
    const requiredSkills = Array.from(comboValue('cp-skills-select', []))
      .map((sid) => ({ skillId: Number(sid), minLevel: 3 }));
    return {
      companyId: cfg.companyId,
      name: form.name.value.trim(),
      leadId,
      teamSizeMin: form.teamSizeMin.value === '' ? 3 : Number(form.teamSizeMin.value),
      teamSizeMax: form.teamSizeMax.value === '' ? 5 : Number(form.teamSizeMax.value),
      newConnectionsPct: form.newConnectionsPct.value === '' ? 35 : Number(form.newConnectionsPct.value),
      mandatoryIds,
      requiredSkills,
    };
  }

  function validateProjectForm(form) {
    if (!form.name.value.trim()) return 'Укажите название проекта';
    const leadId = Number(comboInstances.get('cp-lead-select')?.getValue());
    if (!leadId) return 'Выберите руководителя проекта';
    if (form.teamSizeMin.value === '' || form.teamSizeMax.value === '') {
      return 'Укажите минимальный и максимальный размер команды';
    }
    const min = Number(form.teamSizeMin.value);
    const max = Number(form.teamSizeMax.value);
    if (!Number.isInteger(min) || !Number.isInteger(max)
      || min < 0 || max < 0 || min > 99 || max > 99 || max < min) {
      return 'Размер команды должен быть целым числом от 0 до 99, максимум не меньше минимума';
    }
    const mandatory = comboInstances.get('cp-mandatory-select')?.getValue() || [];
    if (1 + mandatory.length > Math.max(1, max)) {
      return 'Максимальный размер команды меньше количества обязательных участников';
    }
    return '';
  }

  // Предпросмотр подбора команды (алгоритм из cograph-graph)
  const previewBtn = document.getElementById('cp-preview-btn');
  const createProjForm = document.getElementById('form-create-project');
  if (previewBtn && createProjForm) {
    previewBtn.addEventListener('click', async () => {
      const errEl = document.getElementById('cp-error');
      const box = document.getElementById('cp-recommend-box');
      const body = document.getElementById('cp-recommend-body');
      errEl.hidden = true;
      const validation = validateProjectForm(createProjForm);
      if (validation) {
        errEl.textContent = validation;
        errEl.hidden = false;
        return;
      }
      try {
        const rec = await api('recommend-team', {
          method: 'POST',
          body: JSON.stringify(collectProjectPayload(createProjForm)),
        });
        body.innerHTML =
          `<div>Уровень команды: <strong class="grade-color-${esc(rec.gradeColor)}">${esc(rec.teamGrade)} / 10</strong> · Новых связей: <strong>${esc(rec.actualNewConnectPct)}%</strong></div>` +
          `<div style="margin-top:6px">${rec.members.map((m) => `<span class="pm-member-link" style="display:inline-block;margin:2px">${esc(m.name)}${m.isLead ? ' ★' : ''}</span>`).join('')}</div>`;
        box.hidden = false;
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });

    createProjForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('cp-error');
      errEl.hidden = true;
      const validation = validateProjectForm(createProjForm);
      if (validation) {
        errEl.textContent = validation;
        errEl.hidden = false;
        return;
      }
      try {
        await api('projects', {
          method: 'POST',
          body: JSON.stringify(collectProjectPayload(createProjForm)),
        });
        closeAllModals();
        createProjForm.reset();
        if (window.CoGraphRenderer) window.CoGraphRenderer.reloadAll();
        if (document.getElementById('projects-list')) window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  // Создание отдела
  const createDeptForm = document.getElementById('form-create-department');
  if (createDeptForm) {
    createDeptForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('cd-error');
      errEl.hidden = true;
      const headId = Number(comboInstances.get('cd-head-select')?.getValue());
      const employersIds = (comboInstances.get('cd-members-select')?.getValue() || [])
        .map(Number)
        .filter((id) => id && id !== headId);
      const name = createDeptForm.name.value.trim();
      if (!name || !headId) {
        errEl.textContent = 'Укажите название отдела и руководителя';
        errEl.hidden = false;
        return;
      }
      try {
        const editId = createDeptForm.dataset.editId;
        const path = editId ? `departments/${encodeURIComponent(editId)}` : 'departments';
        await api(path, {
          method: editId ? 'PUT' : 'POST',
          body: JSON.stringify({ name, headId, employersIds }),
        });
        closeAllModals();
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  // Создание сотрудника
  const createEmpForm = document.getElementById('form-create-employee');
  if (createEmpForm) {
    createEmpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('ce-error');
      errEl.hidden = true;
      try {
        const departmentId = comboInstances.get('ce-dept-select')?.getValue() || '';
        await api('users', {
          method: 'POST',
          body: JSON.stringify({
            companyId: cfg.companyId,
            name: createEmpForm.name.value.trim(),
            email: createEmpForm.email.value.trim(),
            position: createEmpForm.position.value.trim(),
            departmentId: departmentId ? Number(departmentId) : null,
          }),
        });
        closeAllModals();
        createEmpForm.reset();
        if (window.CoGraphRenderer) window.CoGraphRenderer.reloadAll();
        if (document.getElementById('departments-list')) window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  // Назначение навыка сотруднику с уровнем владения
  const addSkillForm = document.getElementById('form-add-skill');
  if (addSkillForm) {
    addSkillForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('as-error');
      errEl.hidden = true;
      const skillId = comboInstances.get('as-skill-select')?.getValue();
      const level = Number(addSkillForm.level.value);
      if (!skillId) {
        errEl.textContent = 'Выберите навык или создайте новый';
        errEl.hidden = false;
        return;
      }
      if (!activeSkillUserId) {
        errEl.textContent = 'Не удалось определить сотрудника';
        errEl.hidden = false;
        return;
      }
      try {
        await api(`users/${activeSkillUserId}/skills/${encodeURIComponent(skillId)}`, {
          method: 'PUT',
          body: JSON.stringify({ level }),
        });
        closeAllModals();
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  // Вход / Регистрация
  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      setAuthTab(tab.dataset.authTab);
    });
  });

  const loginForm = document.getElementById('form-login');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('login-error');
      errEl.hidden = true;
      try {
        const user = await api('auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: loginForm.email.value.trim(), password: loginForm.password.value }),
        });
        localStorage.setItem('cograph_user', JSON.stringify(user));
        applyAuthState();
        closeAllModals();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  const regForm = document.getElementById('form-register');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('register-error');
      errEl.hidden = true;
      try {
        const user = await api('auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: regForm.name.value.trim(),
            email: regForm.email.value.trim(),
            position: regForm.position.value.trim(),
            password: regForm.password.value,
          }),
        });
        localStorage.setItem('cograph_user', JSON.stringify(user));
        applyAuthState();
        closeAllModals();
        const sep = cfg.accountUrl.includes('?') ? '&' : '?';
        window.location.href = `${cfg.accountUrl}${sep}id=${encodeURIComponent(user.id)}`;
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  // Просмотр проекта и живой граф команды в модалке
  let activeProjectId = null;
  let activeProjectStartDate = '';
  let activeProjectEndDate = '';
  async function openProjectModal(projectId) {
    activeProjectId = projectId;
    const datesEditor = document.getElementById('pd-dates-editor');
    const datesEditBtn = document.getElementById('pd-dates-edit-btn');
    const datesError = document.getElementById('pd-dates-error');
    if (datesEditor) datesEditor.hidden = true;
    if (datesEditBtn) datesEditBtn.hidden = false;
    if (datesError) datesError.hidden = true;
    openModal('project-detail');
    try {
      const data = await api(`projects/${encodeURIComponent(projectId)}/graph`);
      const p = data.project;
      document.getElementById('pd-title').textContent = p.name;
      const statusPicker = document.getElementById('pd-status-picker');
      if (statusPicker) {
        statusPicker.dataset.statusProjectId = String(projectId);
        statusPicker.dataset.status = p.status;
        statusPicker.innerHTML = statusPickerContentHtml(projectId, p.status);
      }
      document.getElementById('pd-lead').textContent = p.leadName;
      const gr = document.getElementById('pd-grade');
      gr.textContent = `${p.teamGrade} / 10`;
      gr.className = `pm-grade grade-color-${p.gradeColor}`;
      activeProjectStartDate = p.startDate || '';
      activeProjectEndDate = p.endDate || '';
      document.getElementById('pd-dates').textContent = `${formatDate(p.startDate)} – ${formatDate(p.endDate)}`;
      document.getElementById('pd-members').innerHTML = (data.nodes || []).map((n) => {
        const sep = cfg.accountUrl.includes('?') ? '&' : '?';
        return `<a class="pm-member-link" href="${esc(cfg.accountUrl + sep + 'id=' + n.userId)}">${esc(n.label)}</a>`;
      }).join('');

      const confirmBtn = document.getElementById('pd-confirm-btn');
      confirmBtn.hidden = p.status !== 'PLANNED';

      const graphRoot = document.getElementById('pd-graph-root');
      if (window.CoGraphRenderer && graphRoot) {
        setTimeout(() => window.CoGraphRenderer.mountProject(graphRoot, projectId), 60);
      }
    } catch (err) {
      document.getElementById('pd-title').textContent = 'Ошибка: ' + err.message;
    }
  }

  document.addEventListener('click', (e) => {
    const statusTrigger = e.target.closest('[data-project-status-trigger]');
    if (statusTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const picker = statusTrigger.closest('[data-project-status-picker]');
      const menu = picker?.querySelector('[data-project-status-menu]');
      const shouldOpen = menu?.hidden;
      closeAllStatusMenus();
      if (menu && shouldOpen) {
        menu.hidden = false;
        statusTrigger.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    const statusOption = e.target.closest('[data-project-status-option]');
    if (statusOption) {
      e.preventDefault();
      e.stopPropagation();
      const picker = statusOption.closest('[data-project-status-picker]');
      if (picker) {
        changeProjectStatus(
          picker.dataset.statusProjectId,
          statusOption.dataset.projectStatus,
          picker
        );
      }
      return;
    }
    if (!e.target.closest('[data-project-status-picker]')) closeAllStatusMenus();
  });

  document.addEventListener('click', (e) => {
    const card = e.target.closest('[data-project-id]');
    if (card && !e.target.closest('a') && !e.target.closest('[data-project-status-picker]')) {
      openProjectModal(card.dataset.projectId);
    }
  });

  const pdConfirm = document.getElementById('pd-confirm-btn');
  if (pdConfirm) {
    pdConfirm.addEventListener('click', async () => {
      if (!activeProjectId) return;
      await api(`projects/${activeProjectId}/confirm`, { method: 'POST' });
      window.location.reload();
    });
  }

  const pdDelete = document.getElementById('pd-delete-btn');
  if (pdDelete) {
    pdDelete.addEventListener('click', async () => {
      if (!activeProjectId || !window.confirm('Удалить проект из базы данных?')) return;
      await api(`projects/${activeProjectId}`, { method: 'DELETE' });
      window.location.reload();
    });
  }

  const pdDatesEdit = document.getElementById('pd-dates-edit-btn');
  const pdDatesEditor = document.getElementById('pd-dates-editor');
  const pdDatesSave = document.getElementById('pd-dates-save-btn');
  const pdDatesCancel = document.getElementById('pd-dates-cancel-btn');
  const pdDatesError = document.getElementById('pd-dates-error');
  const pdStartInput = document.getElementById('pd-start-date');
  const pdEndInput = document.getElementById('pd-end-date');
  if (pdDatesEdit && pdDatesEditor && pdDatesSave && pdDatesCancel && pdStartInput && pdEndInput && pdDatesError) {
    pdDatesEdit.addEventListener('click', () => {
      pdStartInput.value = activeProjectStartDate ? String(activeProjectStartDate).slice(0, 10) : '';
      pdEndInput.value = activeProjectEndDate ? String(activeProjectEndDate).slice(0, 10) : '';
      pdDatesError.hidden = true;
      pdDatesEditor.hidden = false;
      pdDatesEdit.hidden = true;
    });
    pdDatesCancel.addEventListener('click', () => {
      pdDatesEditor.hidden = true;
      pdDatesError.hidden = true;
      pdDatesEdit.hidden = false;
    });
    pdDatesSave.addEventListener('click', async () => {
      if (!activeProjectId) return;
      pdDatesError.hidden = true;
      if (pdStartInput.value && pdEndInput.value && pdEndInput.value < pdStartInput.value) {
        pdDatesError.textContent = 'Дата окончания не может быть раньше даты начала';
        pdDatesError.hidden = false;
        return;
      }
      pdDatesSave.disabled = true;
      pdDatesCancel.disabled = true;
      const originalLabel = pdDatesSave.textContent;
      pdDatesSave.textContent = 'Сохранение…';
      try {
        await api(`projects/${encodeURIComponent(activeProjectId)}/dates`, {
          method: 'PATCH',
          body: JSON.stringify({
            startDate: pdStartInput.value || null,
            endDate: pdEndInput.value || null,
          }),
        });
        window.location.reload();
      } catch (err) {
        pdDatesError.textContent = err.message;
        pdDatesError.hidden = false;
        pdDatesSave.disabled = false;
        pdDatesCancel.disabled = false;
        pdDatesSave.textContent = originalLabel;
      }
    });
  }

  // Поиск и сортировка на странице истории проектов
  const projSearch = document.getElementById('projects-search');
  const projSort = document.getElementById('projects-sort');
  const projList = document.getElementById('projects-list');
  if (projList && (projSearch || projSort)) {
    let abort = null;
    const refreshProjects = async () => {
      if (abort) abort.abort();
      abort = new AbortController();
      const qs = new URLSearchParams({
        q: projSearch?.value.trim() || '',
        sort: projSort?.value || 'newest',
      });
      try {
        const rows = await api(`projects?${qs.toString()}`, { signal: abort.signal });
        if (!rows.length) {
          projList.innerHTML = '<div class="empty-card">Проекты не найдены</div>';
          return;
        }
        projList.innerHTML = rows.map((p) => `
          <article class="project-card" data-project-id="${p.id}">
            <div class="project-card-top">
              <span class="project-card-title">${esc(p.name)}</span>
              <div class="project-card-right">
                <div class="project-status-picker" data-project-status-picker data-status-project-id="${esc(p.id)}" data-status="${esc(p.status)}">
                  ${statusPickerContentHtml(p.id, p.status)}
                </div>
                <img class="icon-menu" src="${esc(cfg.iconsUrl)}menu.svg" alt="Открыть" width="22" height="22">
              </div>
            </div>
            <div class="project-card-bottom">
              <div class="info-cell info-lead"><span class="info-title">Руководитель</span><span class="info-value">${esc(p.leadName)}</span></div>
              <div class="info-cell"><span class="info-title">Размер команды</span><span class="info-value">${esc(p.teamSize)}</span></div>
              <div class="info-cell"><span class="info-title">Уровень команды</span><span class="info-value grade-num grade-color-${esc(p.gradeColor)}">${esc(p.teamGrade)}</span></div>
              <div class="info-cell"><span class="info-title">Дата начала – завершения</span><span class="info-value">${esc(formatDate(p.startDate))} – ${esc(formatDate(p.endDate))}</span></div>
            </div>
          </article>`).join('');
      } catch (err) {
        if (err.name !== 'AbortError') console.error(err);
      }
    };
    if (projSearch) {
      let t = null;
      projSearch.addEventListener('input', () => { clearTimeout(t); t = setTimeout(refreshProjects, 240); });
    }
    if (projSort) projSort.addEventListener('change', refreshProjects);
  }

  // Аккордеон и поиск отделов
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-edit-dept]')) return;
    const toggle = e.target.closest('[data-toggle-dept]');
    if (!toggle) return;
    const card = toggle.closest('.department-card');
    const body = card.querySelector('.dept-employers');
    const isOpen = !body.hidden;
    body.hidden = isOpen;
    card.classList.toggle('is-open', !isOpen);
  });

  const deptSearch = document.getElementById('departments-search');
  if (deptSearch) {
    deptSearch.addEventListener('input', () => {
      const q = deptSearch.value.trim().toLowerCase();
      document.querySelectorAll('.department-card').forEach((card) => {
        const hay = card.dataset.deptSearch || '';
        card.hidden = q !== '' && !hay.includes(q);
      });
    });
  }

  // Редактирование профиля сотрудника
  const editToggle = document.getElementById('acc-edit-toggle');
  if (editToggle) {
    const infoBox = editToggle.closest('[data-user-id]');
    const uid = infoBox.dataset.userId;
    const nameDisp = document.getElementById('acc-name-display');
    const nameInp = document.getElementById('acc-name-input');
    const emailDisp = document.getElementById('acc-email-display');
    const emailInp = document.getElementById('acc-email-input');
    const saveRow = document.getElementById('acc-save-row');
    const saveErr = document.getElementById('acc-save-error');

    const setEdit = (on) => {
      nameDisp.hidden = on;
      emailDisp.hidden = on;
      nameInp.hidden = !on;
      emailInp.hidden = !on;
      saveRow.hidden = !on;
      saveErr.hidden = true;
    };

    editToggle.addEventListener('click', () => setEdit(nameInp.hidden));
    document.getElementById('acc-cancel-btn').addEventListener('click', () => setEdit(false));
    document.getElementById('acc-save-btn').addEventListener('click', async () => {
      try {
        const upd = await api(`users/${uid}`, {
          method: 'PUT',
          body: JSON.stringify({ name: nameInp.value.trim(), email: emailInp.value.trim() }),
        });
        nameDisp.textContent = upd.name;
        emailDisp.textContent = upd.email;
        setEdit(false);
      } catch (err) {
        saveErr.textContent = err.message;
        saveErr.hidden = false;
      }
    });
  }
})();
