# CoGraph — реализация на WordPress CMS и PostgreSQL (`cms-lab`)

Самостоятельная реализация информационной системы **«CoGraph»** на базе **CMS WordPress (PHP 8.3 + `pdo_pgsql` + Apache)**, работающей **напрямую** с исходной реляционной базой данных **PostgreSQL 16** из `../graphBackend/src/main/resources/db/migrations/V1__createDatabase.sql` — без запуска Spring Boot бэкенда.

В проект входят:
- **`cograph-graph`** (единственный плагин) — слой работы с PostgreSQL (`PDO`), графовый движок (расчёт связей, индекса связности отделов, уровня команд, подбор команды), REST API, шорткоды, интерактивный SVG-рендерер, страница настроек в `wp-admin` и виджет консоли WordPress;
- **`cograph-theme`** — кастомная тема оформления, переносящая визуальный стиль, шрифты (`Golos Text VF`, `Tilda Sans VF`), палитру, SVG-иконки и все разделы из `../graphFrontend`.

Исходные директории `../graphBackend` и `../graphFrontend` оставлены без изменений.

---

## 🛠️ Стек технологий

- **CMS и серверная логика:** WordPress (`wordpress:php8.3-apache`), PHP 8.3 с расширениями `pdo_pgsql` и `pgsql`
- **Предметная БД:** PostgreSQL 16 (`postgres:16-alpine`), исходная схема `V1__createDatabase.sql`
- **Внутренняя БД WordPress:** MariaDB 11.4 (`mariadb:11.4`, префикс таблиц `cg_`)
- **Клиентская часть:** PHP-шаблоны (SSR) + Vanilla JavaScript (ES6+, `Fetch API`, `AbortController`) + интерактивный SVG-рендерер графа (без сборки Node/React)
- **Автоматизация:** WP-CLI (`wordpress:cli`) с командой `wp cograph stats`
- **Оркестрация:** Docker Compose (`postgres` + `wp-db` + `wordpress` + `wp-init`)

---

## 🚀 Быстрый запуск в Docker

### Требования
- **Docker Engine** и **Docker Compose v2** (`docker compose`).
- Свободные порты **`8081`** (WordPress) и **`5434`** (PostgreSQL).

### Запуск одной командой

```bash
cd cms-lab
./start.sh
```

Или напрямую через Docker Compose:

```bash
cd cms-lab
docker compose up -d --build
```

При первом запуске стек автоматически выполнит следующие шаги:
1. **`cograph-postgres`** (`postgres:16-alpine`) создаст таблицы по схеме `../graphBackend/src/main/resources/db/migrations/V1__createDatabase.sql` и заполнит демо-данные из `init/seed-postgres.sql` (1 компания, 4 отдела, 12 сотрудников, 8 навыков, 35 связей навыков, 5 проектов, 23 назначения в команды, 15 требований к навыкам).
2. **`cograph-wp-db`** (`mariadb:11.4`) поднимет внутреннюю базу данных WordPress.
3. **`cograph-wordpress`** соберётся по `Dockerfile.wordpress` (с `pdo_pgsql` и `pgsql`) и подключит `cograph-graph` и `cograph-theme` через bind-mount.
4. **`cograph-wp-init`** (`wordpress:cli`) установит WordPress (`ru_RU`, часовой пояс `Europe/Moscow`), активирует тему `cograph-theme` и плагин `cograph-graph`, настроит ЧПУ `/%postname%/` и создаст страницы:
   - `/` (`graph`) — Корпоративный граф (`[cograph_network]`)
   - `/history/` — История проектов
   - `/departments/` — Отделы и сотрудники
   - `/account/` — Профиль сотрудника (`/account/?id=<id>`)

### Дополнительные команды

- **Остановка контейнеров (с сохранением данных):**
  ```bash
  ./start.sh --down
  ```
- **Полный сброс томов БД и чистая переустановка:**
  ```bash
  ./start.sh --reset
  ```
