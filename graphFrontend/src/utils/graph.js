import { getGradeColor } from './gradeColor';

export const GRADE_COLORS = {
    red: '#BD2C1E',
    orange: '#DD8233',
    grey: '#8A8FA3',
    cyan: '#5AAFC7',
    blue: '#1B6AD2',
};

export const EDGE_COLORS = {
    project: '#4657FF',
    department: '#5AAFC7',
    skill: 'rgba(2, 7, 58, 0.35)',
};

export const GRAPH_WEIGHTS = {
    project: 3,
    department: 1.5,
    skill: 0.8,
};

const round = (value, digits = 2) => {
    const factor = 10 ** digits;
    return Math.round((Number(value) || 0) * factor) / factor;
};

const lower = (value) => String(value ?? '').toLowerCase();

const pairKey = (a, b) => (Number(a) < Number(b) ? `${a}-${b}` : `${b}-${a}`);

const normalizeSkills = (user) => (
    Array.isArray(user.skills)
        ? user.skills.map((skill) => ({
            id: Number(skill.id),
            name: skill.name,
            level: Number(skill.level ?? skill.grade ?? 1),
        }))
        : []
);

const getMembershipIds = (project) => (
    (project.members || [])
        .map((member) => Number(member.userId ?? member.id ?? member))
        .filter((id) => Number.isFinite(id) && id > 0)
);

/**
 * Строит сетевой граф сотрудников.
 */
