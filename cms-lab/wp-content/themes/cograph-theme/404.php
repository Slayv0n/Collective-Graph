<?php get_header(); ?>
<section class="main-container">
    <div class="empty-card">
        <h1 style="margin-top:0">404 — Страница не найдена</h1>
        <p>Запрошенный раздел не существует.</p>
        <a href="<?php echo esc_url(home_url('/')); ?>" class="btn-primary" style="display:inline-block;text-decoration:none">Вернуться к графу</a>
    </div>
</section>
<?php get_footer(); ?>
