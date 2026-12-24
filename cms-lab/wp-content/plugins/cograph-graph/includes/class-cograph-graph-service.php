<?php
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Графовый сервис CoGraph:
 * - строит реальный граф связей сотрудников (совместные проекты, отделы, общие навыки);
 * - вычисляет индекс связности отделов (1..10) и уровень команды проекта (1..10);
 * - подбирает команду с учётом навыков, обязательных участников и доли новых связей.
 */
class CoGraph_Graph_Service {

    public static function get_grade_color(float $grade): string {
        if ($grade <= 2) return 'red';
        if ($grade <= 4) return 'orange';
        if ($grade <= 6) return 'grey';
        if ($grade <= 8) return 'cyan';
        return 'blue';
    }

    public static function get_weights(): array {
        $s = cograph_graph_get_settings();
        $weights = [
            'project'    => max(0.1, (float) $s['project_weight']),
            'department' => max(0.0, (float) $s['department_weight']),
            'skill'      => max(0.0, (float) $s['skill_weight']),
        ];
        return apply_filters('cograph_graph_weights', $weights);
    }

    /**
     * Загружает нормализованный слепок компании из PostgreSQL.
     */
    private static function load_snapshot(?int $company_id = null): array {
        $users = CoGraph_DB::get_users($company_id);
        $departments = CoGraph_DB::get_departments($company_id);
        $skills = CoGraph_DB::get_skills($company_id);
        $user_skills_rows = CoGraph_DB::get_all_user_skills($company_id);
        $projects = CoGraph_DB::get_projects($company_id);
        $project_members_rows = CoGraph_DB::get_all_project_members($company_id);

        $skills_by_user = [];
        foreach ($user_skills_rows as $r) {
            $uid = (int) $r['user_id'];
            $skills_by_user[$uid][] = [
                'id'    => (int) $r['skill_id'],
                'name'  => $r['skill_name'],
                'level' => (int) $r['level'],
            ];
        }

        $members_by_project = [];
        $projects_by_user = [];
        foreach ($project_members_rows as $r) {
            $pid = (int) $r['project_id'];
            $uid = (int) $r['user_id'];
            $members_by_project[$pid][] = $r;
            $projects_by_user[$uid][] = $r;
        }

        $dept_head_ids = [];
        foreach ($departments as $d) {
            if (!empty($d['head_id'])) {
                $dept_head_ids[(int) $d['head_id']] = true;
            }
        }

        $project_lead_ids = [];
        foreach ($projects as $p) {
            if (!empty($p['lead_id'])) {
                $project_lead_ids[(int) $p['lead_id']] = true;
            }
        }

        return [
            'users'              => $users,
            'departments'        => $departments,
            'skills'             => $skills,
            'skills_by_user'     => $skills_by_user,
            'projects'           => $projects,
            'members_by_project' => $members_by_project,
            'projects_by_user'   => $projects_by_user,
            'dept_head_ids'      => $dept_head_ids,
            'project_lead_ids'   => $project_lead_ids,
        ];
    }