- **Проверка состояния и логов:**
  ```bash
  docker compose ps -a
  docker compose logs -f wp-init
  docker compose logs -f wordpress
  ```
- **Статистика графа через WP-CLI:**
  ```bash
  docker compose run --rm --entrypoint wp wp-init cograph stats
  ```

---

## 🌐 Доступные адреса и учётные данные

| Сервис | Адрес | Доступ |
|---|---|---|
| **Корпоративный граф (главная)** | http://localhost:8081/ | открыто |
| **История проектов** | http://localhost:8081/history/ | открыто |
| **Отделы и сотрудники** | http://localhost:8081/departments/ | открыто |
| **Профиль сотрудника** | http://localhost:8081/account/?id=1 | открыто |
| **Админ-панель WordPress** | http://localhost:8081/wp-admin/ | `admin` / `cograph_admin` |
| **Настройки плагина в WP Admin** | http://localhost:8081/wp-admin/admin.php?page=cograph-graph | администратор |
| **REST API (Healthcheck)** | http://localhost:8081/wp-json/cograph-graph/v1/health | открыто |
| **PostgreSQL** | `localhost:5434` | БД `graph`, `postgres` / `postgres` |

> **Примечание по входу сотрудников:** у демо-пользователей в `init/seed-postgres.sql` задан placeholder-хеш пароля. Для демонстрации сценария входа/регистрации на сайте создайте нового сотрудника через вкладку **«Регистрация»** (пароль от 6 символов, хешируется `password_hash(..., PASSWORD_BCRYPT)` и сохраняется в PostgreSQL `users`).

Переменные окружения (порты, логины, пароли, `COGRAPH_COMPANY_ID`) настраиваются в `.env` (шаблон — `.env.example`).

---

## 📁 Структура `cms-lab/`

```text
cms-lab/
├── Dockerfile.wordpress                    # WordPress PHP 8.3 + libpq-dev + pdo_pgsql/pgsql
├── docker-compose.yml                      # postgres, wp-db, wordpress, wp-init
├── .env / .env.example                     # Конфигурация портов и учётных данных
├── start.sh                                # Запуск / остановка (--down) / сброс (--reset)
├── README.md                               # Документация и материалы к защите
├── init/
│   ├── init.sh                             # Автоустановка WP, активация темы и плагина, страницы, ЧПУ
│   └── seed-postgres.sql                   # Идемпотентный сидер PostgreSQL (если companies пустая)
└── wp-content/
    ├── plugins/
    │   └── cograph-graph/                  # Плагин корпоративного графа (v1.0.1)
    │       ├── cograph-graph.php           # Точка входа, настройки по умолчанию, ассеты, WP-CLI
    │       ├── includes/
    │       │   ├── class-cograph-db.php            # PDO-слой для всех таблиц PostgreSQL + audit_log
    │       │   ├── class-cograph-graph-service.php # Граф, связность отделов, оценка и подбор команд
    │       │   ├── class-cograph-rest.php          # REST API /wp-json/cograph-graph/v1/*
    │       │   ├── class-cograph-shortcodes.php    # [cograph_network], [cograph_project_graph], [cograph_user_graph]
    │       │   └── class-cograph-admin.php         # Меню «CoGraph», Settings API, виджет консоли WP
    │       └── assets/
    │           ├── css/cograph-graph.css   # Стили холста, фильтров, легенды, тултипов
    │           └── js/cograph-graph.js     # SVG-рендерер, силовая раскладка, drag/pan/zoom
    └── themes/
        └── cograph-theme/                  # Кастомная тема оформления (v1.0.1)
            ├── style.css                   # Метаданные темы
            ├── functions.php               # Подключение CSS/JS, CoGraphConfig и nonce
            ├── header.php / footer.php     # Шапка, навигация и общие модальные окна
            ├── front-page.php              # Главная («Корпоративный граф»)
            ├── page-history.php            # История проектов + поиск, сортировка, модалка графа
            ├── page-departments.php        # Отделы с индексом связности и аккордеоном сотрудников
            ├── page-account.php            # Профиль, навыки, проекты, редактирование, эго-граф
            ├── page.php / index.php / 404.php
            └── assets/
                ├── fonts/                  # golos-text_vf.ttf, TILDASANS-VF.TTF
                ├── icons/                  # SVG-иконки из graphFrontend
                ├── css/theme.css           # Палитра, типографика, адаптивная вёрстка, модалки
                └── js/theme.js             # Модалки, подбор команды, поиск, редактирование профиля
```