export function buildNetworkGraph(data, { filter = 'all', search = '', skillId = null } = {}) {
    const users = data.users || [];
    const departments = data.departments || [];
    const projects = data.projects || [];
    const userMap = new Map(users.map((user) => [Number(user.id), user]));
    const edgeMap = new Map();

    const addEdge = (a, b, type, weight, label) => {
        const first = Number(a);
        const second = Number(b);
        if (!first || !second || first === second || weight <= 0) return;
        if (!userMap.has(first) || !userMap.has(second)) return;

        const key = pairKey(first, second);
        if (!edgeMap.has(key)) {
            const min = Math.min(first, second);
            const max = Math.max(first, second);
            edgeMap.set(key, {
                id: `e-${min}-${max}`,
                source: String(min),
                target: String(max),
                weight: 0,
                types: [],
                sharedProjects: [],
                sharedSkills: [],
                sameDepartment: false,
            });
        }

        const edge = edgeMap.get(key);
        edge.weight += weight;
        if (!edge.types.includes(type)) edge.types.push(type);

        if (type === 'project' && !edge.sharedProjects.includes(label)) {
            edge.sharedProjects.push(label);
        } else if (type === 'skill' && !edge.sharedSkills.includes(label)) {
            edge.sharedSkills.push(label);
        } else if (type === 'department') {
            edge.sameDepartment = true;
        }
    };

    if (filter === 'all' || filter === 'project') {
        projects.forEach((project) => {
            const memberIds = [...new Set(getMembershipIds(project))];
            for (let i = 0; i < memberIds.length; i += 1) {
                for (let j = i + 1; j < memberIds.length; j += 1) {
                    addEdge(memberIds[i], memberIds[j], 'project', GRAPH_WEIGHTS.project, project.name);
                }
            }
        });
    }

    if (filter === 'all' || filter === 'department') {
        const byDepartment = new Map();
        users.forEach((user) => {
            const departmentId = Number(user.departmentId);
            if (!departmentId) return;
            if (!byDepartment.has(departmentId)) byDepartment.set(departmentId, []);
            byDepartment.get(departmentId).push(Number(user.id));
        });
        byDepartment.forEach((ids) => {
            for (let i = 0; i < ids.length; i += 1) {
                for (let j = i + 1; j < ids.length; j += 1) {
                    addEdge(ids[i], ids[j], 'department', GRAPH_WEIGHTS.department, '');
                }
            }
        });
    }

    if (filter === 'all' && GRAPH_WEIGHTS.skill > 0) {
        const bySkill = new Map();
        users.forEach((user) => {
            normalizeSkills(user).forEach((skill) => {
                if (!skill.id) return;
                if (!bySkill.has(skill.id)) bySkill.set(skill.id, []);
                bySkill.get(skill.id).push({
                    uid: Number(user.id),
                    name: skill.name,
                    level: skill.level,
                });
            });
        });
        bySkill.forEach((entries) => {
            for (let i = 0; i < entries.length; i += 1) {
                for (let j = i + 1; j < entries.length; j += 1) {
                    const factor = Math.min(entries[i].level, entries[j].level) / 5;
                    addEdge(entries[i].uid, entries[j].uid, 'skill', GRAPH_WEIGHTS.skill * factor, entries[i].name);
                }
            }
        });
    }

    const degreeWeight = new Map();
    const degreeCount = new Map();
    edgeMap.forEach((edge) => {
        const source = Number(edge.source);
        const target = Number(edge.target);
        degreeWeight.set(source, (degreeWeight.get(source) || 0) + edge.weight);
        degreeWeight.set(target, (degreeWeight.get(target) || 0) + edge.weight);
        degreeCount.set(source, (degreeCount.get(source) || 0) + 1);
        degreeCount.set(target, (degreeCount.get(target) || 0) + 1);
    });
    const maxWeight = Math.max(1, ...degreeWeight.values());
    const normalizedSearch = lower(search.trim());
    const requestedSkillId = Number(skillId) || 0;
    const deptHeadIds = new Set(departments.map((department) => Number(department.headId)).filter(Boolean));
    const projectLeadIds = new Set(projects.map((project) => Number(project.leadId)).filter(Boolean));
    const projectCountByUser = new Map();
    projects.forEach((project) => {
        getMembershipIds(project).forEach((id) => {
            projectCountByUser.set(id, (projectCountByUser.get(id) || 0) + 1);
        });
    });

    const nodes = [];
    const visibleIds = new Set();
    users.forEach((user) => {
        const uid = Number(user.id);
        const userSkills = normalizeSkills(user);
        const skillIds = userSkills.map((skill) => skill.id);
        if (requestedSkillId && !skillIds.includes(requestedSkillId)) return;

        let matches = true;
        if (normalizedSearch) {
            const haystack = lower([
                user.name,
                user.position,
                user.department,
                ...userSkills.map((skill) => skill.name),
            ].join(' '));
            matches = haystack.includes(normalizedSearch);
        }

        const averageSkill = userSkills.length
            ? userSkills.reduce((sum, skill) => sum + skill.level, 0) / userSkills.length
            : 0;
        const normalizedDegree = maxWeight > 0 ? (degreeWeight.get(uid) || 0) / maxWeight : 0;
        const rawGrade = 1 + 9 * (0.6 * normalizedDegree + 0.4 * (averageSkill / 5));
        const grade = round(Math.max(1, Math.min(10, rawGrade)), 1);
        const isLeader = deptHeadIds.has(uid)
            || projectLeadIds.has(uid)
            || user.role === 'ADMIN'
            || user.role === 'DEPARTMENT_HEAD';

        nodes.push({
            id: String(uid),
            userId: uid,
            label: user.name,
            position: user.position || '',
            department: user.department || 'Без отдела',
            departmentId: user.departmentId ? Number(user.departmentId) : null,
            role: user.role,
            isLeader,
            grade,
            gradeColor: getGradeColor(grade),
            connections: degreeCount.get(uid) || 0,
            projectCount: projectCountByUser.get(uid) ?? (user.projects || []).length,
            skills: userSkills,
            highlighted: normalizedSearch ? matches : false,
            dimmed: normalizedSearch ? !matches : false,
        });
        visibleIds.add(String(uid));
    });

    const edges = [];
    edgeMap.forEach((edge) => {
        if (!visibleIds.has(edge.source) || !visibleIds.has(edge.target)) return;
        const primaryType = edge.types.includes('project')
            ? 'project'
            : (edge.types.includes('department') ? 'department' : 'skill');
        edges.push({
            id: edge.id,
            source: edge.source,
            target: edge.target,
            weight: round(edge.weight, 2),
            primaryType,
            types: edge.types,
            sameDepartment: edge.sameDepartment,
            sharedProjects: edge.sharedProjects,
            sharedSkills: edge.sharedSkills,
        });
    });

    return {
        filter,
        search,
        skillId: requestedSkillId || null,
        nodes,
        edges,
        departments: departments.map((department) => ({ id: Number(department.id), name: department.name })),
        skills: (data.skills || []).map((skill) => ({ id: Number(skill.id), name: skill.name })),
        meta: {
            nodeCount: nodes.length,
            edgeCount: edges.length,
            weights: GRAPH_WEIGHTS,
            density: nodes.length > 1
                ? round((2 * edges.length) / (nodes.length * (nodes.length - 1)), 2)
                : 0,
        },
    };
}