    /**
     * Строит полный граф связей компании с фильтрацией по типу и поиску.
     */
    public static function build_network_graph(string $filter = 'all', string $search = '', ?int $skill_id = null, ?int $company_id = null): array {
        $snap = self::load_snapshot($company_id);
        $weights = self::get_weights();
        $filter = in_array($filter, ['all', 'project', 'department'], true) ? $filter : 'all';
        $search_norm = mb_strtolower(trim($search));

        // Матрица парных связей: "minId-maxId" => [...]
        $pair_edges = [];
        $add_edge = static function (int $a, int $b, string $type, float $w, string $label) use (&$pair_edges): void {
            if ($a === $b || $w <= 0) {
                return;
            }
            $u = min($a, $b);
            $v = max($a, $b);
            $key = "{$u}-{$v}";
            if (!isset($pair_edges[$key])) {
                $pair_edges[$key] = [
                    'id'              => "e-{$u}-{$v}",
                    'source'          => (string) $u,
                    'target'          => (string) $v,
                    'weight'          => 0.0,
                    'types'           => [],
                    'sharedProjects'  => [],
                    'sharedSkills'    => [],
                    'sameDepartment'  => false,
                ];
            }
            $pair_edges[$key]['weight'] += $w;
            if (!in_array($type, $pair_edges[$key]['types'], true)) {
                $pair_edges[$key]['types'][] = $type;
            }
            if ($type === 'project' && !in_array($label, $pair_edges[$key]['sharedProjects'], true)) {
                $pair_edges[$key]['sharedProjects'][] = $label;
            } elseif ($type === 'skill' && !in_array($label, $pair_edges[$key]['sharedSkills'], true)) {
                $pair_edges[$key]['sharedSkills'][] = $label;
            } elseif ($type === 'department') {
                $pair_edges[$key]['sameDepartment'] = true;
            }
        };

        // 1. Рёбра по совместным проектам
        if ($filter === 'all' || $filter === 'project') {
            foreach ($snap['members_by_project'] as $pid => $members) {
                $count = count($members);
                $pname = $members[0]['project_name'] ?? "Проект #{$pid}";
                for ($i = 0; $i < $count; $i++) {
                    for ($j = $i + 1; $j < $count; $j++) {
                        $add_edge((int) $members[$i]['user_id'], (int) $members[$j]['user_id'], 'project', $weights['project'], $pname);
                    }
                }
            }
        }

        // 2. Рёбра внутри отделов
        if ($filter === 'all' || $filter === 'department') {
            $users_by_dept = [];
            foreach ($snap['users'] as $u) {
                if (!empty($u['department_id'])) {
                    $users_by_dept[(int) $u['department_id']][] = (int) $u['id'];
                }
            }
            foreach ($users_by_dept as $did => $uids) {
                $c = count($uids);
                for ($i = 0; $i < $c; $i++) {
                    for ($j = $i + 1; $j < $c; $j++) {
                        $add_edge($uids[$i], $uids[$j], 'department', $weights['department'], (string) $did);
                    }
                }
            }
        }

        // 3. Рёбра по общим навыкам (только в режиме "all")
        if ($filter === 'all' && $weights['skill'] > 0) {
            $users_by_skill = [];
            foreach ($snap['skills_by_user'] as $uid => $uskills) {
                foreach ($uskills as $sk) {
                    $users_by_skill[$sk['id']][] = ['uid' => $uid, 'name' => $sk['name'], 'level' => $sk['level']];
                }
            }
            foreach ($users_by_skill as $sid => $entries) {
                $c = count($entries);
                for ($i = 0; $i < $c; $i++) {
                    for ($j = $i + 1; $j < $c; $j++) {
                        $factor = min($entries[$i]['level'], $entries[$j]['level']) / 5.0;
                        $add_edge($entries[$i]['uid'], $entries[$j]['uid'], 'skill', $weights['skill'] * $factor, $entries[$i]['name']);
                    }
                }
            }
        }

        // Считаем степень связности для каждого узла
        $degree_weight = [];
        $degree_count = [];
        foreach ($pair_edges as $e) {
            $s = (int) $e['source'];
            $t = (int) $e['target'];
            $degree_weight[$s] = ($degree_weight[$s] ?? 0.0) + $e['weight'];
            $degree_weight[$t] = ($degree_weight[$t] ?? 0.0) + $e['weight'];
            $degree_count[$s] = ($degree_count[$s] ?? 0) + 1;
            $degree_count[$t] = ($degree_count[$t] ?? 0) + 1;
        }
        $max_w = !empty($degree_weight) ? max($degree_weight) : 1.0;

        $nodes = [];
        $visible_ids = [];
        foreach ($snap['users'] as $u) {
            $uid = (int) $u['id'];
            $uskills = $snap['skills_by_user'][$uid] ?? [];
            $skill_names = array_column($uskills, 'name');
            $skill_ids = array_column($uskills, 'id');

            // Фильтр по навыку
            if ($skill_id !== null && $skill_id > 0 && !in_array($skill_id, $skill_ids, true)) {
                continue;
            }

            // Поиск по имени, должности, отделу, навыкам
            $matches = true;
            if ($search_norm !== '') {
                $haystack = mb_strtolower($u['name'] . ' ' . ($u['position'] ?? '') . ' ' . ($u['department_name'] ?? '') . ' ' . implode(' ', $skill_names));
                $matches = mb_strpos($haystack, $search_norm) !== false;
            }

            $avg_skill = 0.0;
            if (!empty($uskills)) {
                $avg_skill = array_sum(array_column($uskills, 'level')) / count($uskills);
            }
            $norm_deg = $max_w > 0 ? ($degree_weight[$uid] ?? 0.0) / $max_w : 0.0;
            // Индекс сотрудника (1..10): 60% связность в графе + 40% средний уровень навыков
            $grade = round(max(1.0, min(10.0, 1.0 + 9.0 * (0.6 * $norm_deg + 0.4 * ($avg_skill / 5.0)))), 1);

            $is_leader = isset($snap['dept_head_ids'][$uid]) || isset($snap['project_lead_ids'][$uid]) || $u['role'] === 'ADMIN' || $u['role'] === 'DEPARTMENT_HEAD';

            $nodes[] = [
                'id'           => (string) $uid,
                'userId'       => $uid,
                'label'        => $u['name'],
                'position'     => $u['position'] ?? '',
                'department'   => $u['department_name'] ?? 'Без отдела',
                'departmentId' => $u['department_id'] ? (int) $u['department_id'] : null,
                'role'         => $u['role'],
                'isLeader'     => $is_leader,
                'grade'        => $grade,
                'gradeColor'   => self::get_grade_color($grade),
                'connections'  => $degree_count[$uid] ?? 0,
                'projectCount' => count($snap['projects_by_user'][$uid] ?? []),
                'skills'       => $uskills,
                'highlighted'  => $search_norm !== '' ? $matches : false,
                'dimmed'       => $search_norm !== '' ? !$matches : false,
            ];
            $visible_ids[(string) $uid] = true;
        }

        $edges = [];
        foreach ($pair_edges as $e) {
            if (!isset($visible_ids[$e['source']], $visible_ids[$e['target']])) {
                continue;
            }
            $primary = in_array('project', $e['types'], true)
                ? 'project'
                : (in_array('department', $e['types'], true) ? 'department' : 'skill');
            $edges[] = [
                'id'             => $e['id'],
                'source'         => $e['source'],
                'target'         => $e['target'],
                'weight'         => round($e['weight'], 2),
                'primaryType'    => $primary,
                'types'          => $e['types'],
                'sameDepartment' => $e['sameDepartment'],
                'sharedProjects' => $e['sharedProjects'],
                'sharedSkills'   => $e['sharedSkills'],
            ];
        }

        $result = [
            'filter'      => $filter,
            'search'      => $search,
            'skillId'     => $skill_id,
            'nodes'       => $nodes,
            'edges'       => $edges,
            'departments' => array_map(fn($d) => ['id' => (int) $d['id'], 'name' => $d['name']], $snap['departments']),
            'skills'      => array_map(fn($s) => ['id' => (int) $s['id'], 'name' => $s['name']], $snap['skills']),
            'meta'        => [
                'nodeCount' => count($nodes),
                'edgeCount' => count($edges),
                'weights'   => $weights,
                'density'   => count($nodes) > 1 ? round(2 * count($edges) / (count($nodes) * (count($nodes) - 1)), 2) : 0.0,
            ],
        ];

        return apply_filters('cograph_graph_data', $result, $filter);
    }

