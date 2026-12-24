#!/bin/sh
set -eu

cd /var/www/html

if ! wp core is-installed >/dev/null 2>&1; then
  wp core install \
    --url="${WP_URL}" \
    --title="${WP_TITLE}" \
    --admin_user="${WP_ADMIN_USER}" \
    --admin_password="${WP_ADMIN_PASSWORD}" \
    --admin_email="${WP_ADMIN_EMAIL}" \
    --skip-email
fi

wp option update blogname "${WP_TITLE}"
wp option update blogdescription "Система визуализации корпоративных связей и подбора команд"
wp option update timezone_string "Europe/Moscow"

wp language core install ru_RU >/dev/null 2>&1 || true
wp site switch-language ru_RU >/dev/null 2>&1 || true

# Активируем тему cograph-theme и единственный плагин cograph-graph
wp theme activate cograph-theme
wp plugin activate cograph-graph

# Настройка ЧПУ и .htaccess
wp rewrite structure '/%postname%/' --hard
if [ ! -f /var/www/html/.htaccess ]; then
  cat <<'HTACCESS' > /var/www/html/.htaccess
# BEGIN WordPress
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
RewriteBase /
RewriteRule ^index\.php$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.php [L]
</IfModule>
# END WordPress
HTACCESS
fi

ensure_page() {
  slug="$1"
  title="$2"
  content="$3"

  existing_id="$(wp post list --post_type=page --name="${slug}" --post_status=publish,draft,private --field=ID --format=ids || true)"
  if [ -z "${existing_id}" ]; then
    wp post create \
      --post_type=page \
      --post_status=publish \
      --post_title="${title}" \
      --post_name="${slug}" \
      --post_content="${content}" >/dev/null
  else
    wp post update "${existing_id}" --post_status=publish >/dev/null
  fi
}

ensure_page "graph" "Корпоративный граф" "[cograph_network]"
ensure_page "history" "История проектов" ""
ensure_page "departments" "Отделы и сотрудники" ""
ensure_page "account" "Профиль сотрудника" ""

graph_page_id="$(wp post list --post_type=page --name=graph --post_status=publish --field=ID --format=ids)"
wp option update show_on_front page
wp option update page_on_front "${graph_page_id}"

wp rewrite flush --hard
echo "CoGraph WordPress stack initialized."
