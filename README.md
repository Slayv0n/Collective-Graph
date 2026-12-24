# CoGraph — корпоративный граф связей

Учебный web-проект для визуализации связей сотрудников, отделов и проектов компании.
Фронтенд сделан на **React + Vite**, часть страниц и компонентов пересобрана на **Tailwind CSS**.
Бэкенд — **Spring Boot 4 + PostgreSQL 16 + Flyway**. Дизайн сохранён по эталону CMS-версии из `cms-lab/`.

## Возможности

- интерактивный SVG-граф сотрудников: режимы «Все / Проект / Отдел», поиск, масштаб, перетаскивание узлов, подсветка соседей и тултипы;
- история проектов: поиск, сортировка, карточки, граф команды, изменение статуса из списка по клику на статус, редактирование дат начала и окончания, подтверждение и удаление проекта; при переводе в «Завершено» или «Отменено» дата окончания заполняется автоматически;
- отделы и сотрудники: индекс связности, аккордеон сотрудников, создание отдела;
- профиль сотрудника: редактирование, навыки, проекты и эго-граф связей; добавление навыка в справочник и назначение уровня владения 1–5;
- отделы: создание и редактирование названия, руководителя и состава сотрудников; руководителем можно назначить только сотрудника этого отдела или сотрудника без отдела;
- поисковые поля с выпадающими списками и тегами выбранных сотрудников/навыков во всех модальных окнах;
- создание проекта с предварительным подбором команды;
- вход и регистрация, создание сотрудника;
- гостю показываются пустые страницы с предложением войти или зарегистрироваться; данные компании загружаются только после входа;
- адаптивная вёрстка, SEO-метаданные, `robots.txt`, `sitemap.xml`.

## Стек

| Слой | Технологии |
|---|---|
| Frontend | React 19, React Router 7, Vite 8, Tailwind CSS 4, нативный SVG-рендерер графа |
| Backend | Java 21, Spring Boot 4.1, Spring Web MVC, Spring Data JPA, Spring Security Crypto, Bean Validation |
| БД и миграции | PostgreSQL 16, Flyway (`V1` схема, `V2` демо-данные, `V3` пароли демо-пользователей) |
| Инфраструктура | Docker Compose, nginx, gzip и кэширование статики |
| Тесты и замеры | JUnit 5, Mockito, Spring Boot Test, Lighthouse |

## Архитектура и порты

```text
Браузер
  │  http://localhost/ (FRONTEND_PORT, по умолчанию 80)
  ▼
graph-frontend (nginx)
  ├── /            → React SPA из /usr/share/nginx/html
  └── /api/*       → proxy на graph-backend:8080
                         │
                         ▼
                    graph-backend (Spring Boot)
                         │  JDBC
                         ▼
                    graph-postgres (PostgreSQL 16)
```

| Сервис | Адрес на хосте | Назначение |
|---|---|---|
| Frontend | http://localhost/ | SPA и прокси `/api` |
| Backend API | http://localhost:8080/api | REST API |
| Swagger UI | http://localhost:8080/swagger-ui.html | документация API |
| PostgreSQL | `localhost:5433` | БД `graph` |

Порты и публичный адрес сайта задаются в `.env` (см. `.env.example`).

## Запуск с нуля на другой машине

### Вариант 1. Docker Compose — рекомендуется

Нужны только **Docker Engine / Docker Desktop с Compose v2** и Git. Node.js, Java и PostgreSQL на машине не требуются.

1. Получить проект и перейти в его корень:

   ```bash
   git clone https://github.com/Slayv0n/Collective-Graph.git collective-graph
   cd collective-graph
   ```

2. Создать необязательный файл окружения:

   ```bash
   cp .env.example .env
   ```

   Для локального запуска значения по умолчанию подходят. Если порт 80 занят, укажите, например, `FRONTEND_PORT=8081`. Для публичного домена задайте `VITE_SITE_URL=https://example.ru` — он попадёт в `canonical`, Open Graph, `robots.txt` и `sitemap.xml`.

3. Собрать и запустить стек:

   ```bash
   docker compose up -d --build
   ```

4. Дождаться статуса `healthy`:

   ```bash
   docker compose ps
   ```

   Первый запуск занимает несколько минут: Maven собирает JAR, npm — frontend, PostgreSQL проходит миграции.