/**
 * Граф сотрудника.
 */
export function buildUserGraph(fullGraph, userId, { search = '', skillId = null } = {}) {
    const targetId = String(userId);
    const neighborIds = new Set([targetId]);
    const incidentEdges = [];

    (fullGraph.edges || []).forEach((edge) => {
        if (edge.source === targetId || edge.target === targetId) {
            incidentEdges.push(edge);
            neighborIds.add(edge.source);
            neighborIds.add(edge.target);
        }
    });

    const normalizedSearch = lower(search.trim());
    const requestedSkillId = Number(skillId) || 0;
    const keptIds = new Set();
    const nodes = [];

    (fullGraph.nodes || []).forEach((originalNode) => {
        if (!neighborIds.has(originalNode.id)) return;
        const isCenter = originalNode.id === targetId;
        if (!isCenter && requestedSkillId > 0
            && !(originalNode.skills || []).some((skill) => Number(skill.id) === requestedSkillId)) {
            return;
        }

        const node = {
            ...originalNode,
            isLeader: isCenter,
            isCenter,
        };

        if (normalizedSearch && !isCenter) {
            const haystack = lower(`${node.label} ${node.position} ${node.department}`);
            const matches = haystack.includes(normalizedSearch);
            node.highlighted = matches;
            node.dimmed = !matches;
        }

        nodes.push(node);
        keptIds.add(node.id);
    });

    const edges = incidentEdges.filter((edge) => keptIds.has(edge.source) && keptIds.has(edge.target));

    return {
        userId: Number(userId),
        nodes,
        edges,
        skills: fullGraph.skills || [],
        meta: {
            nodeCount: nodes.length,
            edgeCount: edges.length,
        },
    };
}

/**
 * Граф команды проекта.
 */