    /**
     * Граф конкретной команды проекта.
     */
    public static function build_project_graph(int $project_id): ?array {
        $project = CoGraph_DB::get_project_by_id($project_id);
        if (!$project) {
            return null;
        }
        $snap = self::load_snapshot((int) $project['company_id']);
        $members = $snap['members_by_project'][$project_id] ?? [];
        $lead_id = (int) ($project['lead_id'] ?? 0);

        $member_map = [];
        foreach ($members as $m) {
            $member_map[(int) $m['user_id']] = $m;
        }

        $nodes = [];
        $member_ids = array_keys($member_map);
        $user_lookup = [];
        foreach ($snap['users'] as $u) {
            $user_lookup[(int) $u['id']] = $u;
        }

        foreach ($member_ids as $uid) {
            $u = $user_lookup[$uid] ?? null;
            if (!$u) continue;
            $uskills = $snap['skills_by_user'][$uid] ?? [];
            $avg_skill = !empty($uskills) ? array_sum(array_column($uskills, 'level')) / count($uskills) : 2.5;
            $grade = round(max(1.0, min(10.0, $avg_skill * 2.0)), 1);
            $nodes[] = [
                'id'           => (string) $uid,
                'userId'       => $uid,
                'label'        => $u['name'],
                'position'     => $member_map[$uid]['role'] ?: ($u['position'] ?? ''),
                'department'   => $u['department_name'] ?? 'Без отдела',
                'departmentId' => $u['department_id'] ? (int) $u['department_id'] : null,
                'isLeader'     => $uid === $lead_id,
                'grade'        => $grade,
                'gradeColor'   => self::get_grade_color($grade),
                'connections'  => max(0, count($member_ids) - 1),
                'projectCount' => count($snap['projects_by_user'][$uid] ?? []),
                'skills'       => $uskills,
                'highlighted'  => $uid === $lead_id,
                'dimmed'       => false,
            ];
        }

        // Связи: от руководителя ко всем + существующие совместные связи из других проектов
        $pair_projects = [];
        foreach ($snap['members_by_project'] as $pid => $pmembers) {
            if ($pid === $project_id) continue;
            $pname = $pmembers[0]['project_name'] ?? "Проект #{$pid}";
            $uids = array_map(fn($x) => (int) $x['user_id'], $pmembers);
            for ($i = 0; $i < count($uids); $i++) {
                for ($j = $i + 1; $j < count($uids); $j++) {
                    if (isset($member_map[$uids[$i]], $member_map[$uids[$j]])) {
                        $key = min($uids[$i], $uids[$j]) . '-' . max($uids[$i], $uids[$j]);
                        $pair_projects[$key][] = $pname;
                    }
                }
            }
        }

        $edges = [];
        $seen = [];
        for ($i = 0; $i < count($member_ids); $i++) {
            for ($j = $i + 1; $j < count($member_ids); $j++) {
                $a = $member_ids[$i];
                $b = $member_ids[$j];
                $key = min($a, $b) . '-' . max($a, $b);
                $is_lead_edge = ($a === $lead_id || $b === $lead_id);
                $shared = $pair_projects[$key] ?? [];
                if ($is_lead_edge || !empty($shared)) {
                    $src = ($b === $lead_id) ? $b : $a;
                    $dst = ($b === $lead_id) ? $a : $b;
                    $edges[] = [
                        'id'             => "pe-{$key}",
                        'source'         => (string) $src,
                        'target'         => (string) $dst,
                        'weight'         => $is_lead_edge ? 3.0 + count($shared) : (float) count($shared) * 2.0,
                        'primaryType'    => $is_lead_edge ? 'project' : 'department',
                        'types'          => $is_lead_edge ? ['project'] : ['department'],
                        'sharedProjects' => $shared,
                        'sharedSkills'   => [],
                        'sameDepartment' => false,
                    ];
                    $seen[$key] = true;
                }
            }
        }

        $computed_grade = self::compute_team_grade($member_ids, $project_id, $snap);

        return [
            'project' => [
                'id'              => (int) $project['id'],
                'name'            => $project['name'],
                'status'          => $project['status'],
                'leadId'          => $lead_id,
                'leadName'        => $project['lead_name'] ?? 'Не назначен',
                'teamSize'        => count($member_ids),
                'teamGrade'       => (float) $computed_grade,
                'storedTeamGrade' => $project['team_grade'] !== null ? (float) $project['team_grade'] : null,
                'gradeColor'      => self::get_grade_color($computed_grade),
                'startDate'       => $project['start_date'],
                'endDate'         => $project['end_date'],
                'requiredSkills'  => CoGraph_DB::get_project_required_skills($project_id),
            ],
            'nodes' => $nodes,
            'edges' => $edges,
            'meta'  => [
                'nodeCount' => count($nodes),
                'edgeCount' => count($edges),
            ],
        ];
    }

