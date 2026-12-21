(function () {
  'use strict';

  const cfg = window.CoGraphGraphConfig || {
    restUrl: '/wp-json/cograph-graph/v1/',
    accountUrl: '/account/',
    showLabels: true,
    enablePhysics: true,
  };

  const GRADE_COLORS = {
    red: '#BD2C1E',
    orange: '#DD8233',
    grey: '#8A8FA3',
    cyan: '#5AAFC7',
    blue: '#1B6AD2',
  };

  const EDGE_COLORS = {
    project: '#4657FF',
    department: '#5AAFC7',
    skill: 'rgba(2, 7, 58, 0.35)',
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class CoGraphInstance {
    constructor(root) {
      this.root = root;
      this.mode = root.dataset.cgMode || 'network';
      this.filter = root.dataset.cgFilter || 'all';
      this.projectId = root.dataset.cgProjectId || '';
      this.userId = root.dataset.cgUserId || '';
      this.search = '';
      this.skillId = '';
      this.abortController = null;

      this.canvas = root.querySelector('[data-cg-canvas]');
      this.statsEl = root.querySelector('[data-cg-stats]');
      this.tooltip = root.querySelector('[data-cg-tooltip]');
      this.searchInput = root.querySelector('[data-cg-search]');
      this.skillSelect = root.querySelector('[data-cg-skill-select]');

      this.nodes = [];
      this.edges = [];
      this.nodeMap = new Map();
      this.view = { x: 0, y: 0, scale: 1 };
      this.rafId = null;
      this.isPanning = false;
      this.dragNode = null;
      this.movedDuringDrag = false;
      this.hoveredNodeId = null;

      this.bindUI();
      this.createSvg();
      this.load();
    }

    bindUI() {
      this.root.querySelectorAll('[data-cg-filter-btn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.filter = btn.dataset.cgFilterBtn;
          this.root.querySelectorAll('[data-cg-filter-btn]').forEach((b) => {
            b.classList.toggle('active', b === btn);
          });
          this.load();
        });
      });

      if (this.searchInput) {
        let timer = null;
        this.searchInput.addEventListener('input', () => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            this.search = this.searchInput.value.trim();
            this.load();
          }, 220);
        });
      }

      if (this.skillSelect) {
        this.skillSelect.addEventListener('change', () => {
          this.skillId = this.skillSelect.value;
          this.load();
        });
      }

      this.root.querySelectorAll('[data-cg-zoom]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.cgZoom;
          if (act === 'in') this.zoomBy(1.22);
          else if (act === 'out') this.zoomBy(0.82);
          else if (act === 'fit') this.fitView();
        });
      });
    }

    createSvg() {
      this.canvas.innerHTML = '';
      this.svg = el('svg', { class: 'cg-graph-svg' }, this.canvas);
      this.viewport = el('g', {}, this.svg);
      this.edgesLayer = el('g', {}, this.viewport);
      this.nodesLayer = el('g', {}, this.viewport);

      // Масштабирование колесом мыши
      this.svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        const rect = this.svg.getBoundingClientRect();
        this.zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
      }, { passive: false });

      // Отключаем контекстное меню на поле графа, чтобы не мешало перемещению ПКМ
      this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });

      // Перетаскивание полотна (pan): ЛКМ, СКМ или ПКМ по полю
      this.svg.addEventListener('pointerdown', (e) => {
        if (![0, 1, 2].includes(e.button)) return;
        if (e.button === 0 && e.target.closest('.cg-node-group')) return;
        e.preventDefault();
        this.isPanning = true;
        this.panStart = { x: e.clientX - this.view.x, y: e.clientY - this.view.y };
        this.canvas.classList.add('is-panning');
        try {
          this.svg.setPointerCapture(e.pointerId);
        } catch (_) {}
      });

      this.svg.addEventListener('pointermove', (e) => {
        if (this.dragNode) {
          const rect = this.svg.getBoundingClientRect();
          const wx = (e.clientX - rect.left - this.view.x) / this.view.scale;
          const wy = (e.clientY - rect.top - this.view.y) / this.view.scale;
          if (Math.hypot(wx - this.dragNode.x, wy - this.dragNode.y) > 2) {
            this.movedDuringDrag = true;
          }
          this.dragNode.x = wx;
          this.dragNode.y = wy;
          this.dragNode.vx = 0;
          this.dragNode.vy = 0;
          this.renderPositions();
          return;
        }
        if (this.isPanning) {
          this.view.x = e.clientX - this.panStart.x;
          this.view.y = e.clientY - this.panStart.y;
          this.applyTransform();
        }
      });

      const endPointer = (e) => {
        if (e && e.pointerId !== undefined) {
          try {
            if (this.svg.hasPointerCapture(e.pointerId)) {
              this.svg.releasePointerCapture(e.pointerId);
            }
          } catch (_) {}
        }
        this.isPanning = false;
        this.dragNode = null;
        this.canvas.classList.remove('is-panning');
      };
      this.svg.addEventListener('pointerup', endPointer);
      this.svg.addEventListener('pointercancel', endPointer);
      this.svg.addEventListener('lostpointercapture', endPointer);
    }

    zoomBy(factor, cx = null, cy = null) {
      const rect = this.svg.getBoundingClientRect();
      const pivotX = cx !== null ? cx : rect.width / 2;
      const pivotY = cy !== null ? cy : rect.height / 2;
      const nextScale = Math.max(0.35, Math.min(2.8, this.view.scale * factor));
      const ratio = nextScale / this.view.scale;
      this.view.x = pivotX - (pivotX - this.view.x) * ratio;
      this.view.y = pivotY - (pivotY - this.view.y) * ratio;
      this.view.scale = nextScale;
      this.applyTransform();
    }

    applyTransform() {
      this.viewport.setAttribute(
        'transform',
        `translate(${this.view.x.toFixed(1)}, ${this.view.y.toFixed(1)}) scale(${this.view.scale.toFixed(3)})`
      );
    }

    async load() {
      if (this.abortController) {
        this.abortController.abort();
      }
      this.abortController = new AbortController();

      let url = '';
      if (this.mode === 'project' && this.projectId) {
        url = `${cfg.restUrl}projects/${encodeURIComponent(this.projectId)}/graph`;
      } else if (this.mode === 'user' && this.userId) {
        const qs = new URLSearchParams();
        if (this.search) qs.set('q', this.search);
        if (this.skillId) qs.set('skill_id', this.skillId);
        url = `${cfg.restUrl}users/${encodeURIComponent(this.userId)}/graph?${qs.toString()}`;
      } else {
        const qs = new URLSearchParams({ filter: this.filter });
        if (this.search) qs.set('q', this.search);
        if (this.skillId) qs.set('skill_id', this.skillId);
        url = `${cfg.restUrl}graph?${qs.toString()}`;
      }

      try {
        const res = await fetch(url, { signal: this.abortController.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        this.hydrate(data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (this.statsEl) this.statsEl.textContent = 'Ошибка загрузки графа';
        this.edgesLayer.innerHTML = '';
        this.nodesLayer.innerHTML = '';
        const txt = el('text', { x: 40, y: 80, fill: '#BD2C1E', 'font-size': 14 }, this.nodesLayer);
        txt.textContent = `Не удалось загрузить данные графа: ${err.message}`;
      }
    }

    hydrate(data) {
      if (this.skillSelect && this.skillSelect.options.length <= 1 && Array.isArray(data.skills)) {
        data.skills.forEach((sk) => {
          const opt = document.createElement('option');
          opt.value = String(sk.id);
          opt.textContent = sk.name;
          this.skillSelect.appendChild(opt);
        });
      }

      this.nodes = (data.nodes || []).map((n) => ({ ...n, x: 0, y: 0, vx: 0, vy: 0 }));
      this.edges = data.edges || [];
      this.nodeMap = new Map(this.nodes.map((n) => [n.id, n]));

      if (this.statsEl) {
        const parts = [`Узлов: ${this.nodes.length}`, `Связей: ${this.edges.length}`];
        if (data.meta && typeof data.meta.density === 'number') {
          parts.push(`Плотность: ${data.meta.density}`);
        }
        if (data.project && typeof data.project.teamGrade === 'number') {
          parts.push(`Уровень команды: ${data.project.teamGrade}`);
        }
        this.statsEl.textContent = parts.join(' · ');
      }

      this.computeInitialLayout();
      this.draw();
      this.fitView();
    }

    computeInitialLayout() {
      const n = this.nodes.length;
      if (n === 0) return;

      const rect = this.svg.getBoundingClientRect();
      const w = Math.max(640, rect.width || 900);
      const h = Math.max(400, rect.height || 560);
      const cx = w / 2;
      const cy = h / 2;

      if (this.mode === 'project') {
        // Руководитель сверху, участники дугой/рядом внизу
        const leader = this.nodes.find((x) => x.isLeader);
        const others = this.nodes.filter((x) => x !== leader);
        if (leader) {
          leader.x = cx;
          leader.y = cy - 110;
        }
        const span = Math.min(w - 180, Math.max(220, others.length * 140));
        others.forEach((node, idx) => {
          const t = others.length === 1 ? 0.5 : idx / (others.length - 1);
          node.x = cx - span / 2 + t * span;
          node.y = cy + 75 + (idx % 2 === 0 ? -10 : 25);
        });
        return;
      }

      if (this.mode === 'user') {
        const center = this.nodes.find((x) => x.isCenter) || this.nodes[0];
        const others = this.nodes.filter((x) => x !== center);
        center.x = cx;
        center.y = cy;
        const r = Math.min(w, h) * 0.34;
        others.forEach((node, idx) => {
          const angle = (2 * Math.PI * idx) / Math.max(1, others.length) - Math.PI / 2;
          node.x = cx + r * Math.cos(angle);
          node.y = cy + r * Math.sin(angle);
        });
        return;
      }

      // Группировка по отделам для читаемой стартовой раскладки
      const groups = new Map();
      this.nodes.forEach((node) => {
        const key = node.departmentId || 0;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(node);
      });

      const groupArr = Array.from(groups.values());
      const outerR = Math.min(w, h) * 0.27;
      groupArr.forEach((members, gi) => {
        const ga = (2 * Math.PI * gi) / Math.max(1, groupArr.length) - Math.PI / 2;
        const gx = cx + outerR * Math.cos(ga);
        const gy = cy + outerR * Math.sin(ga);
        const innerR = members.length <= 1 ? 0 : Math.max(58, members.length * 24);
        members.forEach((node, mi) => {
          const ma = (2 * Math.PI * mi) / Math.max(1, members.length) + ga;
          node.x = gx + innerR * Math.cos(ma);
          node.y = gy + innerR * Math.sin(ma);
        });
      });

      // Быстрая детерминированная релаксация (силовая раскладка без мерцания)
      const iterations = 110;
      for (let step = 0; step < iterations; step++) {
        const cooling = 1 - step / iterations;
        // Отталкивание всех пар узлов
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const a = this.nodes[i];
            const b = this.nodes[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dist = Math.hypot(dx, dy) || 0.1;
            if (dist < 220) {
              const force = ((220 - dist) * 0.14) * (0.4 + cooling);
              dx /= dist;
              dy /= dist;
              a.x -= dx * force;
              a.y -= dy * force;
              b.x += dx * force;
              b.y += dy * force;
            }
          }
        }
        // Притяжение вдоль рёбер
        for (const e of this.edges) {
          const a = this.nodeMap.get(e.source);
          const b = this.nodeMap.get(e.target);
          if (!a || !b) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.1;
          const targetLen = e.primaryType === 'project' ? 145 : e.primaryType === 'department' ? 120 : 210;
          const pull = (dist - targetLen) * 0.025 * Math.min(2.2, 0.4 + (e.weight || 1) * 0.2);
          const ux = dx / dist;
          const uy = dy / dist;
          a.x += ux * pull;
          a.y += uy * pull;
          b.x -= ux * pull;
          b.y -= uy * pull;
        }
        // Слабое притяжение к центру
        for (const node of this.nodes) {
          node.x += (cx - node.x) * 0.015;
          node.y += (cy - node.y) * 0.015;
        }
      }
    }

    draw() {
      this.edgesLayer.innerHTML = '';
      this.nodesLayer.innerHTML = '';
      this.edgeEls = [];
      this.nodeEls = new Map();

      if (this.nodes.length === 0) {
        const rect = this.svg.getBoundingClientRect();
        const txt = el('text', {
          x: (rect.width || 600) / 2,
          y: (rect.height || 400) / 2,
          'text-anchor': 'middle',
          fill: 'rgba(2,7,58,0.6)',
          'font-size': 15,
        }, this.nodesLayer);
        txt.textContent = 'Сотрудники не найдены по заданным фильтрам';
        return;
      }

      // Рисуем рёбра
      this.edges.forEach((e) => {
        const color = EDGE_COLORS[e.primaryType] || EDGE_COLORS.project;
        const width = Math.max(1.2, Math.min(3.5, 1.0 + (e.weight || 1) * 0.35));
        const attrs = {
          class: 'cg-edge',
          stroke: color,
          'stroke-width': width.toFixed(2),
          opacity: e.primaryType === 'skill' ? '0.45' : '0.68',
        };
        if (e.primaryType === 'skill') {
          attrs['stroke-dasharray'] = '5 5';
        }
        const line = el('line', attrs, this.edgesLayer);
        line.addEventListener('pointerenter', (ev) => this.showEdgeTooltip(ev, e));
        line.addEventListener('pointermove', (ev) => this.moveTooltip(ev));
        line.addEventListener('pointerleave', () => this.hideTooltip());
        this.edgeEls.push({ edge: e, el: line });
      });

      // Рисуем узлы
      this.nodes.forEach((node) => {
        const g = el('g', { class: 'cg-node-group' + (node.dimmed ? ' dimmed' : '') }, this.nodesLayer);
        const r = node.isLeader ? 15 : 11;
        const color = GRADE_COLORS[node.gradeColor] || '#4657FF';

        if (node.isLeader || node.highlighted) {
          el('circle', {
            r: r + 5,
            fill: 'rgba(70,87,255,0.12)',
            stroke: node.highlighted ? '#4657FF' : color,
            'stroke-width': node.highlighted ? 2.5 : 1.5,
          }, g);
        }

        el('circle', {
          class: 'cg-node-circle',
          r,
          fill: color,
          stroke: '#F9F9FB',
          'stroke-width': node.isLeader ? 3 : 2,
        }, g);

        if (cfg.showLabels || this.mode !== 'network' || node.isLeader || node.highlighted) {
          const shortName = node.label.split(' ').slice(0, 2).join(' ');
          const label = el('text', {
            class: 'cg-node-label',
            y: r + 15,
            'text-anchor': 'middle',
          }, g);
          label.textContent = shortName;

          if (this.mode === 'project' || this.mode === 'user') {
            const sub = el('text', {
              class: 'cg-node-sublabel',
              y: r + 28,
              'text-anchor': 'middle',
            }, g);
            sub.textContent = node.position || node.department;
          }
        }

        g.addEventListener('pointerenter', (ev) => {
          this.hoveredNodeId = node.id;
          this.highlightNeighbors(node.id);
          this.showNodeTooltip(ev, node);
        });
        g.addEventListener('pointermove', (ev) => this.moveTooltip(ev));
        g.addEventListener('pointerleave', () => {
          this.hoveredNodeId = null;
          this.clearHighlight();
          this.hideTooltip();
        });

        g.addEventListener('pointerdown', (ev) => {
          // Перетаскивание узла только ЛКМ; ПКМ/СКМ пропускаем для панорамирования поля
          if (ev.button !== 0) return;
          ev.stopPropagation();
          ev.preventDefault();
          this.dragNode = node;
          this.movedDuringDrag = false;
          try {
            this.svg.setPointerCapture(ev.pointerId);
          } catch (_) {}
        });

        g.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (ev.button !== 0 || this.movedDuringDrag) return;
          if (node.userId) {
            const sep = cfg.accountUrl.includes('?') ? '&' : '?';
            window.location.href = `${cfg.accountUrl}${sep}id=${encodeURIComponent(node.userId)}`;
          }
        });

        this.nodeEls.set(node.id, g);
      });

      this.renderPositions();
    }

    renderPositions() {
      this.edgeEls.forEach(({ edge, el: line }) => {
        const a = this.nodeMap.get(edge.source);
        const b = this.nodeMap.get(edge.target);
        if (!a || !b) return;
        line.setAttribute('x1', a.x.toFixed(1));
        line.setAttribute('y1', a.y.toFixed(1));
        line.setAttribute('x2', b.x.toFixed(1));
        line.setAttribute('y2', b.y.toFixed(1));
      });

      this.nodes.forEach((n) => {
        const g = this.nodeEls.get(n.id);
        if (g) g.setAttribute('transform', `translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)})`);
      });
    }

    highlightNeighbors(nodeId) {
      const neighbors = new Set([nodeId]);
      this.edgeEls.forEach(({ edge, el: line }) => {
        const connected = edge.source === nodeId || edge.target === nodeId;
        line.classList.toggle('active', connected);
        line.classList.toggle('dimmed', !connected);
        if (connected) {
          neighbors.add(edge.source);
          neighbors.add(edge.target);
        }
      });
      this.nodeEls.forEach((g, id) => {
        g.classList.toggle('dimmed', !neighbors.has(id));
      });
    }

    clearHighlight() {
      this.edgeEls.forEach(({ el: line }) => {
        line.classList.remove('active', 'dimmed');
      });
      this.nodes.forEach((n) => {
        const g = this.nodeEls.get(n.id);
        if (g) g.classList.toggle('dimmed', Boolean(n.dimmed));
      });
    }

    fitView() {
      if (this.nodes.length === 0) return;
      const rect = this.svg.getBoundingClientRect();
      const vw = Math.max(320, rect.width || 900);
      const vh = Math.max(240, rect.height || 520);

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      this.nodes.forEach((n) => {
        minX = Math.min(minX, n.x - 65);
        maxX = Math.max(maxX, n.x + 65);
        minY = Math.min(minY, n.y - 45);
        maxY = Math.max(maxY, n.y + 55);
      });

      const gw = Math.max(120, maxX - minX);
      const gh = Math.max(120, maxY - minY);
      const pad = 0.84;
      const scale = Math.max(0.4, Math.min(1.35, Math.min((vw * pad) / gw, (vh * pad) / gh)));
      this.view.scale = scale;
      this.view.x = vw / 2 - ((minX + maxX) / 2) * scale;
      this.view.y = vh / 2 - ((minY + maxY) / 2) * scale;
      this.applyTransform();
    }

    showNodeTooltip(ev, node) {
      if (!this.tooltip) return;
      const skillsHtml = (node.skills || [])
        .slice(0, 6)
        .map((s) => `<span class="cg-tooltip-badge">${esc(s.name)} ${esc(s.level)}</span>`)
        .join('');
      const color = GRADE_COLORS[node.gradeColor] || '#4657FF';
      this.tooltip.innerHTML =
        `<div class="cg-tooltip-title">${esc(node.label)}</div>` +
        `<div class="cg-tooltip-sub">${esc(node.position || 'Сотрудник')} · ${esc(node.department)}</div>` +
        `<div>Индекс связности: <strong style="color:${color}">${esc(node.grade)}</strong> / 10</div>` +
        `<div>Связей: <strong>${esc(node.connections)}</strong> · Проектов: <strong>${esc(node.projectCount)}</strong></div>` +
        (skillsHtml ? `<div class="cg-tooltip-badges">${skillsHtml}</div>` : '') +
        `<div style="margin-top:6px;font-size:0.75rem;color:rgba(2,7,58,0.5)">Клик — открыть профиль</div>`;
      this.tooltip.hidden = false;
      this.moveTooltip(ev);
    }

    showEdgeTooltip(ev, edge) {
      if (!this.tooltip) return;
      const a = this.nodeMap.get(edge.source);
      const b = this.nodeMap.get(edge.target);
      const lines = [];
      if (edge.sharedProjects && edge.sharedProjects.length) {
        lines.push(`<div><strong>Проекты:</strong> ${esc(edge.sharedProjects.join(', '))}</div>`);
      }
      if (edge.sameDepartment) {
        lines.push(`<div><strong>Отдел:</strong> работают в одном отделе</div>`);
      }
      if (edge.sharedSkills && edge.sharedSkills.length) {
        lines.push(`<div><strong>Общие навыки:</strong> ${esc(edge.sharedSkills.join(', '))}</div>`);
      }
      this.tooltip.innerHTML =
        `<div class="cg-tooltip-title">${esc(a?.label || '')} ↔ ${esc(b?.label || '')}</div>` +
        `<div class="cg-tooltip-sub">Сила связи: ${esc(edge.weight)}</div>` +
        lines.join('');
      this.tooltip.hidden = false;
      this.moveTooltip(ev);
    }

    moveTooltip(ev) {
      if (!this.tooltip || this.tooltip.hidden) return;
      const rect = this.root.querySelector('.cg-graph-container').getBoundingClientRect();
      let left = ev.clientX - rect.left + 16;
      let top = ev.clientY - rect.top + 16;
      if (left + 260 > rect.width) left = Math.max(8, left - 275);
      if (top + 160 > rect.height) top = Math.max(8, top - 165);
      this.tooltip.style.left = `${left}px`;
      this.tooltip.style.top = `${top}px`;
    }

    hideTooltip() {
      if (this.tooltip) this.tooltip.hidden = true;
    }
  }

  const instances = new Map();

  function initAll(scope = document) {
    scope.querySelectorAll('[data-cg-mode]').forEach((node) => {
      if (!instances.has(node)) {
        instances.set(node, new CoGraphInstance(node));
      }
    });
  }

  window.CoGraphRenderer = {
    initAll,
    reloadAll() {
      instances.forEach((inst) => inst.load());
    },
    mountProject(container, projectId) {
      const existing = instances.get(container);
      if (existing) {
        existing.mode = 'project';
        existing.projectId = String(projectId);
        container.dataset.cgProjectId = String(projectId);
        existing.load();
        return existing;
      }
      container.dataset.cgMode = 'project';
      container.dataset.cgProjectId = String(projectId);
      const inst = new CoGraphInstance(container);
      instances.set(container, inst);
      return inst;
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll());
  } else {
    initAll();
  }
})();