export function buildProjectGraph(project, data) {
    if (!project) {
        return { project: null, nodes: [], edges: [], meta: { nodeCount: 0, edgeCount: 0 } };
    }

    const users = data.users || [];
    const projects = data.projects || [];
    const userMap = new Map(users.map((user) => [Number(user.id), user]));
    const leadId = Number(project.leadId) || 0;
    const memberRoles = new Map();
    const memberIds = [];

    (project.members || []).forEach((member) => {
        const uid = Number(member.userId ?? member.id ?? member);
        if (!uid || !userMap.has(uid) || memberIds.includes(uid)) return;
        memberIds.push(uid);
        memberRoles.set(uid, member.role);
    });

    if (leadId && userMap.has(leadId) && !memberIds.includes(leadId)) {
        memberIds.unshift(leadId);
    }

    const nodes = memberIds.map((uid) => {
        const user = userMap.get(uid);
        const userSkills = normalizeSkills(user);
        const averageSkill = userSkills.length
            ? userSkills.reduce((sum, skill) => sum + skill.level, 0) / userSkills.length
            : 2.5;
        const grade = round(Math.max(1, Math.min(10, averageSkill * 2)), 1);
        const isLeader = uid === leadId;
        return {
            id: String(uid),
            userId: uid,
            label: user.name,
            position: memberRoles.get(uid) || user.position || 'Сотрудник',
            department: user.department || 'Без отдела',
            departmentId: user.departmentId ? Number(user.departmentId) : null,
            isLeader,
            grade,
            gradeColor: getGradeColor(grade),
            connections: Math.max(0, memberIds.length - 1),
            projectCount: (user.projects || []).length,
            skills: userSkills,
            highlighted: isLeader,
            dimmed: false,
        };
    });

    const sharedPairs = new Map();
    projects.forEach((otherProject) => {
        if (String(otherProject.id) === String(project.id)) return;
        const ids = [...new Set(getMembershipIds(otherProject))];
        for (let i = 0; i < ids.length; i += 1) {
            for (let j = i + 1; j < ids.length; j += 1) {
                const key = pairKey(ids[i], ids[j]);
                if (!sharedPairs.has(key)) sharedPairs.set(key, []);
                sharedPairs.get(key).push(otherProject.name);
            }
        }
    });

    const edges = [];
    for (let i = 0; i < memberIds.length; i += 1) {
        for (let j = i + 1; j < memberIds.length; j += 1) {
            const a = memberIds[i];
            const b = memberIds[j];
            const isLeadEdge = a === leadId || b === leadId;
            const sharedProjects = sharedPairs.get(pairKey(a, b)) || [];
            if (!isLeadEdge && sharedProjects.length === 0) continue;

            let source = String(a);
            let target = String(b);
            if (isLeadEdge) {
                source = String(leadId);
                target = String(a === leadId ? b : a);
            }

            edges.push({
                id: `pe-${pairKey(a, b)}`,
                source,
                target,
                weight: isLeadEdge ? 3 + sharedProjects.length : sharedProjects.length * 2,
                primaryType: isLeadEdge ? 'project' : 'department',
                types: isLeadEdge ? ['project'] : ['department'],
                sharedProjects,
                sharedSkills: [],
                sameDepartment: false,
            });
        }
    }

    const teamGrade = Number(project.teamGrade ?? 0);

    return {
        project: {
            ...project,
            teamGrade,
            gradeColor: getGradeColor(teamGrade),
        },
        nodes,
        edges,
        meta: {
            nodeCount: nodes.length,
            edgeCount: edges.length,
        },
    };
}

/**
 * Карточки отделов.
 */
export function buildDepartmentCards(data, networkGraph) {
    const users = data.users || [];
    const departments = data.departments || [];
    const gradeByUser = new Map((networkGraph.nodes || []).map((node) => [Number(node.userId), node.grade]));
    const departmentByUser = new Map(users.map((user) => [Number(user.id), Number(user.departmentId) || null]));
    const insideEdges = new Map();
    const crossEdges = new Map();

    (networkGraph.edges || []).forEach((edge) => {
        const first = departmentByUser.get(Number(edge.source)) || null;
        const second = departmentByUser.get(Number(edge.target)) || null;
        if (first !== null && first === second) {
            insideEdges.set(first, (insideEdges.get(first) || 0) + 1);
        } else {
            if (first !== null) crossEdges.set(first, (crossEdges.get(first) || 0) + 1);
            if (second !== null) crossEdges.set(second, (crossEdges.get(second) || 0) + 1);
        }
    });

    return departments.map((department) => {
        const departmentId = Number(department.id);
        const headId = Number(department.headId) || null;
        const sourceUsers = users.filter((user) => Number(user.departmentId) === departmentId);
        const employers = (sourceUsers.length ? sourceUsers : (department.employers || []))
            .map((employee) => {
                const uid = Number(employee.id);
                const isHead = Boolean(headId && uid === headId);
                const grade = gradeByUser.get(uid) ?? 5;
                return {
                    id: uid,
                    name: employee.name,
                    email: employee.email || '',
                    position: employee.position || (isHead ? 'Руководитель отдела' : 'Сотрудник'),
                    isHead,
                    grade,
                    gradeColor: getGradeColor(grade),
                };
            })
            .sort((a, b) => (Number(b.isHead) - Number(a.isHead)) || a.name.localeCompare(b.name, 'ru'));

        const count = employers.length;
        const maxPairs = count > 1 ? (count * (count - 1)) / 2 : 1;
        const internalDensity = Math.min(1, (insideEdges.get(departmentId) || 0) / maxPairs);
        const crossFactor = Math.min(1, (crossEdges.get(departmentId) || 0) / Math.max(1, count * 3));
        const averageGrade = count > 0
            ? employers.reduce((sum, employee) => sum + employee.grade, 0) / count
            : 5;
        const rawGrade = 0.45 * averageGrade + 3.5 * internalDensity + 2 * crossFactor;
        const grade = round(Math.max(1, Math.min(10, rawGrade)), 1);
        const head = employers.find((employee) => employee.isHead);

        return {
            id: departmentId,
            companyId: Number(department.companyId) || null,
            name: department.name,
            headId,
            headName: head?.name || department.headName || 'Не назначен',
            employeeCount: count,
            grade,
            gradeColor: getGradeColor(grade),
            employers,
        };
    });
}

