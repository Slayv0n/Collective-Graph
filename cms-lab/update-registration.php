<?php
$post_id = 38;
ob_start();
include '/var/www/html/page-registration.html';
$content = ob_get_clean();
$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Registration page updated.\n";