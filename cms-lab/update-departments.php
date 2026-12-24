<?php
$post_id = 35;
ob_start();
include '/var/www/html/page-departments.html';
$content = ob_get_clean();
$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Departments page updated.\n";