---

## ⚙️ Реализованный функционал

### Страницы сайта (`cograph-theme`)
1. **Корпоративный граф (`/`):**
   - интерактивный граф связей из PostgreSQL через шорткод `[cograph_network]`;
   - переключение режимов **«Все» / «Проект» / «Отдел»**, живой поиск (debounce + `AbortController`), легенда типов связей и шкала уровней `1–10`;
   - кнопка `+` в правом верхнем углу открывает модалку создания проекта с алгоритмом подбора команды.
2. **История проектов (`/history/`):**
   - карточки проектов со статусами (`В работе`, `Запланировано`, `Завершено`, `Отменено`, `Неактивен`), руководителем, размером команды, уровнем успешности (цветовая шкала `1–10`) и датами;
   - поиск по названию/руководителю и сортировка (`Новые`, `Старые`, `По алфавиту`, `По статусу`);
   - клик по карточке открывает модальное окно с **реальным графом команды**, списком участников (ссылки на профили), кнопками **«Подтвердить проект»** (для `PLANNED` → `ACTIVE`) и **«Удалить»**.
3. **Отделы и сотрудники (`/departments/`):**
   - список отделов с реально вычисленным **индексом связности (1–10)** и численностью;
   - поиск по отделам и сотрудникам, раскрывающийся список сотрудников (аккордеон) с переходом в профиль;
   - создание нового отдела с руководителем и выбором сотрудников.
4. **Профиль сотрудника (`/account/?id=<id>`):**
   - карточка сотрудника с аватаром-инициалами, отделом, должностью и инлайн-редактированием имени/email (сохранение напрямую в PostgreSQL `users`);
   - навыки с цветовой обводкой по уровню (`2 * level`), список проектов сотрудника;
   - блок **«Связи сотрудника»** (`[cograph_user_graph]`) с фильтром по навыкам и поиском среди коллег.
5. **Общие модальные окна:** создание проекта (с кнопкой **«Подобрать команду»** для предпросмотра), создание отдела, добавление сотрудника, вход/регистрация с переключателем вкладок.

### Прикладной плагин `cograph-graph`
1. **Интерактивный SVG-рендерер (`assets/js/cograph-graph.js`):**
   - группировка узлов по отделам и детерминированная силовая релаксация (без мерцания);
   - перетаскивание узлов **ЛКМ**, клик ЛКМ по узлу — переход в профиль сотрудника;
   - панорамирование полотна **ЛКМ, СКМ и ПКМ** (контекстное меню на холсте отключено, чтобы не мешать перемещению ПКМ);
   - масштабирование колесом мыши и кнопками `+` / `−` / `⌖` (fit view);
   - подсветка соседних узлов и рёбер при наведении, информативные тултипы для узлов и рёбер.
2. **Графовый движок и алгоритмы (`CoGraph_Graph_Service`):**
   - **Веса связей** (настраиваются в WP Admin): совместный проект (`3.0`), один отдел (`1.5`), общий навык (`0.8`, масштабируется по `min(levelA, levelB) / 5`).
   - **Индекс сотрудника (1–10):** `60%` нормализованная взвешенная степень узла + `40%` средний уровень навыков.
   - **Индекс связности отдела (1–10):** учитывает средний индекс участников, внутреннюю плотность связей и кросс-отдельческие связи.
   - **Уровень команды проекта (1–10):** `40%` средний уровень навыков + `35%` покрытие требуемых навыков + `25%` опыт совместной работы (доля знакомых пар).
   - **Подбор команды (`recommend_team`):** учитывает руководителя, обязательных участников, диапазон размера (`teamSizeMin`–`teamSizeMax`), требуемые навыки и целевой процент новых связей (`newConnectionsPct`).