    /**
     * Эго-граф конкретного сотрудника (его непосредственные связи).
     */
    public static function build_user_graph(int $user_id, string $search = '', ?int $skill_id = null): ?array {
        $user = CoGraph_DB::get_user_by_id($user_id);
        if (!$user) {
            return null;
        }
        $full = self::build_network_graph('all', '', null, (int) $user['company_id']);
        $target_id = (string) $user_id;

        $neighbors = [$target_id => true];
        $edges = [];
        foreach ($full['edges'] as $e) {
            if ($e['source'] === $target_id || $e['target'] === $target_id) {
                $edges[] = $e;
                $neighbors[$e['source']] = true;
                $neighbors[$e['target']] = true;
            }
        }

        $search_norm = mb_strtolower(trim($search));
        $nodes = [];
        $kept = [];
        foreach ($full['nodes'] as $n) {
            if (!isset($neighbors[$n['id']])) {
                continue;
            }
            $is_center = $n['id'] === $target_id;
            if (!$is_center && $skill_id !== null && $skill_id > 0) {
                $has_skill = in_array($skill_id, array_column($n['skills'], 'id'), true);
                if (!$has_skill) continue;
            }
            $n['isLeader'] = $is_center;
            $n['isCenter'] = $is_center;
            if ($search_norm !== '' && !$is_center) {
                $hay = mb_strtolower($n['label'] . ' ' . $n['position'] . ' ' . $n['department']);
                $match = mb_strpos($hay, $search_norm) !== false;
                $n['highlighted'] = $match;
                $n['dimmed'] = !$match;
            }
            $nodes[] = $n;
            $kept[$n['id']] = true;
        }

        $filtered_edges = array_values(array_filter(
            $edges,
            fn($e) => isset($kept[$e['source']], $kept[$e['target']])
        ));

        return [
            'userId' => $user_id,
            'nodes'  => $nodes,
            'edges'  => $filtered_edges,
            'skills' => $full['skills'],
            'meta'   => [
                'nodeCount' => count($nodes),
                'edgeCount' => count($filtered_edges),
            ],
        ];
    }