/**
 * Уровень команды 1–10: навыки, покрытие требований и опыт совместной работы.
 */
export function computeTeamGrade(memberIds, data, { requiredSkillIds = [], excludeProjectId = null } = {}) {
    const ids = [...new Set(memberIds.map(Number).filter(Boolean))];
    if (!ids.length) return 1;

    const users = data.users || [];
    const userMap = new Map(users.map((user) => [Number(user.id), user]));
    const projects = data.projects || [];
    const skillTotals = [];
    const coveredSkills = new Set();

    ids.forEach((uid) => {
        const user = userMap.get(uid);
        const skills = user ? normalizeSkills(user) : [];
        if (skills.length) {
            skillTotals.push(skills.reduce((sum, skill) => sum + skill.level, 0) / skills.length);
        }
        skills.forEach((skill) => coveredSkills.add(skill.id));
    });

    const avgSkillScore = skillTotals.length
        ? (skillTotals.reduce((sum, value) => sum + value, 0) / skillTotals.length) / 5
        : 0.5;

    const required = [...new Set(requiredSkillIds.map(Number).filter(Boolean))];
    let coverage = 1;
    if (required.length) {
        coverage = required.filter((skillId) => coveredSkills.has(skillId)).length / required.length;
    }

    const workedPairs = new Set();
    projects.forEach((project) => {
        if (excludeProjectId !== null && String(project.id) === String(excludeProjectId)) return;
        const projectIds = [...new Set(getMembershipIds(project))];
        for (let i = 0; i < projectIds.length; i += 1) {
            for (let j = i + 1; j < projectIds.length; j += 1) {
                workedPairs.add(pairKey(projectIds[i], projectIds[j]));
            }
        }
    });

    let familiarPairs = 0;
    for (let i = 0; i < ids.length; i += 1) {
        for (let j = i + 1; j < ids.length; j += 1) {
            if (workedPairs.has(pairKey(ids[i], ids[j]))) familiarPairs += 1;
        }
    }
    const totalPairs = (ids.length * (ids.length - 1)) / 2;
    const synergy = ids.length > 1 ? familiarPairs / Math.max(1, totalPairs) : 0.6;
    const raw = 1 + 9 * (0.4 * avgSkillScore + 0.35 * coverage + 0.25 * synergy);
    return round(Math.max(1, Math.min(10, raw)), 2);
}

/**
 * Подбор команды (жадный алгоритм по покрытию навыков и доле новых связей).
 */
