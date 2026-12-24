import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useCompanyData } from '../../context/CompanyDataContext';
import { buildProjectGraph } from '../../utils/graph';
import { formatDateRange } from '../../utils/format';
import GraphView from '../Graph/GraphView.jsx';
import Modal from '../Modal/Modal.jsx';
import ProjectStatusPicker from '../ProjectStatusPicker/ProjectStatusPicker.jsx';

function ProjectDetailModal({ projectId, onClose, onChanged }) {
    const { projects, users, loading } = useCompanyData();
    const navigate = useNavigate();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [editingDates, setEditingDates] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [datesBusy, setDatesBusy] = useState(false);
    const [datesError, setDatesError] = useState('');

    const open = projectId !== null && projectId !== undefined;
    const project = useMemo(
        () => projects.find((item) => String(item.id) === String(projectId)),
        [projects, projectId],
    );

    useEffect(() => {
        if (!open) return;
        setBusy(false);
        setError('');
        setEditingDates(false);
        setDatesBusy(false);
        setDatesError('');
    }, [open, projectId]);

    const graph = useMemo(
        () => buildProjectGraph(project, { users, projects }),
        [project, users, projects],
    );

    const handleConfirm = async () => {
        if (!project) return;
        setBusy(true);
        setError('');
        try {
            await api.post(`/projects/confirm/${project.id}`);
            await onChanged?.();
            onClose();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось подтвердить проект');
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async () => {
        if (!project) return;
        if (!window.confirm('Удалить проект из базы данных?')) return;
        setBusy(true);
        setError('');
        try {
            await api.delete(`/projects/delete/${project.id}`);
            await onChanged?.();
            onClose();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось удалить проект');
        } finally {
            setBusy(false);
        }
    };

    const beginEditDates = () => {
        if (!project) return;
        setStartDate(project.startDate ? String(project.startDate).slice(0, 10) : '');
        setEndDate(project.endDate ? String(project.endDate).slice(0, 10) : '');
        setDatesError('');
        setEditingDates(true);
    };

    const handleSaveDates = async () => {
        if (!project || datesBusy) return;
        if (startDate && endDate && endDate < startDate) {
            setDatesError('Дата окончания не может быть раньше даты начала');
            return;
        }
        setDatesBusy(true);
        setDatesError('');
        try {
            await api.patch(`/projects/${project.id}/dates`, {
                startDate: startDate || null,
                endDate: endDate || null,
            });
            setEditingDates(false);
            await onChanged?.();
        } catch (requestError) {
            setDatesError(requestError.message || 'Не удалось сохранить даты проекта');
        } finally {
            setDatesBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title={project?.name || 'Проект'} size="xl">
            {!project && (
                <div className="empty-card">
                    {loading ? 'Загрузка проекта...' : 'Проект не найден'}
                </div>
            )}

            {project && (
                <div className="project-modal-grid">
                    <div className="project-modal-info">
                        <div className="pm-block">
                            <span className="info-title">Статус</span>
                            <ProjectStatusPicker project={project} onChanged={onChanged} />
                        </div>
                        <div className="pm-block">
                            <span className="info-title">Руководитель</span>
                            <span className="pm-val">{project.leadName || 'Не назначен'}</span>
                        </div>
                        <div className="pm-block">
                            <span className="info-title">Уровень успешности команды</span>
                            <span className={`pm-grade grade-color-${graph.project?.gradeColor || 'grey'}`}>
                                {Number(project.teamGrade ?? 0)} / 10
                            </span>
                        </div>
                        <div className="pm-block">
                            <span className="info-title">Участники</span>
                            <div className="pm-members">
                                {graph.nodes.map((node) => (
                                    <Link
                                        key={node.id}
                                        className="pm-member-link"
                                        to={`/account/${node.userId}`}
                                        onClick={onClose}
                                    >
                                        {node.label}
                                    </Link>
                                ))}
                            </div>
                        </div>
                        <div className="pm-block">
                            <div className="pm-dates-head">
                                <span className="info-title">Сроки</span>
                                {!editingDates && (
                                    <button
                                        type="button"
                                        className="pm-dates-edit-btn"
                                        onClick={beginEditDates}
                                        disabled={busy}
                                    >
                                        Изменить даты
                                    </button>
                                )}
                            </div>
                            {!editingDates ? (
                                <span className="pm-val">{formatDateRange(project.startDate, project.endDate)}</span>
                            ) : (
                                <div className="pm-dates-editor">
                                    <label className="project-date-field">
                                        <span>Начало</span>
                                        <input
                                            type="date"
                                            className="field-input"
                                            value={startDate}
                                            onChange={(event) => setStartDate(event.target.value)}
                                            disabled={datesBusy}
                                        />
                                    </label>
                                    <label className="project-date-field">
                                        <span>Окончание</span>
                                        <input
                                            type="date"
                                            className="field-input"
                                            value={endDate}
                                            onChange={(event) => setEndDate(event.target.value)}
                                            disabled={datesBusy}
                                        />
                                    </label>
                                    <div className="pm-dates-actions">
                                        <button
                                            type="button"
                                            className="btn-primary pm-dates-save"
                                            onClick={handleSaveDates}
                                            disabled={datesBusy || busy}
                                        >
                                            {datesBusy ? 'Сохранение…' : 'Сохранить'}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-secondary pm-dates-cancel"
                                            onClick={() => {
                                                setEditingDates(false);
                                                setDatesError('');
                                            }}
                                            disabled={datesBusy}
                                        >
                                            Отмена
                                        </button>
                                    </div>
                                    {datesError && <span className="form-error">{datesError}</span>}
                                </div>
                            )}
                        </div>
                        <div className="pm-actions">
                            {project.status === 'PLANNED' && (
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={handleConfirm}
                                    disabled={busy}
                                >
                                    Подтвердить проект
                                </button>
                            )}
                            <button
                                type="button"
                                className="btn-danger-outline"
                                onClick={handleDelete}
                                disabled={busy}
                            >
                                Удалить
                            </button>
                            {error && <span className="form-error">{error}</span>}
                        </div>
                    </div>

                    <div className="project-modal-graph">
                        <GraphView
                            graph={graph}
                            mode="project"
                            height={430}
                            compact
                            showSearch={false}
                            emptyText="В команде пока нет участников"
                            onNodeClick={(node) => {
                                onClose?.();
                                navigate(`/account/${node.userId}`);
                            }}
                        />
                    </div>
                </div>
            )}
        </Modal>
    );
}

export default ProjectDetailModal;
