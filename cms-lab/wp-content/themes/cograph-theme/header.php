<!doctype html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo('charset'); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

<header class="site-header">
    <div class="header-left">
        <a href="<?php echo esc_url(home_url('/')); ?>" class="header-logo-link" title="CoGraph">
            <img class="header-logo" src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/logo.svg'); ?>" alt="CoGraph">
        </a>
        <nav class="header-nav" aria-label="Основная навигация">
            <a href="<?php echo esc_url(home_url('/')); ?>" class="nav-link <?php echo cograph_is_nav_active('graph') ? 'active' : ''; ?>">Корпоративный граф</a>
            <a href="<?php echo esc_url(home_url('/history/')); ?>" class="nav-link <?php echo cograph_is_nav_active('history') ? 'active' : ''; ?>">История проектов</a>
            <a href="<?php echo esc_url(home_url('/departments/')); ?>" class="nav-link <?php echo cograph_is_nav_active('departments') ? 'active' : ''; ?>">Отделы и сотрудники</a>
        </nav>
    </div>

    <div class="header-right">
        <button type="button" class="btn-outline-pill" data-cg-open-modal="create-employee">
            <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/plus.svg'); ?>" alt="" width="22" height="22">
            <span>Добавить сотрудника</span>
        </button>

        <button type="button" class="btn-primary-pill" id="cg-auth-btn" data-cg-open-modal="auth">
            <img src="<?php echo esc_url(COGRAPH_THEME_URL . '/assets/icons/user.svg'); ?>" alt="" width="22" height="22">
            <span id="cg-auth-label">Вход</span>
        </button>
    </div>
</header>
<main class="site-main">