5. Открыть в браузере:

   - приложение — http://localhost/ (или `http://localhost:FRONTEND_PORT`);
   - Swagger — http://localhost:8080/swagger-ui.html.

При первом старте Flyway автоматически:

1. создаёт таблицы (`V1__createDatabase.sql`);
2. заполняет демо-данные (`V2__seedDemoData.sql`): 1 компания, 4 отдела, 12 сотрудников, 8 навыков, 5 проектов;
3. задаёт демо-пользователям пароль `demo12345` (`V3__demoPasswords.sql`).

**Демо-вход:** `a.sokolov@cograph.local` / `demo12345`. Остальные сотрудники из демо-набора используют тот же пароль. Регистрация в интерфейсе создаёт новую компанию и администратора.

| Почта | Пароль | Демо-сотрудник |
|---|---|---|
| `a.sokolov@cograph.local` | `demo12345` | Алексей Соколов — руководитель разработки |
| `m.volkova@cograph.local` | `demo12345` | Мария Волкова — Senior Backend-разработчик |
| `e.morozova@cograph.local` | `demo12345` | Елена Морозова — руководитель дизайна |
| `s.petrov@cograph.local` | `demo12345` | Сергей Петров — главный аналитик |

Для гостя все страницы показывают пустое состояние с предложением войти или зарегистрироваться. Демо-данные загружаются автоматически при первом запуске: 12 сотрудников, 4 отдела, 8 навыков, 35 связей «сотрудник–навык» и 5 проектов.

Остановка без потери данных:

```bash
docker compose down
```

Полный сброс БД и повторная чистая установка с демо-данными:

```bash
docker compose down -v
docker compose up -d --build
```

> `down -v` удаляет том PostgreSQL. Команда нужна, только если вы действительно хотите очистить базу.

### Если база уже существовала без демо-данных

Миграция `V2` идемпотентна: она заполняет базу только если таблица компаний пуста. Для существующего тома можно применить seed вручную:

```bash
docker compose cp graphBackend/src/main/resources/db/migrations/V2__seedDemoData.sql postgres:/tmp/seed.sql
docker compose exec postgres psql -U postgres -d graph -f /tmp/seed.sql
docker compose cp graphBackend/src/main/resources/db/migrations/V3__demoPasswords.sql postgres:/tmp/passwords.sql
docker compose exec postgres psql -U postgres -d graph -f /tmp/passwords.sql
```

## Локальная разработка без сборки приложения в Docker

Требования:

- Java 21 (для Maven wrapper);
- Node.js 22 LTS (минимум 20.19+ для Vite 8);
- PostgreSQL 16 — проще всего поднять только контейнер `postgres`.

1. Поднять PostgreSQL:

   ```bash
   docker compose up -d postgres
   ```

2. Запустить бэкенд из каталога `graphBackend`.

   Windows:

   ```powershell
   cd graphBackend
   .\mvnw.cmd spring-boot:run
   ```

   Linux/macOS:

   ```bash
   cd graphBackend
   ./mvnw spring-boot:run
   ```

   Настройки по умолчанию — PostgreSQL `localhost:5433`, БД `graph`, пользователь `postgres/postgres`.

3. Во втором терминале запустить фронтенд:

   ```bash
   cd graphFrontend
   npm ci
   npm run dev
   ```

   Dev-сервер: http://localhost:5173. Vite проксирует `/api` на `http://localhost:8080`. Другой адрес бэкенда можно задать переменной `VITE_API_TARGET`.

4. Production-сборка фронтенда:

   ```bash
   cd graphFrontend
   npm run build
   npm run preview
   ```

## Тесты и проверка

Бэкенд использует реальный PostgreSQL с `localhost:5433` (в том числе для `@SpringBootTest` и замеров). Перед запуском поднимите БД:

```bash
docker compose up -d postgres
```

Полный набор тестов:

```powershell
cd graphBackend
.\mvnw.cmd test
```

Linux/macOS:

```bash
cd graphBackend
./mvnw test
```

На момент подготовки README проходят **77 тестов**: unit-тесты сервисов, контекст Spring Boot, тесты производительности и оптимизационный бенчмарк.

Фронтенд:

```bash
cd graphFrontend
npm ci
npm run lint
npm run build
```

`oxlint` завершился с 0 ошибок. Предупреждения относятся к рекомендациям React Compiler и не блокируют сборку.