3. **Точки расширения (WordPress Hooks):**
   - фильтры: `cograph_graph_weights`, `cograph_graph_data`;
   - действия: `cograph_project_created`, `cograph_department_created`, `cograph_employee_created`.
4. **Шорткоды:**
   - `[cograph_network height="600px" filter="all" show_add="1"]`
   - `[cograph_project_graph id="1" height="420px"]`
   - `[cograph_user_graph id="1" height="520px"]`
5. **Интеграция в WP Admin:**
   - меню **«CoGraph»** со статусом подключения к PostgreSQL, формой Settings API (веса рёбер, `company_id`, отображение подписей, опциональное переопределение параметров PG) и живым предпросмотром графа;
   - виджет **«CoGraph — Корпоративный граф (PostgreSQL)»** на главной консоли WordPress.

---

## 🗄️ Архитектура БД

Используются две СУБД с чётким разделением ответственности:

1. **PostgreSQL 16 (`graph`) — исходная схема предметной области (`V1__createDatabase.sql`):**
   - `companies` — компании;
   - `departments` — отделы и их руководители (`head_id`);
   - `users` — сотрудники, роли (`EMPLOYEE`, `DEPARTMENT_HEAD`, `HR_ANALYST`, `ADMIN`), должности, BCrypt-пароли;
   - `skills`, `user_skills` — словарь компетенций и уровни навыков (`1–5`);
   - `projects`, `project_required_skills`, `project_members` — проекты, требуемые компетенции и составы команд;
   - `audit_log` — автоматический журнал операций создания/изменения/удаления из плагина;
   - `user_sessions` — таблица сессий (сохранена в рамках исходной схемы).
2. **MariaDB 11.4 (`cograph_wp`, префикс `cg_`) — служебная БД ядра WordPress:**
   - страницы (`graph`, `history`, `departments`, `account`), настройки сайта, опции плагина (`cograph_graph_settings`), учётные записи администраторов WP.

---

## 📡 REST API (`/wp-json/cograph-graph/v1`)

| Метод | Маршрут | Доступ | Назначение |
|---|---|---|---|
| `GET` | `/health` | открыто | Проверка соединения с PostgreSQL и счётчики таблиц |
| `GET` | `/graph?filter=all\|project\|department&q=&skill_id=` | открыто | Корпоративный граф связей |
| `GET` | `/projects/{id}/graph` | открыто | Граф команды конкретного проекта и расчёт уровня |
| `GET` | `/users/{id}/graph?skill_id=&q=` | открыто | Эго-граф связей сотрудника |
| `POST` | `/recommend-team` | nonce / admin | Предварительный подбор оптимальной команды |
| `GET` | `/departments` | открыто | Список отделов с индексом связности |
| `POST` | `/departments` | nonce / admin | Создание отдела и привязка сотрудников |
| `GET` | `/projects?q=&sort=newest\|oldest\|alpha\|status` | открыто | Список проектов с поиском и сортировкой |
| `GET` | `/projects/{id}` | открыто | Детали и граф проекта |
| `POST` | `/projects` | nonce / admin | Создание проекта с автоматическим подбором команды |
| `POST` | `/projects/{id}/confirm` | nonce / admin | Подтверждение проекта (`PLANNED` → `ACTIVE`) |
| `DELETE` | `/projects/{id}` | nonce / admin | Удаление проекта |
| `GET` | `/users`, `/users/{id}` | открыто | Список и профиль сотрудника (навыки + проекты) |
| `POST`, `PUT` | `/users`, `/users/{id}` | nonce / admin | Добавление сотрудника и редактирование профиля |
| `GET`, `POST` | `/skills` | открыто / nonce | Получение и создание навыков |
| `POST` | `/auth/login`, `/auth/register` | nonce / admin | Вход и регистрация напрямую по таблице `users` (BCrypt) |