    /**
     * Возвращает список отделов с реально вычисленным индексом связности (1..10).
     */
    public static function get_departments_with_grades(?int $company_id = null): array {
        $snap = self::load_snapshot($company_id);
        $net = self::build_network_graph('all', '', null, $company_id);

        $grade_by_user = [];
        foreach ($net['nodes'] as $n) {
            $grade_by_user[$n['userId']] = $n['grade'];
        }

        $edges_inside = [];
        $edges_cross = [];
        $dept_of_user = [];
        foreach ($snap['users'] as $u) {
            $dept_of_user[(int) $u['id']] = $u['department_id'] ? (int) $u['department_id'] : null;
        }
        foreach ($net['edges'] as $e) {
            $d1 = $dept_of_user[(int) $e['source']] ?? null;
            $d2 = $dept_of_user[(int) $e['target']] ?? null;
            if ($d1 !== null && $d1 === $d2) {
                $edges_inside[$d1] = ($edges_inside[$d1] ?? 0) + 1;
            } else {
                if ($d1 !== null) $edges_cross[$d1] = ($edges_cross[$d1] ?? 0) + 1;
                if ($d2 !== null) $edges_cross[$d2] = ($edges_cross[$d2] ?? 0) + 1;
            }
        }

        $result = [];
        foreach ($snap['departments'] as $d) {
            $did = (int) $d['id'];
            $employers = [];
            foreach ($snap['users'] as $u) {
                if ((int) ($u['department_id'] ?? 0) === $did) {
                    $uid = (int) $u['id'];
                    $employers[] = [
                        'id'       => $uid,
                        'name'     => $u['name'],
                        'email'    => $u['email'],
                        'position' => $u['position'] ?: ($uid === (int) ($d['head_id'] ?? 0) ? 'Руководитель отдела' : 'Сотрудник'),
                        'isHead'   => $uid === (int) ($d['head_id'] ?? 0),
                        'grade'    => $grade_by_user[$uid] ?? 5.0,
                    ];
                }
            }
            // Руководитель всегда первый
            usort($employers, fn($a, $b) => ($b['isHead'] <=> $a['isHead']) ?: strcmp($a['name'], $b['name']));

            $n = count($employers);
            $max_pairs = $n > 1 ? ($n * ($n - 1) / 2) : 1;
            $internal_density = min(1.0, ($edges_inside[$did] ?? 0) / $max_pairs);
            $cross_factor = min(1.0, ($edges_cross[$did] ?? 0) / max(1, $n * 3));
            $avg_user_grade = $n > 0 ? array_sum(array_column($employers, 'grade')) / $n : 5.0;

            $dept_grade = round(max(1.0, min(10.0, 0.45 * $avg_user_grade + 3.5 * $internal_density + 2.0 * $cross_factor)), 1);

            $result[] = [
                'id'            => $did,
                'companyId'     => (int) $d['company_id'],
                'name'          => $d['name'],
                'headId'        => $d['head_id'] ? (int) $d['head_id'] : null,
                'headName'      => $d['head_name'] ?: 'Не назначен',
                'employeeCount' => $n,
                'grade'         => $dept_grade,
                'gradeColor'    => self::get_grade_color($dept_grade),
                'employers'     => $employers,
            ];
        }
        return $result;
    }