## Основные API-маршруты

| Метод | Маршрут | Назначение |
|---|---|---|
| GET | `/api/graph/snapshot?companyId=1` | агрегированный снимок для SPA |
| GET | `/api/users/get/company/{companyId}` | сотрудники компании |
| GET | `/api/users/account/{id}` | профиль, навыки и проекты |
| POST | `/api/users/create`, `/api/users/create-employee` | регистрация / сотрудник |
| PUT | `/api/users/update/{id}` | редактирование профиля |
| POST | `/api/skills/create` | создание навыка в справочнике компании |
| PUT | `/api/users/{userId}/skills/{skillId}` | назначить навык сотруднику или изменить уровень 1–5 |
| DELETE | `/api/users/{userId}/skills/{skillId}` | убрать навык у сотрудника |
| GET | `/api/departments/get/company/{companyId}` | отделы и сотрудники |
| POST | `/api/departments/create` | создание отдела |
| PUT | `/api/departments/update/{id}` | изменение названия, руководителя и состава отдела |
| GET | `/api/projects/get/all`, `/api/projects/get/{id}` | список / карточка проекта |
| POST | `/api/projects/create` | создание проекта и подбор команды |
| POST | `/api/projects/confirm/{id}` | подтверждение проекта |
| PATCH | `/api/projects/{id}/status` | изменение статуса проекта (`PLANNED`, `ACTIVE`, `COMPLETED`, `CANCELLED`, `NOT_ACTIVE`) |
| PATCH | `/api/projects/{id}/dates` | изменение или очистка дат начала и окончания проекта |
| DELETE | `/api/projects/delete/{id}` | удаление проекта |
| POST | `/api/auth/login`, `/api/auth/logout` | вход / выход |

## Структура проекта

```text
collective-graph/
├── docker-compose.yml
├── .env.example
├── README.md
├── docs/performance/                 # Lighthouse JSON и отчёты замеров
├── graphBackend/
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/org/graphbackend/
│       │   ├── controller/           # REST-контроллеры
│       │   ├── service/              # бизнес-логика, GraphSnapshotService
│       │   ├── repository/           # Spring Data JPA
│       │   ├── entities/ dto/ enums/
│       │   └── ...
│       ├── main/resources/db/migrations/  # Flyway V1, V2, V3
│       └── test/java/                # service-тесты и performance-замеры
├── graphFrontend/
│   ├── Dockerfile, nginx.conf, vite.config.js
│   └── src/
│       ├── pages/                    # Graph, History, Department, Account
│       ├── components/               # GraphView, модалки, карточки
│       ├── context/                  # загрузка снимка компании
│       ├── hooks/useSeo.js
│       ├── styles/theme.css, graph.css
│       └── utils/graph.js            # расчёт связей, уровней и рекомендаций
└── cms-lab/                          # справочная CMS-реализация
```

## Возможные проблемы

- **Порт 80 занят.** Измените `FRONTEND_PORT` в `.env`, затем `docker compose up -d`.
- **Контейнер `graph-backend` перезапускается.** Проверьте `docker compose logs backend`. Причина почти всегда — недоступная БД или ошибка миграции.
- **Ошибка Flyway checksum mismatch.** Не редактируйте уже применённые миграции. Для локального экспериментального стенда проще пересоздать том: `docker compose down -v && docker compose up -d --build`.
- **Нужно сбросить только данные.** Остановите стек и удалите том `collective-graph_postgres_data` либо выполните `docker compose down -v`.
- **Долгий первый запуск.** Первый `docker compose build` скачивает Maven/npm-зависимости и базовые образы; последующие сборки используют кэш.

## Проверено

- запуск на чистом PostgreSQL: Flyway применяет 3 миграции, создаёт 12 демо-сотрудников и 5 проектов;
- демо-вход `a.sokolov@cograph.local / demo12345` возвращает JWT;
- `docker compose ps`: backend, frontend и postgres в состоянии `healthy`;
- `GraphSnapshotService` и `/api/graph/snapshot` возвращают 12 пользователей, 4 отдела, 5 проектов и 8 навыков;
- `mvn test`: 77 тестов, 0 ошибок и падений;
- `npm run build` и `npm run lint`: успешно, 0 ошибок линтера;
- Lighthouse: mobile Performance 99–100, SEO 100; desktop Performance 100, SEO 100.
