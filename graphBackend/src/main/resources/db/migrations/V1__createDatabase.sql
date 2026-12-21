-- Миграция V1: создание схемы реляционной БД (PostgreSQL) для ИС «CoGraph»

-- 1. Компании
CREATE TABLE companies (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(256) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Отделы (организационная структура)
CREATE TABLE departments (
    id         SERIAL PRIMARY KEY,
    company_id INTEGER NOT NULL,
    name       VARCHAR(256) NOT NULL,
    head_id    INTEGER, -- руководитель отдела (users.id)

    CONSTRAINT fk_departments_company
        FOREIGN KEY (company_id)
            REFERENCES companies (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE
);

-- 3. Пользователи / сотрудники
CREATE TABLE users (
    id             SERIAL PRIMARY KEY,
    company_id     INTEGER NOT NULL,
    department_id  INTEGER,
    name           VARCHAR(256) NOT NULL,
    email          VARCHAR(256) NOT NULL UNIQUE,
    hash_password  VARCHAR(512),
    role           VARCHAR(64) NOT NULL DEFAULT 'EMPLOYEE',
    position       VARCHAR(256),
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP,

    CONSTRAINT fk_users_company
        FOREIGN KEY (company_id)
            REFERENCES companies (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT fk_users_department
        FOREIGN KEY (department_id)
            REFERENCES departments (id)
            ON UPDATE CASCADE
            ON DELETE SET NULL,

    CONSTRAINT chk_users_role
        CHECK (role IN ('EMPLOYEE', 'DEPARTMENT_HEAD', 'HR_ANALYST', 'ADMIN'))
);

-- 4. Словарь компетенций / навыков
CREATE TABLE skills (
    id          SERIAL PRIMARY KEY,
    company_id  INTEGER,
    name        VARCHAR(256) NOT NULL,

    CONSTRAINT fk_skills_company
        FOREIGN KEY (company_id)
            REFERENCES companies (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT uq_skills_company_name
        UNIQUE (company_id, name)
);

-- 5. Навыки сотрудников
CREATE TABLE user_skills (
    user_id     INTEGER NOT NULL,
    skill_id    INTEGER NOT NULL,
    level       INTEGER NOT NULL,
    assigned_by INTEGER,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, skill_id),

    CONSTRAINT fk_user_skills_user
        FOREIGN KEY (user_id)
            REFERENCES users (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT fk_user_skills_skill
        FOREIGN KEY (skill_id)
            REFERENCES skills (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT fk_user_skills_assigned_by
        FOREIGN KEY (assigned_by)
            REFERENCES users (id)
            ON UPDATE CASCADE
            ON DELETE SET NULL,

    CONSTRAINT chk_user_skills_level
        CHECK (level BETWEEN 1 AND 5)
);

-- 6. Проекты
CREATE TABLE projects (
    id                  SERIAL PRIMARY KEY,
    company_id          INTEGER NOT NULL,
    lead_id             INTEGER,
    name                VARCHAR(256) NOT NULL,
    status              VARCHAR(64) NOT NULL DEFAULT 'PLANNED',
    team_size           INTEGER,
    team_grade          NUMERIC(4, 2),
    start_date          DATE,
    end_date            DATE,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP,

    CONSTRAINT fk_projects_company
        FOREIGN KEY (company_id)
            REFERENCES companies (id)
            ON UPDATE CASCADE
            ON DELETE SET NULL,

    CONSTRAINT chk_projects_status
        CHECK (status IN ('NOT_ACTIVE', 'PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),

    CONSTRAINT chk_projects_team_size
        CHECK (team_size > 0)
);

-- 7. Требуемые навыки проекта
CREATE TABLE project_required_skills (
    project_id INTEGER NOT NULL,
    skill_id   INTEGER NOT NULL,
    min_level  INTEGER NOT NULL DEFAULT 1,

    PRIMARY KEY (project_id, skill_id),

    CONSTRAINT fk_prs_project
        FOREIGN KEY (project_id)
            REFERENCES projects (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT fk_prs_skill
        FOREIGN KEY (skill_id)
            REFERENCES skills (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT chk_prs_min_level
        CHECK (min_level BETWEEN 1 AND 5)
);

-- 8. Участники проектов (команды)
CREATE TABLE project_members (
    project_id    INTEGER NOT NULL,
    user_id       INTEGER NOT NULL,
    role          VARCHAR(128),
    is_mandatory  BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (project_id, user_id),

    CONSTRAINT fk_pm_project
        FOREIGN KEY (project_id)
            REFERENCES projects (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE,

    CONSTRAINT fk_pm_user
        FOREIGN KEY (user_id)
            REFERENCES users (id)
            ON UPDATE CASCADE
            ON DELETE CASCADE
);

-- 9. Журнал аудита действий пользователей
CREATE TABLE audit_log (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER,
    action      VARCHAR(128) NOT NULL,
    entity_type VARCHAR(64),
    entity_id   INTEGER,
    details     JSONB,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
            REFERENCES users (id)
            ON UPDATE CASCADE
            ON DELETE SET NULL
);

--10. Сессии пользователей
CREATE TABLE user_sessions (
                               id          SERIAL PRIMARY KEY,
                               user_id     INTEGER NOT NULL,
                               token_hash  VARCHAR(512) NOT NULL,
                               device_info VARCHAR(256),
                               ip_address  VARCHAR(64),
                               created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

                               CONSTRAINT fk_user_sessions_user
                                   FOREIGN KEY (user_id)
                                       REFERENCES users (id)
                                       ON UPDATE CASCADE
                                       ON DELETE CASCADE
);

CREATE INDEX idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_token_hash ON user_sessions(token_hash);
CREATE INDEX idx_users_company ON users (company_id);
CREATE INDEX idx_users_department ON users (department_id);
CREATE INDEX idx_departments_company ON departments (company_id);
CREATE INDEX idx_skills_company ON skills (company_id);
CREATE INDEX idx_projects_company ON projects (company_id);
CREATE INDEX idx_projects_status ON projects (status);
CREATE INDEX idx_project_members_user ON project_members (user_id);
CREATE INDEX idx_audit_user ON audit_log (user_id);
CREATE INDEX idx_audit_created ON audit_log (created_at);
