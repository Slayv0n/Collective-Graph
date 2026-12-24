<?php
$post_id = 34;
$content = <<<HTML
<!-- wp:html -->
<header class="cg-header">
  <div class="cg-header-left">
    <img src="https://via.placeholder.com/40x40/4657FF/ffffff?text=CG" class="cg-logo" alt="Logo" />
    <nav class="cg-nav">
      <a href="/">Корпоративный граф</a>
      <a href="/projects" class="active">История проектов</a>
      <a href="/departments">Отделы и сотрудники</a>
    </nav>
  </div>
  <div class="cg-header-right">
    <button class="cg-btn-login">
      <span>👤</span> Вход
    </button>
  </div>
</header>

<div class="cg-text-container">
  <h1 class="cg-main-text">История проектов</h1>
  <span class="cg-pre-main-text">Отслеживайте ваши проекты или выберите проект для просмотра деталей</span>
</div>

<div class="cg-main-container">
  <div class="cg-buttons-container">
    <input type="text" class="cg-search-input" placeholder="Поиск" />
    <div class="cg-filter-container" style="display: flex; align-items: center;">
      <select style="padding: 0.5rem 1rem; border: 1px solid var(--black-color-30); border-radius: 8px; background: var(--white-color-100); font-size: 1rem; color: var(--black-color-100); cursor: pointer;">
        <option>Новые</option>
        <option>Старые</option>
        <option>По алфавиту</option>
        <option>По статусу</option>
      </select>
    </div>
  </div>

  <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 2rem;">
    <div class="cg-project-card" onclick="alert('Детали проекта открываются здесь')">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
        <span class="cg-card-title">Разработка корпоративного портала</span>
        <span style="background: var(--acsent-color-10); color: var(--acsent-color-100); padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.875rem; font-weight: 500;">В работе</span>
      </div>
      <div class="cg-info-container">
        <div class="cg-info-item">
          <span class="cg-info-label">Руководитель</span>
          <span class="cg-info-value">Иван Петров</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Размер команды</span>
          <span class="cg-info-value">8 человек</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Уровень команды</span>
          <span class="cg-grade-text cg-grade-cyan">7.5</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Даты</span>
          <span class="cg-info-value">01.03.2024 - 15.08.2024</span>
        </div>
      </div>
    </div>

    <div class="cg-project-card" onclick="alert('Детали проекта открываются здесь')">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
        <span class="cg-card-title">Миграция на облачную инфраструктуру</span>
        <span style="background: var(--acsent-color-10); color: var(--acsent-color-100); padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.875rem; font-weight: 500;">Запланировано</span>
      </div>
      <div class="cg-info-container">
        <div class="cg-info-item">
          <span class="cg-info-label">Руководитель</span>
          <span class="cg-info-value">Елена Сидорова</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Размер команды</span>
          <span class="cg-info-value">5 человек</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Уровень команды</span>
          <span class="cg-grade-text cg-grade-blue">8.2</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Даты</span>
          <span class="cg-info-value">10.09.2024 - 30.11.2024</span>
        </div>
      </div>
    </div>

    <div class="cg-project-card" onclick="alert('Детали проекта открываются здесь')">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
        <span class="cg-card-title">Редизайн мобильного приложения</span>
        <span style="background: #f13927; color: white; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.875rem; font-weight: 500;">Завершено</span>
      </div>
      <div class="cg-info-container">
        <div class="cg-info-item">
          <span class="cg-info-label">Руководитель</span>
          <span class="cg-info-value">Алексей Кузнецов</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Размер команды</span>
          <span class="cg-info-value">6 человек</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Уровень команды</span>
          <span class="cg-grade-text cg-grade-blue">9.1</span>
        </div>
        <div class="cg-info-item">
          <span class="cg-info-label">Даты</span>
          <span class="cg-info-value">15.01.2024 - 20.05.2024</span>
        </div>
      </div>
    </div>
  </div>
</div>
<!-- /wp:html -->
HTML;

$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Projects page updated successfully.\n";