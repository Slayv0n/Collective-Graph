<?php
$post_id = 37;
ob_start();
include '/var/www/html/page-login.html';
$content = ob_get_clean();
$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Login page updated.\n";