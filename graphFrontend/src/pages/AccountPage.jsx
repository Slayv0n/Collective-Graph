import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import penIcon from '../assets/icons/pen.svg';
import plusIcon from '../assets/icons/plus.svg';
import AddSkillModal from '../components/AddSkillModal/AddSkillModal.jsx';
import GraphView from '../components/Graph/GraphView.jsx';
import ProjectDetailModal from '../components/ProjectDetailModal/ProjectDetailModal.jsx';
import { useCompanyData } from '../context/CompanyDataContext';
import { useSeo } from '../hooks/useSeo';
import { formatDateRange, getInitials, getStatusLabel } from '../utils/format';
import { buildUserGraph } from '../utils/graph';
import { getGradeColor } from '../utils/gradeColor';

function AccountPage() {
    const { id: routeId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const userId = Number(routeId || searchParams.get('id') || 1);

    const { accounts, projects, skills, network, loading, error, refresh } = useCompanyData();
    const employee = accounts[userId];
    useSeo({
        title: `${employee?.name || 'Профиль сотрудника'} — CoGraph`,
        description: employee
            ? `Профиль сотрудника ${employee.name}: отдел, навыки, проекты и связи в корпоративном графе.`
            : 'Профиль сотрудника в корпоративном графе CoGraph.',
        path: `/account/${userId}`,
    });

    const [isEditing, setIsEditing] = useState(false);
    const [form, setForm] = useState({ name: '', email: '' });
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [graphSearch, setGraphSearch] = useState('');
    const [graphSkill, setGraphSkill] = useState('');
    const [selectedProjectId, setSelectedProjectId] = useState(null);
    const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);

    useEffect(() => {
        if (!isEditing && employee) {
            setForm({ name: employee.name || '', email: employee.email || '' });
        }
    }, [employee, isEditing]);

    useEffect(() => {
        setIsEditing(false);
        setSaveError('');
        setGraphSearch('');
        setGraphSkill('');
    }, [userId]);

    const accountProjects = useMemo(() => (employee?.projects || []).map((project) => {
        const full = projects.find((item) => String(item.id) === String(project.id));
        const grade = Number(full?.teamGrade ?? project.teamGrade ?? 0);
        return {
            ...project,
            id: Number(project.id ?? full?.id),
            name: project.name || full?.name || 'Без названия',
            leadName: project.leadName || full?.leadName || 'Не назначен',
            teamSize: Number(full?.teamSize ?? project.teamSize ?? project.teamQuantity ?? 0),
            teamGrade: grade,
            startDate: project.startDate || full?.startDate,
            endDate: project.endDate || full?.endDate,
            status: project.status || full?.status || 'ACTIVE',
        };
    }), [employee, projects]);

    const userGraph = useMemo(
        () => buildUserGraph(network, userId, { search: graphSearch, skillId: graphSkill }),
        [network, userId, graphSearch, graphSkill],
    );

    const handleSave = async () => {
        const name = form.name.trim();
        const email = form.email.trim();
        if (!name) {
            setSaveError('Имя обязательно для заполнения');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setSaveError('Некорректный адрес почты');
            return;
        }
        setSaving(true);
        setSaveError('');
        try {
            await api.put(`/users/update/${userId}`, { name, email });
            await refresh({ silent: true });
            setIsEditing(false);
        } catch (requestError) {
            setSaveError(requestError.message || 'Не удалось сохранить изменения');
        } finally {
            setSaving(false);
        }
    };

    if (loading && !employee) {
        return (
            <section className="account-page">
                <div className="empty-card">Загрузка профиля...</div>
            </section>
        );
    }

    if (error && !employee) {
        return (
            <section className="account-page">
                <div className="empty-card error-card">
                    Не удалось загрузить профиль: {error}
                </div>
            </section>
        );
    }

    if (!employee) {
        return (
            <section className="account-page">
                <div className="empty-card">Сотрудник не найден.</div>
            </section>
        );
    }

    return (
        <section className="account-page">
            <div className="account-header">
                <div className="employee-profile-card">
                    <div className="account-avatar">{getInitials(employee.name)}</div>
                    <div className="account-info">
                        <div className="account-name-row">
                            {isEditing ? (
                                <input
                                    type="text"
                                    className="field-input edit-inline"
                                    value={form.name}
                                    onChange={(event) => {
                                        setForm((previous) => ({ ...previous, name: event.target.value }));
                                        if (saveError) setSaveError('');
                                    }}
                                    aria-label="ФИО"
                                />
                            ) : (
                                <h1 className="account-name">{employee.name}</h1>
                            )}
                            {!isEditing && (
                                <button
                                    type="button"
                                    className="icon-btn"
                                    title="Редактировать профиль"
                                    onClick={() => {
                                        setForm({ name: employee.name || '', email: employee.email || '' });
                                        setSaveError('');
                                        setIsEditing(true);
                                    }}
                                >
                                    <img src={penIcon} alt="Редактировать" width="24" height="24" />
                                </button>
                            )}
                        </div>

                        <div className="account-email-row">
                            {isEditing ? (
                                <input
                                    type="email"
                                    className="field-input edit-inline"
                                    value={form.email}
                                    onChange={(event) => {
                                        setForm((previous) => ({ ...previous, email: event.target.value }));
                                        if (saveError) setSaveError('');
                                    }}
                                    aria-label="Email"
                                />
                            ) : (
                                <span className="account-email">{employee.email}</span>
                            )}
                        </div>

                        <div className="account-meta">
                            <span><strong>Отдел:</strong> {employee.department || 'Не назначен'}</span>
                            <span><strong>Должность:</strong> {employee.position || 'Не указана'}</span>
                        </div>

                        {isEditing && (
                            <div className="account-edit-actions">
                                <button type="button" className="btn-primary" onClick={handleSave} disabled={saving}>
                                    {saving ? 'Сохранение...' : 'Сохранить'}
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={() => {
                                        setIsEditing(false);
                                        setSaveError('');
                                    }}
                                    disabled={saving}
                                >
                                    Отмена
                                </button>
                                {saveError && <span className="form-error">{saveError}</span>}
                            </div>
                        )}
                    </div>
                </div>

                <div className="skills-panel">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="section-subtitle" style={{ margin: 0 }}>Навыки</h2>
                        <button
                            type="button"
                            className="btn-outline-pill"
                            onClick={() => setIsAddSkillOpen(true)}
                        >
                            <img src={plusIcon} alt="" width="20" height="20" />
                            <span>Добавить навык</span>
                        </button>
                    </div>
                    <div className="skills-list">
                        {employee.skills?.length ? (
                            employee.skills.map((skill) => (
                                <span
                                    key={skill.id}
                                    className="skill-chip"
                                    style={{ borderColor: `var(--grade-${getGradeColor(2 * skill.level)})` }}
                                >
                                    {skill.name} <strong>{skill.level}</strong>
                                </span>
                            ))
                        ) : (
                            <span className="empty-inline">Навыки не указаны</span>
                        )}
                    </div>
                </div>
            </div>

            <section className="account-section">
                <h2 className="section-subtitle">Проекты</h2>
                <div className="account-projects-list">
                    {accountProjects.length === 0 && (
                        <div className="empty-card">Сотрудник пока не участвует в проектах</div>
                    )}
                    {accountProjects.map((project) => (
                        <article
                            key={project.id}
                            className="account-project-row"
                            onClick={() => setSelectedProjectId(project.id)}
                        >
                            <div>
                                <div className="apr-name">{project.name}</div>
                                <div className="apr-lead">{project.leadName}</div>
                            </div>
                            <div className="apr-metrics">
                                <span title="Размер команды">{project.teamSize} чел.</span>
                                <span
                                    className={`grade-num grade-color-${getGradeColor(project.teamGrade)}`}
                                    title="Уровень команды"
                                >
                                    {project.teamGrade}
                                </span>
                                <span className="apr-dates">
                                    {formatDateRange(project.startDate, project.endDate)}
                                </span>
                                <span className={`status-pill status-${String(project.status).toLowerCase()}`}>
                                    {getStatusLabel(project.status)}
                                </span>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <section className="account-section">
                <h2 className="section-subtitle">Связи сотрудника</h2>
                <GraphView
                    graph={userGraph}
                    mode="user"
                    height={500}
                    skills={skills}
                    skillId={graphSkill}
                    onSkillChange={setGraphSkill}
                    search={graphSearch}
                    onSearchChange={setGraphSearch}
                    loading={loading}
                    emptyText="У сотрудника пока нет связей"
                    onNodeClick={(node) => navigate(`/account/${node.userId}`)}
                />
            </section>

            <ProjectDetailModal
                projectId={selectedProjectId}
                onClose={() => setSelectedProjectId(null)}
                onChanged={() => refresh({ silent: true })}
            />
            <AddSkillModal
                open={isAddSkillOpen}
                onClose={() => setIsAddSkillOpen(false)}
                userId={userId}
                onSaved={() => refresh({ silent: true })}
            />
        </section>
    );
}

export default AccountPage;
