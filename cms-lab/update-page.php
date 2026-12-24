<?php
$post_id = intval($argv[1] ?? 0);
$html_file = $argv[2] ?? '';
if (!$post_id || !$html_file) {
    echo "Usage: wp eval-file update-page.php <post_id> <html_file>\n";
    exit(1);
}
$content = file_get_contents($html_file);
if ($content === false) {
    echo "Cannot read file: $html_file\n";
    exit(1);
}
$post = get_post($post_id);
$post->post_content = $content;
wp_update_post($post);
echo "Page $post_id updated successfully.\n";