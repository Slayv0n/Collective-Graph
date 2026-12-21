-- Начальные демо-данные для ИС «CoGraph» (PostgreSQL)
-- Схема таблиц создаётся из 01-schema.sql (V1__createDatabase.sql)

-- Идемпотентная проверка: заполняем только если компаний ещё нет
DO $$
DECLARE
    v_company_id INTEGER;
    v_dep_dev INTEGER;
    v_dep_design INTEGER;
    v_dep_analytics INTEGER;
    v_dep_devops INTEGER;
    v_pw VARCHAR(512) := '$2y$10$wH8mU8b6r1a3V3wN0X/6nO2yY3nW1K6eV7rN2pM0xZ4cL5bK8qR9a'; -- demo hash placeholder

    v_u1 INTEGER; v_u2 INTEGER; v_u3 INTEGER; v_u4 INTEGER;
    v_u5 INTEGER; v_u6 INTEGER; v_u7 INTEGER; v_u8 INTEGER;
    v_u9 INTEGER; v_u10 INTEGER; v_u11 INTEGER; v_u12 INTEGER;

    v_s_java INTEGER; v_s_react INTEGER; v_s_sql INTEGER; v_s_figma INTEGER;
    v_s_ux INTEGER; v_s_python INTEGER; v_s_docker INTEGER; v_s_ml INTEGER;

    v_p1 INTEGER; v_p2 INTEGER; v_p3 INTEGER; v_p4 INTEGER; v_p5 INTEGER;