    /**
     * Вычисляет реальный уровень успешности команды проекта (1..10).
     */
    public static function compute_team_grade(array $member_ids, ?int $project_id = null, ?array $snap = null, array $required_skill_ids = []): float {
        $snap = $snap ?? self::load_snapshot();
        $ids = array_values(array_unique(array_map('intval', $member_ids)));
        $count = count($ids);
        if ($count === 0) {
            return 1.0;
        }

        // 1. Средний уровень навыков участников
        $skill_totals = [];
        $covered_skills = [];
        foreach ($ids as $uid) {
            $usk = $snap['skills_by_user'][$uid] ?? [];
            if (!empty($usk)) {
                $skill_totals[] = array_sum(array_column($usk, 'level')) / count($usk);
            }
            foreach ($usk as $s) {
                $covered_skills[$s['id']] = true;
            }
        }
        $avg_skill_score = !empty($skill_totals) ? (array_sum($skill_totals) / count($skill_totals)) / 5.0 : 0.5;

        // 2. Покрытие требуемых навыков
        if (empty($required_skill_ids) && $project_id !== null) {
            $reqs = CoGraph_DB::get_project_required_skills($project_id);
            $required_skill_ids = array_map(fn($r) => (int) $r['skill_id'], $reqs);
        }
        $coverage = 1.0;
        if (!empty($required_skill_ids)) {
            $hit = 0;
            foreach ($required_skill_ids as $sid) {
                if (isset($covered_skills[$sid])) {
                    $hit++;
                }
            }
            $coverage = $hit / count($required_skill_ids);
        }

        // 3. Опыт совместной работы (доля пар, уже работавших вместе)
        $shared_pairs = [];
        foreach ($snap['members_by_project'] as $pid => $pmembers) {
            if ($project_id !== null && $pid === $project_id) {
                continue;
            }
            $puids = array_map(fn($m) => (int) $m['user_id'], $pmembers);
            for ($i = 0; $i < count($puids); $i++) {
                for ($j = $i + 1; $j < count($puids); $j++) {
                    $key = min($puids[$i], $puids[$j]) . '-' . max($puids[$i], $puids[$j]);
                    $shared_pairs[$key] = true;
                }
            }
        }
        $familiar = 0;
        $total_pairs = max(1, $count * ($count - 1) / 2);
        for ($i = 0; $i < $count; $i++) {
            for ($j = $i + 1; $j < $count; $j++) {
                $key = min($ids[$i], $ids[$j]) . '-' . max($ids[$i], $ids[$j]);
                if (isset($shared_pairs[$key])) {
                    $familiar++;
                }
            }
        }
        $synergy = $count > 1 ? $familiar / $total_pairs : 0.6;

        // Итог: 1..10
        $raw = 1.0 + 9.0 * (0.40 * $avg_skill_score + 0.35 * $coverage + 0.25 * $synergy);
        return round(max(1.0, min(10.0, $raw)), 2);
    }