export function recommendTeam(data, params) {
    const users = data.users || [];
    const projects = data.projects || [];
    const userMap = new Map(users.map((user) => [Number(user.id), user]));
    const leadId = Number(params.leadId) || 0;
    const rawMinSize = params.teamSizeMin === null || params.teamSizeMin === undefined
        ? 3
        : Number(params.teamSizeMin);
    const rawMaxSize = params.teamSizeMax === null || params.teamSizeMax === undefined
        ? 5
        : Number(params.teamSizeMax);
    const minSize = Number.isFinite(rawMinSize) ? Math.max(0, Math.min(99, rawMinSize)) : 3;
    const maxSize = Number.isFinite(rawMaxSize)
        ? Math.max(1, Math.max(minSize, Math.min(99, rawMaxSize)))
        : Math.max(minSize, 5);
    const targetSize = Math.ceil((minSize + maxSize) / 2);
    const targetNewRatio = Math.max(0, Math.min(100, Number(params.newConnectionsPct) || 35)) / 100;
    const mandatoryIds = [...new Set((params.mandatoryIds || []).map(Number).filter(Boolean))];
    const requiredSkillIds = [...new Set(
        (params.requiredSkills || []).map((skill) => Number(skill.skillId ?? skill.id ?? skill)).filter(Boolean),
    )];

    const workedTogether = new Map();
    projects.forEach((project) => {
        const ids = [...new Set(getMembershipIds(project))];
        for (let i = 0; i < ids.length; i += 1) {
            for (let j = i + 1; j < ids.length; j += 1) {
                const key = pairKey(ids[i], ids[j]);
                workedTogether.set(key, (workedTogether.get(key) || 0) + 1);
            }
        }
    });

    const selectedIds = [];
    if (leadId && userMap.has(leadId)) selectedIds.push(leadId);
    mandatoryIds.forEach((id) => {
        if (userMap.has(id) && !selectedIds.includes(id)) selectedIds.push(id);
    });

    while (selectedIds.length < targetSize) {
        const coveredSkills = new Set();
        selectedIds.forEach((id) => {
            const user = userMap.get(id);
            if (user) normalizeSkills(user).forEach((skill) => coveredSkills.add(skill.id));
        });

        let bestId = null;
        let bestScore = -Infinity;
        users.forEach((candidate) => {
            const uid = Number(candidate.id);
            if (selectedIds.includes(uid)) return;
            const skills = normalizeSkills(candidate);
            let skillScore = 0;
            skills.forEach((skill) => {
                const factor = skill.level / 5;
                if (requiredSkillIds.includes(skill.id)) {
                    skillScore += factor * (coveredSkills.has(skill.id) ? 0.5 : 2);
                } else {
                    skillScore += factor * 0.15;
                }
            });

            let newTies = 0;
            selectedIds.forEach((selectedId) => {
                if (!workedTogether.has(pairKey(uid, selectedId))) newTies += 1;
            });
            const candidateNewRatio = selectedIds.length ? newTies / selectedIds.length : 0.5;
            const noveltyBonus = 1 - Math.abs(candidateNewRatio - targetNewRatio);
            const score = skillScore * 1.5 + noveltyBonus * 2;
            if (score > bestScore) {
                bestScore = score;
                bestId = uid;
            }
        });
        if (bestId === null) break;
        selectedIds.push(bestId);
    }

    let pairs = 0;
    let newPairs = 0;
    for (let i = 0; i < selectedIds.length; i += 1) {
        for (let j = i + 1; j < selectedIds.length; j += 1) {
            pairs += 1;
            if (!workedTogether.has(pairKey(selectedIds[i], selectedIds[j]))) newPairs += 1;
        }
    }
    const actualNewConnectPct = pairs > 0 ? Math.round((newPairs / pairs) * 100) : 0;
    const teamGrade = computeTeamGrade(selectedIds, data, { requiredSkillIds });
    const members = selectedIds.map((uid) => {
        const user = userMap.get(uid);
        return {
            id: uid,
            name: user.name,
            position: user.position || 'Сотрудник',
            department: user.department || 'Без отдела',
            isLead: uid === leadId,
            isMandatory: uid === leadId || mandatoryIds.includes(uid),
            skills: normalizeSkills(user),
        };
    });

    return {
        teamSize: members.length,
        teamGrade,
        gradeColor: getGradeColor(teamGrade),
        actualNewConnectPct,
        members,
    };
}
