<?php
$post_id = 33;
$content = <<<HTML
<!-- wp:html -->
<header class="cg-header">
  <div class="cg-header-left">
    <img src="https://via.placeholder.com/40x40/4657FF/ffffff?text=CG" class="cg-logo" alt="Logo" />
    <nav class="cg-nav">
      <a href="/" class="active">Корпоративный граф</a>
      <a href="/projects">История проектов</a>
      <a href="/departments">Отделы и сотрудники</a>
    </nav>
  </div>
  <div class="cg-header-right">
    <button class="cg-btn-add-employee">
      <span>+</span> Добавить сотрудника
    </button>
    <button class="cg-btn-login">
      <span>👤</span> Вход
    </button>
  </div>
</header>

<div class="cg-text-container">
  <h1 class="cg-main-text">Корпоративный граф</h1>
  <span class="cg-pre-main-text">Создавайте проекты и просматривайте связи между сотрудниками</span>
</div>

<div class="cg-main-container">
  <div class="cg-graph-container">
    <div class="cg-graph-filters">
      <button class="cg-graph-filter active">Все</button>
      <button class="cg-graph-filter">Проект</button>
      <button class="cg-graph-filter">Отдел</button>
    </div>
    <div class="cg-search-wrapper">
      <input type="text" class="cg-search-input" placeholder="Поиск" />
    </div>
    <div class="cg-grade-line" style="background: linear-gradient(90deg, var(--grade-red), var(--grade-orange), var(--grade-grey), var(--grade-cyan), var(--grade-blue)); height: 4px; width: 200px; border-radius: 2px;"></div>
    <div style="position: absolute; top: 1rem; left: 50%; transform: translateX(-50%); color: var(--black-color-100); font-family: monospace; font-size: 0.875rem;">📊 Организационная сеть компании</div>
    <svg width="100%" height="100%" style="border-radius: 30px;">
      <defs>
        <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerWidth="6" markerHeight="6">
          <path d="M0,0 L0,6 L9,3 z" fill="var(--acsent-color-100)" />
        </marker>
      </defs>
      <line x1="200" y1="150" x2="400" y2="150" stroke="var(--acsent-color-100)" stroke-width="3" marker-end="url(#arrow)" />
      <line x1="400" y1="150" x2="600" y2="150" stroke="var(--acsent-color-100)" stroke-width="3" marker-end="url(#arrow)" />
      <line x1="200" y1="150" x2="600" y2="150" stroke="var(--acsent-color-100)" stroke-width="2" stroke-dasharray="5,5" marker-end="url(#arrow)" />
      <g transform="translate(185, 135)">
        <circle cx="0" cy="0" r="24" fill="var(--white-color-100)" stroke="var(--black-color-30)" stroke-width="2" />
        <text x="0" y="5" text-anchor="middle" font-family="Arial" font-size="14" fill="var(--black-color-100)" font-weight="600">Сотрудник 1</text>
        <text x="0" y="25" text-anchor="middle" font-family="Arial" font-size="12" fill="var(--black-color-70)">Разработчик</text>
      </g>
      <g transform="translate(385, 135)">
        <circle cx="0" cy="0" r="24" fill="var(--white-color-100)" stroke="var(--black-color-30)" stroke-width="2" />
        <text x="0" y="5" text-anchor="middle" font-family="Arial" font-size="14" fill="var(--black-color-100)" font-weight="600">Сотрудник 2</text>
        <text x="0" y="25" text-anchor="middle" font-family="Arial" font-size="12" fill="var(--black-color-70)">Дизайнер</text>
      </g>
      <g transform="translate(585, 135)">
        <circle cx="0" cy="0" r="24" fill="var(--white-color-100)" stroke="var(--black-color-30)" stroke-width="2" />
        <text x="0" y="5" text-anchor="middle" font-family="Arial" font-size="14" fill="var(--black-color-100)" font-weight="600">Сотрудник 3</text>
        <text x="0" y="25" text-anchor="middle" font-family="Arial" font-size="12" fill="var(--black-color-70)">Аналитик</text>
      </g>
    </svg>
    <div class="cg-add-worker-container">
      <button class="cg-add-worker-button">
        <span style="font-size: 24px;">+</span>
      </button>
    </div>
  </div>
</div>
<!-- /wp:html -->
HTML;

$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Home page updated successfully.\n";