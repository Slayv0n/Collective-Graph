<?php
$post_id = 36;
ob_start();
include '/var/www/html/page-profile.html';
$content = ob_get_clean();
$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Profile page updated.\n";