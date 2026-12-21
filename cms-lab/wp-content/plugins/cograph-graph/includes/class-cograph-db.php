<?php
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Прямое подключение к исходной PostgreSQL БД Collective-Graph (без Spring Boot).
 */
class CoGraph_DB {
    private static ?PDO $pdo = null;

    public static function get_connection_config(): array {
        $settings = cograph_graph_get_settings();
        return [
            'host'     => $settings['pg_host'] !== '' ? $settings['pg_host'] : (getenv('COGRAPH_PG_HOST') ?: 'postgres'),
            'port'     => $settings['pg_port'] !== '' ? $settings['pg_port'] : (getenv('COGRAPH_PG_PORT') ?: '5432'),
            'dbname'   => $settings['pg_db'] !== '' ? $settings['pg_db'] : (getenv('COGRAPH_PG_DB') ?: 'graph'),
            'user'     => $settings['pg_user'] !== '' ? $settings['pg_user'] : (getenv('COGRAPH_PG_USER') ?: 'postgres'),
            'password' => $settings['pg_password'] !== '' ? $settings['pg_password'] : (getenv('COGRAPH_PG_PASSWORD') ?: 'postgres'),
        ];
    }

    public static function pdo(): PDO {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }
        $cfg = self::get_connection_config();
        $dsn = sprintf('pgsql:host=%s;port=%s;dbname=%s', $cfg['host'], $cfg['port'], $cfg['dbname']);
        self::$pdo = new PDO($dsn, $cfg['user'], $cfg['password'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
            PDO::ATTR_TIMEOUT            => 5,
        ]);
        return self::$pdo;
    }

    public static function get_company_id(?int $override = null): int {
        if ($override !== null && $override > 0) {
            return $override;
        }
        $settings = cograph_graph_get_settings();
        return max(1, (int) $settings['company_id']);
    }

    public static function check_health(): array {
        $pdo = self::pdo();
        $tables = ['companies', 'departments', 'users', 'skills', 'user_skills', 'projects', 'project_members', 'project_required_skills', 'audit_log'];
        $counts = [];
        foreach ($tables as $t) {
            $counts[$t] = (int) $pdo->query("SELECT COUNT(*) FROM {$t}")->fetchColumn();
        }
        return [
            'status'   => 'ok',
            'driver'   => 'pgsql',
            'counts'   => $counts,
            'database' => self::get_connection_config()['dbname'],
        ];
    }

    public static function get_companies(): array {
        return self::pdo()->query('SELECT id, name, created_at FROM companies ORDER BY id ASC')->fetchAll();
    }

    public static function get_departments(?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'SELECT d.id, d.company_id, d.name, d.head_id, u.name AS head_name
             FROM departments d
             LEFT JOIN users u ON u.id = d.head_id
             WHERE d.company_id = :cid
             ORDER BY d.id ASC'
        );
        $stmt->execute([':cid' => $cid]);
        return $stmt->fetchAll();
    }

    public static function get_users(?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'SELECT u.id, u.company_id, u.department_id, d.name AS department_name,
                    u.name, u.email, u.role, u.position, u.created_at, u.updated_at
             FROM users u
             LEFT JOIN departments d ON d.id = u.department_id
             WHERE u.company_id = :cid
             ORDER BY u.id ASC'
        );
        $stmt->execute([':cid' => $cid]);
        return $stmt->fetchAll();
    }

    public static function get_user_by_id(int $user_id): ?array {
        $stmt = self::pdo()->prepare(
            'SELECT u.id, u.company_id, u.department_id, d.name AS department_name,
                    u.name, u.email, u.role, u.position, u.created_at, u.updated_at
             FROM users u
             LEFT JOIN departments d ON d.id = u.department_id
             WHERE u.id = :id'
        );
        $stmt->execute([':id' => $user_id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function get_user_by_email(string $email): ?array {
        $stmt = self::pdo()->prepare(
            'SELECT id, company_id, department_id, name, email, hash_password, role, position
             FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1'
        );
        $stmt->execute([':email' => $email]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function get_skills(?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'SELECT id, company_id, name FROM skills
             WHERE company_id = :cid OR company_id IS NULL
             ORDER BY name ASC'
        );
        $stmt->execute([':cid' => $cid]);
        return $stmt->fetchAll();
    }

    public static function get_all_user_skills(?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'SELECT us.user_id, us.skill_id, s.name AS skill_name, us.level
             FROM user_skills us
             JOIN users u ON u.id = us.user_id
             JOIN skills s ON s.id = us.skill_id
             WHERE u.company_id = :cid
             ORDER BY us.level DESC, s.name ASC'
        );
        $stmt->execute([':cid' => $cid]);
        return $stmt->fetchAll();
    }

    public static function get_projects(?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'SELECT p.id, p.company_id, p.lead_id, u.name AS lead_name, p.name, p.status,
                    p.team_size, p.team_grade, p.start_date, p.end_date, p.created_at, p.updated_at
             FROM projects p
             LEFT JOIN users u ON u.id = p.lead_id
             WHERE p.company_id = :cid
             ORDER BY p.created_at DESC, p.id DESC'
        );
        $stmt->execute([':cid' => $cid]);
        return $stmt->fetchAll();
    }

    public static function get_project_by_id(int $project_id): ?array {
        $stmt = self::pdo()->prepare(
            'SELECT p.id, p.company_id, p.lead_id, u.name AS lead_name, p.name, p.status,
                    p.team_size, p.team_grade, p.start_date, p.end_date, p.created_at, p.updated_at
             FROM projects p
             LEFT JOIN users u ON u.id = p.lead_id
             WHERE p.id = :id'
        );
        $stmt->execute([':id' => $project_id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function get_all_project_members(?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'SELECT pm.project_id, pm.user_id, pm.role, pm.is_mandatory, pm.joined_at,
                    u.name AS user_name, u.position, u.department_id, p.name AS project_name, p.status AS project_status
             FROM project_members pm
             JOIN projects p ON p.id = pm.project_id
             JOIN users u ON u.id = pm.user_id
             WHERE p.company_id = :cid
             ORDER BY pm.project_id ASC, pm.is_mandatory DESC, u.name ASC'
        );
        $stmt->execute([':cid' => $cid]);
        return $stmt->fetchAll();
    }

    public static function get_project_required_skills(int $project_id): array {
        $stmt = self::pdo()->prepare(
            'SELECT prs.project_id, prs.skill_id, s.name AS skill_name, prs.min_level
             FROM project_required_skills prs
             JOIN skills s ON s.id = prs.skill_id
             WHERE prs.project_id = :pid
             ORDER BY prs.min_level DESC, s.name ASC'
        );
        $stmt->execute([':pid' => $project_id]);
        return $stmt->fetchAll();
    }

    public static function log_audit(?int $user_id, string $action, string $entity_type, ?int $entity_id, array $details = []): void {
        try {
            $stmt = self::pdo()->prepare(
                'INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
                 VALUES (:uid, :action, :etype, :eid, :details::jsonb)'
            );
            $stmt->execute([
                ':uid'     => $user_id,
                ':action'  => $action,
                ':etype'   => $entity_type,
                ':eid'     => $entity_id,
                ':details' => wp_json_encode($details, JSON_UNESCAPED_UNICODE),
            ]);
        } catch (Throwable $e) {
            // Не прерываем основную операцию из-за журнала аудита
        }
    }

    public static function create_employee(array $data): array {
        $cid = self::get_company_id(isset($data['companyId']) ? (int) $data['companyId'] : null);
        $email = sanitize_email($data['email'] ?? '');
        $name = sanitize_text_field($data['name'] ?? '');
        $position = sanitize_text_field($data['position'] ?? '');
        $department_id = !empty($data['departmentId']) ? (int) $data['departmentId'] : null;
        $raw_role = $data['role'] ?? 'EMPLOYEE';
        $role = in_array($raw_role, ['EMPLOYEE', 'DEPARTMENT_HEAD', 'HR_ANALYST', 'ADMIN'], true)
            ? $raw_role
            : 'EMPLOYEE';
        $password = (string) ($data['password'] ?? wp_generate_password(12, true));
        $hash = password_hash($password, PASSWORD_BCRYPT);

        $stmt = self::pdo()->prepare(
            'INSERT INTO users (company_id, department_id, name, email, hash_password, role, position)
             VALUES (:cid, :did, :name, :email, :hash, :role, :pos)
             RETURNING id, company_id, department_id, name, email, role, position'
        );
        $stmt->execute([
            ':cid'   => $cid,
            ':did'   => $department_id,
            ':name'  => $name,
            ':email' => $email,
            ':hash'  => $hash,
            ':role'  => $role,
            ':pos'   => $position,
        ]);
        $row = $stmt->fetch();
        self::log_audit(null, 'CREATE_USER', 'user', (int) $row['id'], ['email' => $email, 'role' => $role]);
        return $row;
    }

    public static function update_user(int $user_id, string $name, string $email, ?string $position = null): ?array {
        $fields = ['name = :name', 'email = :email', 'updated_at = CURRENT_TIMESTAMP'];
        $params = [':id' => $user_id, ':name' => $name, ':email' => $email];
        if ($position !== null) {
            $fields[] = 'position = :pos';
            $params[':pos'] = $position;
        }
        $sql = 'UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = :id RETURNING id, company_id, department_id, name, email, role, position';
        $stmt = self::pdo()->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        if ($row) {
            self::log_audit($user_id, 'UPDATE_USER', 'user', $user_id, ['name' => $name, 'email' => $email]);
        }
        return $row ?: null;
    }

    public static function create_department(string $name, int $head_id, array $employer_ids, ?int $company_id = null): array {
        $pdo = self::pdo();
        $cid = self::get_company_id($company_id);
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO departments (company_id, name, head_id)
                 VALUES (:cid, :name, :head_id)
                 RETURNING id, company_id, name, head_id'
            );
            $stmt->execute([
                ':cid'     => $cid,
                ':name'    => $name,
                ':head_id' => $head_id,
            ]);
            $dept = $stmt->fetch();
            $dept_id = (int) $dept['id'];

            $all_ids = array_values(array_unique(array_merge([$head_id], array_map('intval', $employer_ids))));
            if (!empty($all_ids)) {
                $upd = $pdo->prepare('UPDATE users SET department_id = :did, updated_at = CURRENT_TIMESTAMP WHERE id = :uid AND company_id = :cid');
                foreach ($all_ids as $uid) {
                    if ($uid > 0) {
                        $upd->execute([':did' => $dept_id, ':uid' => $uid, ':cid' => $cid]);
                    }
                }
            }
            $pdo->commit();
            self::log_audit($head_id, 'CREATE_DEPARTMENT', 'department', $dept_id, ['name' => $name, 'members' => count($all_ids)]);
            return $dept;
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function create_project(array $payload, array $selected_members, float $team_grade): array {
        $pdo = self::pdo();
        $cid = self::get_company_id(isset($payload['companyId']) ? (int) $payload['companyId'] : null);
        $lead_id = (int) ($payload['leadId'] ?? 0);
        $name = sanitize_text_field($payload['name'] ?? '');
        $raw_status = $payload['status'] ?? 'PLANNED';
        $status = in_array($raw_status, ['NOT_ACTIVE', 'PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'], true)
            ? $raw_status
            : 'PLANNED';
        $team_size = max(1, count($selected_members));
        $start_date = !empty($payload['startDate']) ? $payload['startDate'] : null;
        $end_date = !empty($payload['endDate']) ? $payload['endDate'] : null;

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO projects (company_id, lead_id, name, status, team_size, team_grade, start_date, end_date)
                 VALUES (:cid, :lead, :name, :status, :tsize, :tgrade, :sdate, :edate)
                 RETURNING id, company_id, lead_id, name, status, team_size, team_grade, start_date, end_date'
            );
            $stmt->execute([
                ':cid'    => $cid,
                ':lead'   => $lead_id ?: null,
                ':name'   => $name,
                ':status' => $status,
                ':tsize'  => $team_size,
                ':tgrade' => round($team_grade, 2),
                ':sdate'  => $start_date,
                ':edate'  => $end_date,
            ]);
            $project = $stmt->fetch();
            $pid = (int) $project['id'];

            $pm_stmt = $pdo->prepare(
                'INSERT INTO project_members (project_id, user_id, role, is_mandatory)
                 VALUES (:pid, :uid, :role, :mandatory)'
            );
            foreach ($selected_members as $member) {
                $pm_stmt->execute([
                    ':pid'       => $pid,
                    ':uid'       => (int) $member['id'],
                    ':role'      => $member['projectRole'] ?? ($member['position'] ?: $member['role']),
                    ':mandatory' => !empty($member['isMandatory']) ? 'true' : 'false',
                ]);
            }

            if (!empty($payload['requiredSkills']) && is_array($payload['requiredSkills'])) {
                $prs_stmt = $pdo->prepare(
                    'INSERT INTO project_required_skills (project_id, skill_id, min_level)
                     VALUES (:pid, :sid, :lvl)
                     ON CONFLICT (project_id, skill_id) DO UPDATE SET min_level = EXCLUDED.min_level'
                );
                foreach ($payload['requiredSkills'] as $rs) {
                    $sid = (int) ($rs['skillId'] ?? $rs);
                    $lvl = max(1, min(5, (int) ($rs['minLevel'] ?? 3)));
                    if ($sid > 0) {
                        $prs_stmt->execute([':pid' => $pid, ':sid' => $sid, ':lvl' => $lvl]);
                    }
                }
            }

            $pdo->commit();
            self::log_audit($lead_id ?: null, 'CREATE_PROJECT', 'project', $pid, ['name' => $name, 'team_size' => $team_size, 'team_grade' => round($team_grade, 2)]);
            return $project;
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function confirm_project(int $project_id): ?array {
        $stmt = self::pdo()->prepare(
            "UPDATE projects
             SET status = 'ACTIVE', start_date = COALESCE(start_date, CURRENT_DATE), updated_at = CURRENT_TIMESTAMP
             WHERE id = :id
             RETURNING id, company_id, lead_id, name, status, team_size, team_grade, start_date, end_date"
        );
        $stmt->execute([':id' => $project_id]);
        $row = $stmt->fetch();
        if ($row) {
            self::log_audit($row['lead_id'] ? (int) $row['lead_id'] : null, 'CONFIRM_PROJECT', 'project', $project_id, ['status' => 'ACTIVE']);
        }
        return $row ?: null;
    }

    public static function delete_project(int $project_id): bool {
        $stmt = self::pdo()->prepare('DELETE FROM projects WHERE id = :id');
        $stmt->execute([':id' => $project_id]);
        if ($stmt->rowCount() > 0) {
            self::log_audit(null, 'DELETE_PROJECT', 'project', $project_id, []);
            return true;
        }
        return false;
    }

    public static function create_skill(string $name, ?int $company_id = null): array {
        $cid = self::get_company_id($company_id);
        $stmt = self::pdo()->prepare(
            'INSERT INTO skills (company_id, name) VALUES (:cid, :name)
             RETURNING id, company_id, name'
        );
        $stmt->execute([':cid' => $cid, ':name' => $name]);
        return $stmt->fetch();
    }
}
