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
  refreshAuthButton();

  // Модальные окна
  function openModal(id) {
    const el = document.getElementById('modal-' + id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    if (id === 'create-project') populateProjectForm();
    if (id === 'create-department') populateDepartmentForm();
    if (id === 'create-employee') populateEmployeeForm();
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => { m.hidden = true; });
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-cg-open-modal]');
    if (opener) {
      const m = opener.dataset.cgOpenModal;
      if (m === 'auth' && getSavedUser()?.id) return;
      openModal(m);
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
    if (e.key === 'Escape') closeAllModals();
  });

  // Загрузка справочников в модалки
  async function populateProjectForm() {
    try {
      const [users, skills] = await Promise.all([api('users'), api('skills')]);
      const leadSel = document.getElementById('cp-lead-select');
      const mandSel = document.getElementById('cp-mandatory-select');
      const skillSel = document.getElementById('cp-skills-select');
      if (leadSel) {
        leadSel.innerHTML = users.map((u) => `<option value="${u.id}">${esc(u.name)} — ${esc(u.position || '')}</option>`).join('');
      }
      if (mandSel) {
        mandSel.innerHTML = users.map((u) => `<option value="${u.id}">${esc(u.name)} (${esc(u.department || 'без отдела')})</option>`).join('');
      }
      if (skillSel) {
        skillSel.innerHTML = skills.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
      }
    } catch (err) {
      console.error('Ошибка загрузки справочников:', err);
    }
  }

  async function populateDepartmentForm() {
    try {
      const users = await api('users');
      const headSel = document.getElementById('cd-head-select');
      const memSel = document.getElementById('cd-members-select');
      const opts = users.map((u) => `<option value="${u.id}">${esc(u.name)} — ${esc(u.position || '')}</option>`).join('');
      if (headSel) headSel.innerHTML = opts;
      if (memSel) memSel.innerHTML = opts;
    } catch (err) {
      console.error(err);
    }
  }

  async function populateEmployeeForm() {
    try {
      const depts = await api('departments');
      const sel = document.getElementById('ce-dept-select');
      if (sel) {
        sel.innerHTML = '<option value="">Без отдела</option>' +
          depts.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
      }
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

  function collectProjectPayload(form) {
    const getMulti = (id) => Array.from(document.getElementById(id)?.selectedOptions || []).map((o) => Number(o.value));
    return {
      companyId: cfg.companyId,
      name: form.name.value.trim(),
      leadId: Number(form.leadId.value),
      teamSizeMin: Number(form.teamSizeMin.value || 3),
      teamSizeMax: Number(form.teamSizeMax.value || 5),
      newConnectionsPct: Number(form.newConnectionsPct.value || 35),
      mandatoryIds: getMulti('cp-mandatory-select'),
      requiredSkills: getMulti('cp-skills-select').map((sid) => ({ skillId: sid, minLevel: 3 })),
    };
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
      const employersIds = Array.from(document.getElementById('cd-members-select').selectedOptions).map((o) => Number(o.value));
      try {
        await api('departments', {
          method: 'POST',
          body: JSON.stringify({
            name: createDeptForm.name.value.trim(),
            headId: Number(createDeptForm.headId.value),
            employersIds,
          }),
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
        await api('users', {
          method: 'POST',
          body: JSON.stringify({
            companyId: cfg.companyId,
            name: createEmpForm.name.value.trim(),
            email: createEmpForm.email.value.trim(),
            position: createEmpForm.position.value.trim(),
            departmentId: createEmpForm.departmentId.value ? Number(createEmpForm.departmentId.value) : null,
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

  // Вход / Регистрация
  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.authTab;
      document.querySelectorAll('[data-auth-tab]').forEach((t) => t.classList.toggle('active', t === tab));
      document.getElementById('form-login').hidden = mode !== 'login';
      document.getElementById('form-register').hidden = mode !== 'register';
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
        refreshAuthButton();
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
        refreshAuthButton();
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
  async function openProjectModal(projectId) {
    activeProjectId = projectId;
    openModal('project-detail');
    try {
      const data = await api(`projects/${encodeURIComponent(projectId)}/graph`);
      const p = data.project;
      document.getElementById('pd-title').textContent = p.name;
      const st = document.getElementById('pd-status');
      st.textContent = STATUS_LABELS[p.status] || p.status;
      st.className = 'status-pill status-' + String(p.status).toLowerCase();
      document.getElementById('pd-lead').textContent = p.leadName;
      const gr = document.getElementById('pd-grade');
      gr.textContent = `${p.teamGrade} / 10`;
      gr.className = `pm-grade grade-color-${p.gradeColor}`;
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
    const card = e.target.closest('[data-project-id]');
    if (card && !e.target.closest('a')) {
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
                <span class="status-pill status-${esc(String(p.status).toLowerCase())}">${esc(STATUS_LABELS[p.status] || p.status)}</span>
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
