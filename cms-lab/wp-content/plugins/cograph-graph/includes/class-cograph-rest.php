<?php
if (!defined('ABSPATH')) {
    exit;
}

/**
 * REST API плагина cograph-graph (/wp-json/cograph-graph/v1/*).
 */
class CoGraph_REST {
    public const NAMESPACE = 'cograph-graph/v1';

    public static function init(): void {
        add_action('rest_api_init', [self::class, 'register_routes']);
    }

    public static function can_write(WP_REST_Request $request): bool {
        if (current_user_can('edit_posts')) {
            return true;
        }
        $nonce = $request->get_header('X-CoGraph-Nonce');
        if ($nonce && wp_verify_nonce($nonce, 'cograph_action')) {
            return true;
        }
        return false;
    }

    public static function register_routes(): void {
        register_rest_route(self::NAMESPACE, '/health', [
            'methods'             => 'GET',
            'callback'            => [self::class, 'health'],
            'permission_callback' => '__return_true',
        ]);

        // Графовые эндпоинты
        register_rest_route(self::NAMESPACE, '/graph', [
            'methods'             => 'GET',
            'callback'            => [self::class, 'get_graph'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NAMESPACE, '/projects/(?P<id>\d+)/graph', [
            'methods'             => 'GET',
            'callback'            => [self::class, 'get_project_graph'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NAMESPACE, '/users/(?P<id>\d+)/graph', [
            'methods'             => 'GET',
            'callback'            => [self::class, 'get_user_graph'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NAMESPACE, '/recommend-team', [
            'methods'             => 'POST',
            'callback'            => [self::class, 'recommend_team'],
            'permission_callback' => [self::class, 'can_write'],
        ]);

        // Отделы
        register_rest_route(self::NAMESPACE, '/departments', [
            [
                'methods'             => 'GET',
                'callback'            => [self::class, 'get_departments'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'POST',
                'callback'            => [self::class, 'create_department'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/departments/(?P<id>\d+)', [
            [
                'methods'             => 'PUT',
                'callback'            => [self::class, 'update_department'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        // Сотрудники / пользователи
        register_rest_route(self::NAMESPACE, '/users', [
            [
                'methods'             => 'GET',
                'callback'            => [self::class, 'get_users'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'POST',
                'callback'            => [self::class, 'create_users'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/users/(?P<id>\d+)', [
            [
                'methods'             => 'GET',
                'callback'            => [self::class, 'get_user'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'PUT',
                'callback'            => [self::class, 'update_user'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/users/(?P<id>\d+)/skills/(?P<skill_id>\d+)', [
            [
                'methods'             => 'PUT',
                'callback'            => [self::class, 'assign_user_skill'],
                'permission_callback' => [self::class, 'can_write'],
            ],
            [
                'methods'             => 'DELETE',
                'callback'            => [self::class, 'remove_user_skill'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        // Проекты
        register_rest_route(self::NAMESPACE, '/projects', [
            [
                'methods'             => 'GET',
                'callback'            => [self::class, 'get_projects'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'POST',
                'callback'            => [self::class, 'create_project'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/projects/(?P<id>\d+)', [
            [
                'methods'             => 'GET',
                'callback'            => [self::class, 'get_project'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'DELETE',
                'callback'            => [self::class, 'delete_project'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/projects/(?P<id>\d+)/confirm', [
            'methods'             => 'POST',
            'callback'            => [self::class, 'confirm_project'],
            'permission_callback' => [self::class, 'can_write'],
        ]);

        register_rest_route(self::NAMESPACE, '/projects/(?P<id>\d+)/status', [
            'methods'             => 'PATCH',
            'callback'            => [self::class, 'update_project_status'],
            'permission_callback' => [self::class, 'can_write'],
        ]);

        register_rest_route(self::NAMESPACE, '/projects/(?P<id>\d+)/dates', [
            'methods'             => 'PATCH',
            'callback'            => [self::class, 'update_project_dates'],
            'permission_callback' => [self::class, 'can_write'],
        ]);

        // Навыки
        register_rest_route(self::NAMESPACE, '/skills', [
            [
                'methods'             => 'GET',
                'callback'            => [self::class, 'get_skills'],
                'permission_callback' => '__return_true',
            ],
            [
                'methods'             => 'POST',
                'callback'            => [self::class, 'create_skill'],
                'permission_callback' => [self::class, 'can_write'],
            ],
        ]);

        // Авторизация / регистрация напрямую по таблице users
        register_rest_route(self::NAMESPACE, '/auth/register', [
            'methods'             => 'POST',
            'callback'            => [self::class, 'auth_register'],
            'permission_callback' => [self::class, 'can_write'],
        ]);

        register_rest_route(self::NAMESPACE, '/auth/login', [
            'methods'             => 'POST',
            'callback'            => [self::class, 'auth_login'],
            'permission_callback' => [self::class, 'can_write'],
        ]);
    }

    private static function handle_error(Throwable $e, int $status = 500): WP_REST_Response {
        return new WP_REST_Response(['message' => $e->getMessage()], $status);
    }

    public static function health(): WP_REST_Response {
        try {
            return new WP_REST_Response(CoGraph_DB::check_health(), 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 503);
        }
    }

    public static function get_graph(WP_REST_Request $request): WP_REST_Response {
        try {
            $filter = sanitize_text_field((string) $request->get_param('filter') ?: 'all');
            $search = sanitize_text_field((string) $request->get_param('q'));
            $skill_id = $request->get_param('skill_id') ? (int) $request->get_param('skill_id') : null;
            return new WP_REST_Response(CoGraph_Graph_Service::build_network_graph($filter, $search, $skill_id), 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function get_project_graph(WP_REST_Request $request): WP_REST_Response {
        try {
            $data = CoGraph_Graph_Service::build_project_graph((int) $request['id']);
            if (!$data) {
                return new WP_REST_Response(['message' => 'Проект не найден'], 404);
            }
            return new WP_REST_Response($data, 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function get_user_graph(WP_REST_Request $request): WP_REST_Response {
        try {
            $search = sanitize_text_field((string) $request->get_param('q'));
            $skill_id = $request->get_param('skill_id') ? (int) $request->get_param('skill_id') : null;
            $data = CoGraph_Graph_Service::build_user_graph((int) $request['id'], $search, $skill_id);
            if (!$data) {
                return new WP_REST_Response(['message' => 'Сотрудник не найден'], 404);
            }
            return new WP_REST_Response($data, 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function recommend_team(WP_REST_Request $request): WP_REST_Response {
        try {
            $params = (array) $request->get_json_params();
            return new WP_REST_Response(CoGraph_Graph_Service::recommend_team($params), 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function get_departments(): WP_REST_Response {
        try {
            return new WP_REST_Response(CoGraph_Graph_Service::get_departments_with_grades(), 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function create_department(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $name = sanitize_text_field($body['name'] ?? '');
            $head_id = (int) ($body['headId'] ?? 0);
            $employer_ids = is_array($body['employersIds'] ?? null) ? array_map('intval', $body['employersIds']) : [];

            if ($name === '' || $head_id <= 0) {
                return new WP_REST_Response(['message' => 'Укажите название отдела и руководителя'], 400);
            }
            $dept = CoGraph_DB::create_department($name, $head_id, $employer_ids);
            do_action('cograph_department_created', $dept);
            return new WP_REST_Response($dept, 201);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function update_department(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $name = sanitize_text_field($body['name'] ?? '');
            $head_id = (int) ($body['headId'] ?? 0);
            $employer_ids = is_array($body['employersIds'] ?? null)
                ? array_map('intval', $body['employersIds'])
                : [];
            if ($name === '' || $head_id <= 0) {
                return new WP_REST_Response(['message' => 'Укажите название отдела и руководителя'], 400);
            }
            $dept = CoGraph_DB::update_department((int) $request['id'], $name, $head_id, $employer_ids);
            do_action('cograph_department_updated', $dept);
            return new WP_REST_Response($dept, 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function get_users(): WP_REST_Response {
        try {
            $users = CoGraph_DB::get_users();
            $skills_rows = CoGraph_DB::get_all_user_skills();
            $skills_map = [];
            foreach ($skills_rows as $s) {
                $skills_map[(int) $s['user_id']][] = [
                    'id'    => (int) $s['skill_id'],
                    'name'  => $s['skill_name'],
                    'grade' => (int) $s['level'],
                ];
            }
            $out = array_map(function ($u) use ($skills_map) {
                $uid = (int) $u['id'];
                return [
                    'id'           => $uid,
                    'name'         => $u['name'],
                    'email'        => $u['email'],
                    'department'   => $u['department_name'],
                    'departmentId' => $u['department_id'] ? (int) $u['department_id'] : null,
                    'role'         => $u['role'],
                    'position'     => $u['position'],
                    'skills'       => $skills_map[$uid] ?? [],
                ];
            }, $users);
            return new WP_REST_Response($out, 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function get_user(WP_REST_Request $request): WP_REST_Response {
        try {
            $uid = (int) $request['id'];
            $user = CoGraph_DB::get_user_by_id($uid);
            if (!$user) {
                return new WP_REST_Response(['message' => 'Сотрудник не найден'], 404);
            }
            $skills_rows = CoGraph_DB::get_all_user_skills((int) $user['company_id']);
            $skills = [];
            foreach ($skills_rows as $s) {
                if ((int) $s['user_id'] === $uid) {
                    $skills[] = [
                        'id'    => (int) $s['skill_id'],
                        'name'  => $s['skill_name'],
                        'grade' => (int) $s['level'],
                    ];
                }
            }
            $all_projects = CoGraph_DB::get_projects((int) $user['company_id']);
            $all_pm = CoGraph_DB::get_all_project_members((int) $user['company_id']);
            $user_pids = [];
            foreach ($all_pm as $pm) {
                if ((int) $pm['user_id'] === $uid) {
                    $user_pids[(int) $pm['project_id']] = true;
                }
            }
            $projects = [];
            foreach ($all_projects as $p) {
                if (isset($user_pids[(int) $p['id']])) {
                    $projects[] = [
                        'id'           => (int) $p['id'],
                        'name'         => $p['name'],
                        'leadName'     => $p['lead_name'] ?: 'Не назначен',
                        'teamQuantity' => (int) ($p['team_size'] ?? 0),
                        'teamGrade'    => $p['team_grade'] !== null ? (float) $p['team_grade'] : 5.0,
                        'gradeColor'   => CoGraph_Graph_Service::get_grade_color((float) ($p['team_grade'] ?? 5)),
                        'startDate'    => $p['start_date'],
                        'endDate'      => $p['end_date'],
                        'status'       => $p['status'],
                    ];
                }
            }

            return new WP_REST_Response([
                'id'           => $uid,
                'name'         => $user['name'],
                'email'        => $user['email'],
                'avatar'       => null,
                'department'   => $user['department_name'],
                'departmentId' => $user['department_id'] ? (int) $user['department_id'] : null,
                'position'     => $user['position'],
                'role'         => $user['role'],
                'skills'       => $skills,
                'projects'     => $projects,
            ], 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function create_users(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $list = isset($body['employers']) && is_array($body['employers']) ? $body['employers'] : [$body];
            $created = [];
            foreach ($list as $item) {
                if (empty($item['email']) || empty($item['name'])) {
                    return new WP_REST_Response(['message' => 'Укажите ФИО и email сотрудника'], 400);
                }
                if (CoGraph_DB::get_user_by_email($item['email'])) {
                    return new WP_REST_Response(['message' => 'Email уже занят: ' . $item['email']], 409);
                }
                $u = CoGraph_DB::create_employee($item);
                do_action('cograph_employee_created', $u);
                $created[] = $u;
            }
            return new WP_REST_Response(['created' => $created], 201);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function update_user(WP_REST_Request $request): WP_REST_Response {
        try {
            $uid = (int) $request['id'];
            $body = (array) $request->get_json_params();
            $name = sanitize_text_field($body['name'] ?? '');
            $email = sanitize_email($body['email'] ?? '');
            $position = isset($body['position']) ? sanitize_text_field($body['position']) : null;
            if ($name === '' || !is_email($email)) {
                return new WP_REST_Response(['message' => 'Укажите корректные имя и email'], 400);
            }
            $updated = CoGraph_DB::update_user($uid, $name, $email, $position);
            if (!$updated) {
                return new WP_REST_Response(['message' => 'Сотрудник не найден'], 404);
            }
            return new WP_REST_Response($updated, 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function assign_user_skill(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $level = (int) ($body['level'] ?? 0);
            if ($level < 1 || $level > 5) {
                return new WP_REST_Response(['message' => 'Уровень владения должен быть от 1 до 5'], 400);
            }
            $skill = CoGraph_DB::assign_user_skill(
                (int) $request['id'],
                (int) $request['skill_id'],
                $level
            );
            return new WP_REST_Response($skill, 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function remove_user_skill(WP_REST_Request $request): WP_REST_Response {
        try {
            $removed = CoGraph_DB::remove_user_skill((int) $request['id'], (int) $request['skill_id']);
            if (!$removed) {
                return new WP_REST_Response(['message' => 'Навык не назначен сотруднику'], 404);
            }
            return new WP_REST_Response(['deleted' => true], 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function get_projects(WP_REST_Request $request): WP_REST_Response {
        try {
            $q = mb_strtolower(trim(sanitize_text_field((string) $request->get_param('q'))));
            $sort = sanitize_text_field((string) $request->get_param('sort') ?: 'newest');
            $projects = CoGraph_DB::get_projects();
            $members = CoGraph_DB::get_all_project_members();
            $count_map = [];
            foreach ($members as $m) {
                $pid = (int) $m['project_id'];
                $count_map[$pid] = ($count_map[$pid] ?? 0) + 1;
            }

            $out = [];
            foreach ($projects as $p) {
                $pid = (int) $p['id'];
                $lead = $p['lead_name'] ?: 'Не назначен';
                if ($q !== '' && mb_strpos(mb_strtolower($p['name'] . ' ' . $lead), $q) === false) {
                    continue;
                }
                $grade = $p['team_grade'] !== null ? (float) $p['team_grade'] : 5.0;
                $out[] = [
                    'id'         => $pid,
                    'name'       => $p['name'],
                    'leadId'     => $p['lead_id'] ? (int) $p['lead_id'] : null,
                    'leadName'   => $lead,
                    'teamSize'   => $count_map[$pid] ?? (int) ($p['team_size'] ?? 0),
                    'teamGrade'  => round($grade, 1),
                    'gradeColor' => CoGraph_Graph_Service::get_grade_color($grade),
                    'startDate'  => $p['start_date'],
                    'endDate'    => $p['end_date'],
                    'status'     => $p['status'],
                ];
            }

            if ($sort === 'oldest') {
                usort($out, fn($a, $b) => $a['id'] <=> $b['id']);
            } elseif ($sort === 'alpha') {
                usort($out, fn($a, $b) => strcmp($a['name'], $b['name']));
            } elseif ($sort === 'status') {
                usort($out, fn($a, $b) => strcmp($a['status'], $b['status']));
            }

            return new WP_REST_Response($out, 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function get_project(WP_REST_Request $request): WP_REST_Response {
        try {
            $graph = CoGraph_Graph_Service::build_project_graph((int) $request['id']);
            if (!$graph) {
                return new WP_REST_Response(['message' => 'Проект не найден'], 404);
            }
            return new WP_REST_Response($graph, 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function create_project(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $name = sanitize_text_field($body['name'] ?? '');
            if ($name === '') {
                return new WP_REST_Response(['message' => 'Укажите название проекта'], 400);
            }
            $min_size = array_key_exists('teamSizeMin', $body) ? (int) $body['teamSizeMin'] : 3;
            $max_size = array_key_exists('teamSizeMax', $body) ? (int) $body['teamSizeMax'] : 5;
            if ($min_size < 0 || $min_size > 99 || $max_size < 0 || $max_size > 99 || $max_size < $min_size) {
                return new WP_REST_Response([
                    'message' => 'Размер команды должен быть от 0 до 99, максимум не меньше минимума',
                ], 400);
            }
            $rec = CoGraph_Graph_Service::recommend_team($body);
            $project = CoGraph_DB::create_project($body, $rec['members'], $rec['teamGrade']);
            do_action('cograph_project_created', $project, $rec);
            return new WP_REST_Response([
                'project'        => $project,
                'recommendation' => $rec,
            ], 201);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function confirm_project(WP_REST_Request $request): WP_REST_Response {
        try {
            $row = CoGraph_DB::confirm_project((int) $request['id']);
            if (!$row) {
                return new WP_REST_Response(['message' => 'Проект не найден'], 404);
            }
            return new WP_REST_Response($row, 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function update_project_status(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $status = strtoupper(sanitize_text_field($body['status'] ?? ''));
            if (!in_array($status, ['NOT_ACTIVE', 'PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'], true)) {
                return new WP_REST_Response(['message' => 'Недопустимый статус проекта'], 400);
            }
            $row = CoGraph_DB::update_project_status((int) $request['id'], $status);
            if (!$row) {
                return new WP_REST_Response(['message' => 'Проект не найден'], 404);
            }
            do_action('cograph_project_status_updated', $row);
            return new WP_REST_Response($row, 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function update_project_dates(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $start = isset($body['startDate']) && trim((string) $body['startDate']) !== ''
                ? sanitize_text_field((string) $body['startDate'])
                : null;
            $end = isset($body['endDate']) && trim((string) $body['endDate']) !== ''
                ? sanitize_text_field((string) $body['endDate'])
                : null;
            $row = CoGraph_DB::update_project_dates((int) $request['id'], $start, $end);
            if (!$row) {
                return new WP_REST_Response(['message' => 'Проект не найден'], 404);
            }
            do_action('cograph_project_dates_updated', $row);
            return new WP_REST_Response($row, 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function delete_project(WP_REST_Request $request): WP_REST_Response {
        try {
            $ok = CoGraph_DB::delete_project((int) $request['id']);
            return new WP_REST_Response(['deleted' => $ok], $ok ? 200 : 404);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function get_skills(): WP_REST_Response {
        try {
            $skills = CoGraph_DB::get_skills();
            return new WP_REST_Response(array_map(fn($s) => [
                'id'   => (int) $s['id'],
                'name' => $s['name'],
            ], $skills), 200);
        } catch (Throwable $e) {
            return self::handle_error($e);
        }
    }

    public static function create_skill(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $name = sanitize_text_field($body['name'] ?? '');
            if ($name === '') {
                return new WP_REST_Response(['message' => 'Укажите название навыка'], 400);
            }
            return new WP_REST_Response(CoGraph_DB::create_skill($name), 201);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function auth_register(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $name = sanitize_text_field($body['name'] ?? '');
            $email = sanitize_email($body['email'] ?? '');
            $password = (string) ($body['password'] ?? '');
            $position = sanitize_text_field($body['position'] ?? 'Сотрудник');

            if ($name === '' || !is_email($email) || strlen($password) < 6) {
                return new WP_REST_Response(['message' => 'Проверьте ФИО, email и пароль (минимум 6 символов)'], 400);
            }
            if (CoGraph_DB::get_user_by_email($email)) {
                return new WP_REST_Response(['message' => 'Пользователь с таким email уже существует'], 409);
            }
            $user = CoGraph_DB::create_employee([
                'name'     => $name,
                'email'    => $email,
                'password' => $password,
                'position' => $position,
                'role'     => 'ADMIN',
            ]);
            return new WP_REST_Response([
                'id'       => (int) $user['id'],
                'name'     => $user['name'],
                'email'    => $user['email'],
                'role'     => $user['role'],
                'position' => $user['position'],
            ], 201);
        } catch (Throwable $e) {
            return self::handle_error($e, 400);
        }
    }

    public static function auth_login(WP_REST_Request $request): WP_REST_Response {
        try {
            $body = (array) $request->get_json_params();
            $email = sanitize_email($body['email'] ?? '');
            $password = (string) ($body['password'] ?? '');
            $user = CoGraph_DB::get_user_by_email($email);
            if (!$user || !password_verify($password, (string) $user['hash_password'])) {
                return new WP_REST_Response(['message' => 'Неверный email или пароль'], 401);
            }
            return new WP_REST_Response([
                'id'       => (int) $user['id'],
                'name'     => $user['name'],
                'email'    => $user['email'],
                'role'     => $user['role'],
                'position' => $user['position'],
            ], 200);
        } catch (Throwable $e) {
            return self::handle_error($e, 500);
        }
    }
}