BEGIN
    IF EXISTS (SELECT 1 FROM companies LIMIT 1) THEN
        RETURN;
    END IF;

    -- 1. Компания
    INSERT INTO companies (name) VALUES ('CoGraph Tech') RETURNING id INTO v_company_id;

    -- 2. Отделы
    INSERT INTO departments (company_id, name) VALUES (v_company_id, 'Разработка') RETURNING id INTO v_dep_dev;
    INSERT INTO departments (company_id, name) VALUES (v_company_id, 'Дизайн и UX') RETURNING id INTO v_dep_design;
    INSERT INTO departments (company_id, name) VALUES (v_company_id, 'Аналитика и данные') RETURNING id INTO v_dep_analytics;
    INSERT INTO departments (company_id, name) VALUES (v_company_id, 'Платформа и DevOps') RETURNING id INTO v_dep_devops;

    -- 3. Сотрудники
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_dev,       'Алексей Соколов',     'a.sokolov@cograph.local',   v_pw, 'DEPARTMENT_HEAD', 'Тимлид разработки') RETURNING id INTO v_u1;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_dev,       'Мария Волкова',       'm.volkova@cograph.local',   v_pw, 'EMPLOYEE',        'Senior Backend-разработчик') RETURNING id INTO v_u2;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_dev,       'Дмитрий Орлов',       'd.orlov@cograph.local',     v_pw, 'EMPLOYEE',        'Frontend-разработчик') RETURNING id INTO v_u3;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_dev,       'Анна Кузнецова',      'a.kuznetsova@cograph.local',v_pw, 'EMPLOYEE',        'Fullstack-разработчик') RETURNING id INTO v_u4;

    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_design,    'Елена Морозова',      'e.morozova@cograph.local',  v_pw, 'DEPARTMENT_HEAD', 'Руководитель дизайна') RETURNING id INTO v_u5;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_design,    'Никита Лебедев',      'n.lebedev@cograph.local',   v_pw, 'EMPLOYEE',        'Product-дизайнер') RETURNING id INTO v_u6;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_design,    'Ольга Смирнова',      'o.smirnova@cograph.local',  v_pw, 'EMPLOYEE',        'UX-исследователь') RETURNING id INTO v_u7;

    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_analytics, 'Сергей Петров',       's.petrov@cograph.local',    v_pw, 'DEPARTMENT_HEAD', 'Главный аналитик') RETURNING id INTO v_u8;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_analytics, 'Екатерина Новикова',  'e.novikova@cograph.local',  v_pw, 'HR_ANALYST',      'HR-аналитик') RETURNING id INTO v_u9;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_analytics, 'Иван Васильев',       'i.vasiliev@cograph.local',  v_pw, 'EMPLOYEE',        'Data Scientist') RETURNING id INTO v_u10;

    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_devops,    'Павел Козлов',        'p.kozlov@cograph.local',    v_pw, 'ADMIN',           'Руководитель платформы') RETURNING id INTO v_u11;
    INSERT INTO users (company_id, department_id, name, email, hash_password, role, position) VALUES
        (v_company_id, v_dep_devops,    'Артём Фёдоров',       'a.fedorov@cograph.local',   v_pw, 'EMPLOYEE',        'DevOps-инженер') RETURNING id INTO v_u12;

    -- Назначаем руководителей отделов
    UPDATE departments SET head_id = v_u1 WHERE id = v_dep_dev;
    UPDATE departments SET head_id = v_u5 WHERE id = v_dep_design;
    UPDATE departments SET head_id = v_u8 WHERE id = v_dep_analytics;
    UPDATE departments SET head_id = v_u11 WHERE id = v_dep_devops;

    -- 4. Навыки
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'Java') RETURNING id INTO v_s_java;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'React') RETURNING id INTO v_s_react;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'PostgreSQL') RETURNING id INTO v_s_sql;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'Figma') RETURNING id INTO v_s_figma;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'UX-исследования') RETURNING id INTO v_s_ux;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'Python') RETURNING id INTO v_s_python;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'Docker') RETURNING id INTO v_s_docker;
    INSERT INTO skills (company_id, name) VALUES (v_company_id, 'ML / Графы') RETURNING id INTO v_s_ml;

    -- 5. Навыки сотрудников (1..5)
    INSERT INTO user_skills (user_id, skill_id, level, assigned_by) VALUES
        (v_u1, v_s_java, 5, v_u11), (v_u1, v_s_sql, 5, v_u11), (v_u1, v_s_docker, 4, v_u11),
        (v_u2, v_s_java, 5, v_u1),  (v_u2, v_s_sql, 4, v_u1),  (v_u2, v_s_python, 3, v_u1),
        (v_u3, v_s_react, 5, v_u1), (v_u3, v_s_figma, 4, v_u5), (v_u3, v_s_ux, 3, v_u5),
        (v_u4, v_s_react, 4, v_u1), (v_u4, v_s_java, 4, v_u1), (v_u4, v_s_sql, 4, v_u1),
        (v_u5, v_s_figma, 5, v_u11),(v_u5, v_s_ux, 5, v_u11),  (v_u5, v_s_react, 3, v_u1),
        (v_u6, v_s_figma, 5, v_u5), (v_u6, v_s_react, 3, v_u5),
        (v_u7, v_s_ux, 5, v_u5),    (v_u7, v_s_python, 3, v_u8),(v_u7, v_s_figma, 3, v_u5),
        (v_u8, v_s_python, 5, v_u11),(v_u8, v_s_sql, 5, v_u11),(v_u8, v_s_ml, 5, v_u11),
        (v_u9, v_s_sql, 4, v_u8),   (v_u9, v_s_ux, 4, v_u5),   (v_u9, v_s_ml, 3, v_u8),
        (v_u10, v_s_python, 5, v_u8),(v_u10, v_s_ml, 5, v_u8), (v_u10, v_s_sql, 4, v_u8),
        (v_u11, v_s_docker, 5, v_u11),(v_u11, v_s_sql, 4, v_u11),(v_u11, v_s_java, 3, v_u1),
        (v_u12, v_s_docker, 5, v_u11),(v_u12, v_s_python, 4, v_u11),(v_u12, v_s_sql, 3, v_u11);

    -- 6. Проекты
    INSERT INTO projects (company_id, lead_id, name, status, team_size, team_grade, start_date, end_date) VALUES
        (v_company_id, v_u1,  'Корпоративный портал CoGraph 2.0', 'ACTIVE',    6, 8.80, '2026-09-01', '2027-02-28') RETURNING id INTO v_p1;
    INSERT INTO projects (company_id, lead_id, name, status, team_size, team_grade, start_date, end_date) VALUES
        (v_company_id, v_u8,  'ML-рекомендатель команд',          'ACTIVE',    5, 9.10, '2026-10-10', '2027-03-15') RETURNING id INTO v_p2;
    INSERT INTO projects (company_id, lead_id, name, status, team_size, team_grade, start_date, end_date) VALUES
        (v_company_id, v_u5,  'Дизайн-система Orion UI',          'COMPLETED', 4, 8.20, '2026-02-01', '2026-07-30') RETURNING id INTO v_p3;
    INSERT INTO projects (company_id, lead_id, name, status, team_size, team_grade, start_date, end_date) VALUES
        (v_company_id, v_u11, 'Облачная миграция CI/CD',          'COMPLETED', 4, 7.90, '2026-04-15', '2026-08-20') RETURNING id INTO v_p4;
    INSERT INTO projects (company_id, lead_id, name, status, team_size, team_grade, start_date, end_date) VALUES
        (v_company_id, v_u2,  'Мобильный кабинет сотрудника',     'PLANNED',   4, 6.70, '2027-01-15', '2027-06-30') RETURNING id INTO v_p5;

    -- 7. Требуемые навыки проектов
    INSERT INTO project_required_skills (project_id, skill_id, min_level) VALUES
        (v_p1, v_s_java, 4), (v_p1, v_s_react, 4), (v_p1, v_s_sql, 4), (v_p1, v_s_figma, 3),
        (v_p2, v_s_python, 4), (v_p2, v_s_ml, 4), (v_p2, v_s_sql, 3),
        (v_p3, v_s_figma, 4), (v_p3, v_s_ux, 4), (v_p3, v_s_react, 3),
        (v_p4, v_s_docker, 4), (v_p4, v_s_sql, 3),
        (v_p5, v_s_react, 4), (v_p5, v_s_figma, 3), (v_p5, v_s_java, 3);

    -- 8. Участники проектов
    INSERT INTO project_members (project_id, user_id, role, is_mandatory) VALUES
        -- Проект 1: CoGraph 2.0
        (v_p1, v_u1, 'DEPARTMENT_HEAD', TRUE),
        (v_p1, v_u2, 'Backend Lead', TRUE),
        (v_p1, v_u3, 'Frontend Lead', TRUE),
        (v_p1, v_u5, 'Design Lead', FALSE),
        (v_p1, v_u9, 'HR-аналитик', FALSE),
        (v_p1, v_u12,'DevOps', FALSE),
        -- Проект 2: ML-рекомендатель
        (v_p2, v_u8, 'Руководитель', TRUE),
        (v_p2, v_u10,'Data Scientist', TRUE),
        (v_p2, v_u2, 'Backend', FALSE),
        (v_p2, v_u9, 'HR-аналитик', FALSE),
        (v_p2, v_u4, 'Fullstack', FALSE),
        -- Проект 3: Orion UI
        (v_p3, v_u5, 'Руководитель', TRUE),
        (v_p3, v_u6, 'Product Designer', TRUE),
        (v_p3, v_u7, 'UX Researcher', TRUE),
        (v_p3, v_u3, 'Frontend', FALSE),
        -- Проект 4: CI/CD
        (v_p4, v_u11,'Руководитель', TRUE),
        (v_p4, v_u12,'DevOps', TRUE),
        (v_p4, v_u1, 'Архитектор', FALSE),
        (v_p4, v_u4, 'Разработчик', FALSE),
        -- Проект 5: Мобильный кабинет (PLANNED)
        (v_p5, v_u2, 'Руководитель', TRUE),
        (v_p5, v_u6, 'Дизайнер', FALSE),
        (v_p5, v_u7, 'UX Researcher', FALSE),
        (v_p5, v_u4, 'Fullstack', TRUE);

    -- 9. Запись в журнал аудита
    INSERT INTO audit_log (user_id, action, entity_type, entity_id, details) VALUES
        (v_u11, 'SEED_INIT', 'company', v_company_id, '{"source":"cms-lab","note":"Initial CoGraph demo dataset"}'::jsonb);
END $$;