    /**
     * Подбирает оптимальную команду под параметры проекта и процент новых связей.
     */
    public static function recommend_team(array $params): array {
        $company_id = isset($params['companyId']) ? (int) $params['companyId'] : null;
        $snap = self::load_snapshot($company_id);

        $lead_id = (int) ($params['leadId'] ?? 0);
        $min_size = array_key_exists('teamSizeMin', $params)
            ? max(0, min(99, (int) $params['teamSizeMin']))
            : 3;
        $max_size = array_key_exists('teamSizeMax', $params)
            ? max(1, $min_size, min(99, (int) $params['teamSizeMax']))
            : max($min_size, 5);
        $target_size = (int) ceil(($min_size + $max_size) / 2);
        $new_pct = max(0, min(100, (int) ($params['newConnectionsPct'] ?? 35)));

        $mandatory = array_values(array_unique(array_filter(array_map('intval', (array) ($params['mandatoryIds'] ?? [])))));
        $required_skill_ids = array_values(array_unique(array_filter(array_map(function ($s) {
            return is_array($s) ? (int) ($s['skillId'] ?? $s['id'] ?? 0) : (int) $s;
        }, (array) ($params['requiredSkills'] ?? [])))));

        // Существующие совместные пары из прошлых проектов
        $worked_together = [];
        foreach ($snap['members_by_project'] as $pmembers) {
            $puids = array_map(fn($m) => (int) $m['user_id'], $pmembers);
            for ($i = 0; $i < count($puids); $i++) {
                for ($j = $i + 1; $j < count($puids); $j++) {
                    $key = min($puids[$i], $puids[$j]) . '-' . max($puids[$i], $puids[$j]);
                    $worked_together[$key] = ($worked_together[$key] ?? 0) + 1;
                }
            }
        }

        $users_by_id = [];
        foreach ($snap['users'] as $u) {
            $users_by_id[(int) $u['id']] = $u;
        }

        $selected_ids = [];
        if ($lead_id > 0 && isset($users_by_id[$lead_id])) {
            $selected_ids[] = $lead_id;
        }
        foreach ($mandatory as $mid) {
            if (isset($users_by_id[$mid]) && !in_array($mid, $selected_ids, true)) {
                $selected_ids[] = $mid;
            }
        }

        // Жадный подбор кандидатов с балансом покрытия навыков и желаемой доли новых связей
        $target_new_ratio = $new_pct / 100.0;
        while (count($selected_ids) < $target_size) {
            $best_uid = null;
            $best_score = -INF;

            $covered = [];
            foreach ($selected_ids as $sid) {
                foreach ($snap['skills_by_user'][$sid] ?? [] as $sk) {
                    $covered[$sk['id']] = true;
                }
            }

            foreach ($users_by_id as $uid => $u) {
                if (in_array($uid, $selected_ids, true)) {
                    continue;
                }
                $uskills = $snap['skills_by_user'][$uid] ?? [];
                $skill_score = 0.0;
                foreach ($uskills as $sk) {
                    if (in_array($sk['id'], $required_skill_ids, true)) {
                        $skill_score += ($sk['level'] / 5.0) * (isset($covered[$sk['id']]) ? 0.5 : 2.0);
                    } else {
                        $skill_score += ($sk['level'] / 5.0) * 0.15;
                    }
                }

                // Считаем долю новых связей кандидата с текущей группой
                $new_ties = 0;
                foreach ($selected_ids as $sid) {
                    $key = min($uid, $sid) . '-' . max($uid, $sid);
                    if (!isset($worked_together[$key])) {
                        $new_ties++;
                    }
                }
                $candidate_new_ratio = count($selected_ids) > 0 ? $new_ties / count($selected_ids) : 0.5;
                $novelty_bonus = 1.0 - abs($candidate_new_ratio - $target_new_ratio);

                $score = $skill_score * 1.5 + $novelty_bonus * 2.0;
                if ($score > $best_score) {
                    $best_score = $score;
                    $best_uid = $uid;
                }
            }

            if ($best_uid === null) {
                break;
            }
            $selected_ids[] = $best_uid;
        }

        // Реальный % новых связей
        $pairs = 0;
        $new_pairs = 0;
        for ($i = 0; $i < count($selected_ids); $i++) {
            for ($j = $i + 1; $j < count($selected_ids); $j++) {
                $pairs++;
                $key = min($selected_ids[$i], $selected_ids[$j]) . '-' . max($selected_ids[$i], $selected_ids[$j]);
                if (!isset($worked_together[$key])) {
                    $new_pairs++;
                }
            }
        }
        $actual_new_pct = $pairs > 0 ? (int) round(($new_pairs / $pairs) * 100) : 0;
        $team_grade = self::compute_team_grade($selected_ids, null, $snap, $required_skill_ids);

        $members = [];
        foreach ($selected_ids as $uid) {
            $u = $users_by_id[$uid];
            $members[] = [
                'id'          => $uid,
                'name'        => $u['name'],
                'position'    => $u['position'] ?: 'Сотрудник',
                'department'  => $u['department_name'] ?: 'Без отдела',
                'isLead'      => $uid === $lead_id,
                'isMandatory' => $uid === $lead_id || in_array($uid, $mandatory, true),
                'skills'      => $snap['skills_by_user'][$uid] ?? [],
            ];
        }

        return [
            'teamSize'            => count($members),
            'teamGrade'           => $team_grade,
            'gradeColor'          => self::get_grade_color($team_grade),
            'actualNewConnectPct' => $actual_new_pct,
            'members'             => $members,
        ];
    }

    /**
     * Сводка для админ-панели WP и виджета консоли.
     */
    public static function get_summary(): array {
        $health = CoGraph_DB::check_health();
        $net = self::build_network_graph('all');
        $projects = CoGraph_DB::get_projects();
        $avg_grade = 0.0;
        if (!empty($projects)) {
            $grades = array_filter(array_map(fn($p) => $p['team_grade'] !== null ? (float) $p['team_grade'] : null, $projects), fn($g) => $g !== null);
            if (!empty($grades)) {
                $avg_grade = round(array_sum($grades) / count($grades), 2);
            }
        }
        return [
            'health'        => $health,
            'nodeCount'     => $net['meta']['nodeCount'],
            'edgeCount'     => $net['meta']['edgeCount'],
            'density'       => $net['meta']['density'],
            'avgTeamGrade'  => $avg_grade,
        ];
    }
}
