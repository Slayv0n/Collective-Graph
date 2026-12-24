<?php get_header(); ?>

<section class="text-container">
    <h1 class="main-text">Корпоративный граф</h1>
    <span class="pre-main-text">Создавайте проекты и просматривайте связи между сотрудниками</span>
</section>

<section class="main-container">
    <?php
    if (shortcode_exists('cograph_network')) {
        echo do_shortcode('[cograph_network height="600px" show_add="1"]');
    } else {
        echo '<div class="empty-card">Активируйте плагин <strong>CoGraph — Корпоративный граф</strong> в админ-панели WordPress.</div>';
    }
    ?>
</section>

<?php get_footer(); ?>
