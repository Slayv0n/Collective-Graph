<?php get_header(); ?>
<section class="text-container">
    <h1 class="main-text"><?php the_title(); ?></h1>
</section>
<section class="main-container">
    <div class="page-content">
        <?php
        while (have_posts()) {
            the_post();
            the_content();
        }
        ?>
    </div>
</section>
<?php get_footer(); ?>