---

## 🔒 Безопасность и валидация

- **Защита от SQL-инъекций:** все запросы к PostgreSQL выполняются через подготовленные выражения PDO (`PDO::ATTR_EMULATE_PREPARES => false`).
- **Защита от CSRF:** операции записи проверяют либо права WordPress (`current_user_can('edit_posts')`), либо собственный заголовок `X-CoGraph-Nonce` (`wp_verify_nonce(..., 'cograph_action')`).
- **Санитизация и экранирование:** входные данные очищаются (`sanitize_text_field`, `sanitize_email`, приведение типов и ограничение допустимых значений `enum`), вывод в PHP экранируется (`esc_html`, `esc_attr`, `esc_url`), а в JS — через `esc()`.
- **Пароли:** хеширование `password_hash(..., PASSWORD_BCRYPT)` и проверка `password_verify()`, совместимая с BCrypt-хешами Spring Security.
- **Аудит:** операции создания/обновления/удаления пользователей, отделов и проектов логируются в `audit_log`.

---

## 🎓 Материалы к защите

### Сравнение исходной версии и реализации на WordPress CMS

| Критерий | Исходный `Collective-Graph` | Версия `cms-lab/` |
|---|---|---|
| **Архитектура** | React 19 SPA + Spring Boot + PostgreSQL | WordPress (PHP 8.3) + плагин `cograph-graph` + PostgreSQL |
| **Бэкенд-сервис** | Отдельный Java-контейнер (`graphBackend`) | Не требуется — PHP обращается напрямую к PostgreSQL через `pdo_pgsql` |
| **Граф во фронтенде** | Заглушки (`emp1`–`emp3`) на `ReactFlow` | Реальные данные из PostgreSQL + интерактивный SVG-движок |
| **Оценка команд и отделов** | Случайное число (`random.nextDouble()`) и константа `5d` | Реальный расчёт по навыкам, покрытию и связям в графе |
| **Подбор команды** | Последовательный выбор из `findAll()` | Жадный алгоритм по навыкам и целевому `%` новых связей |
| **Админ-панель** | Отсутствует | `/wp-admin/` (настройки весов, статус БД, виджет, предпросмотр) |

### Сценарий демонстрации

1. Показать запущенные контейнеры (`docker compose ps -a`) и `GET /wp-json/cograph-graph/v1/health`.
2. Открыть http://localhost:8081/ — переключить фильтры **«Все» / «Проект» / «Отдел»**, воспользоваться поиском, подвигать узлы (ЛКМ), перемещаться по полю (ЛКМ/ПКМ), приблизить/отдалить колесом мыши, навести на узел и ребро.
3. Нажать `+`, задать параметры нового проекта, нажать **«Подобрать команду»**, затем **«Создать проект»** — показать, что граф и база PostgreSQL обновились.
4. Перейти в **«История проектов»** (`/history/`), открыть созданный проект, показать граф команды и нажать **«Подтвердить проект»**.
5. Перейти в **«Отделы и сотрудники»** (`/departments/`), развернуть отдел и перейти в профиль сотрудника (`/account/?id=1`), показать навыки, проекты и эго-граф с фильтром по навыку.
6. Открыть **http://localhost:8081/wp-admin/** (`admin` / `cograph_admin`) → **«CoGraph»** и главную консоль с виджетом статистики; изменить вес рёбер и показать пересчёт графа на сайте.
7. Выполнить `docker compose run --rm --entrypoint wp wp-init cograph stats` для демонстрации WP-CLI команды.
