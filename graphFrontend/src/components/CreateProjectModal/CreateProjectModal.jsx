import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import { useCompanyData } from '../../context/CompanyDataContext';
import { recommendTeam } from '../../utils/graph';
import Modal from '../Modal/Modal.jsx';
import SelectDropdown from '../SelectDropdown/SelectDropdown.jsx';

const createEmptyForm = (leadId = '') => ({
    name: '',
    leadId: leadId ? String(leadId) : '',
    teamSizeMin: 3,
    teamSizeMax: 5,
    requiredSkillIds: [],
    mandatoryIds: [],
    newConnectionsPct: 35,
});

function CreateProjectModal({ open, onClose, onCreated }) {
    const { users, projects, skills, companyId, refresh } = useCompanyData();
    const [form, setForm] = useState(createEmptyForm());
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const userOptions = useMemo(() => users.map((employee) => ({
        value: String(employee.id),
        label: employee.name,
        sublabel: [employee.position, employee.department].filter(Boolean).join(' · '),
    })), [users]);
    const skillOptions = useMemo(() => skills.map((skill) => ({
        value: String(skill.id),
        label: skill.name,
    })), [skills]);
    const mandatoryOptions = useMemo(
        () => userOptions.filter((option) => option.value !== String(form.leadId)),
        [userOptions, form.leadId],
    );

    useEffect(() => {
        if (!open) return;
        setForm(createEmptyForm(users[0]?.id));
        setPreview(null);
        setError('');
        setBusy(false);
    }, [open]);

    const updateForm = (patch) => {
        setForm((previous) => ({ ...previous, ...patch }));
        setPreview(null);
        if (error) setError('');
    };

    const collectPayload = () => ({
        companyId,
        name: form.name.trim(),
        leadId: Number(form.leadId),
        teamSizeMin: Number(form.teamSizeMin),
        teamSizeMax: Number(form.teamSizeMax),
        newConnectionsPct: Number(form.newConnectionsPct),
        mandatoryIds: form.mandatoryIds.map(Number),
        requiredSkills: form.requiredSkillIds.map((skillId) => ({ skillId: Number(skillId), minLevel: 3 })),
    });

    const validate = () => {
        if (!form.name.trim()) return 'Укажите название проекта';
        if (!form.leadId) return 'Выберите руководителя проекта';
        if (form.teamSizeMin === '' || form.teamSizeMax === '') {
            return 'Укажите минимальный и максимальный размер команды';
        }
        const min = Number(form.teamSizeMin);
        const max = Number(form.teamSizeMax);
        if (!Number.isInteger(min) || !Number.isInteger(max)
            || min < 0 || max < 0 || min > 99 || max > 99 || max < min) {
            return 'Размер команды должен быть целым числом от 0 до 99, максимум не меньше минимума';
        }
        if (1 + form.mandatoryIds.length > Math.max(1, max)) {
            return 'Максимальный размер команды меньше количества обязательных участников';
        }
        return '';
    };

    const handlePreview = () => {
        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }
        setError('');
        try {
            const payload = collectPayload();
            const result = recommendTeam(
                { users, projects, skills },
                payload,
            );
            setPreview(result);
        } catch (previewError) {
            setError(previewError.message || 'Не удалось подобрать команду');
        }
    };

    const handleCreateSkill = async (name) => {
        const created = await api.post('/skills/create', { name, companyId });
        await refresh({ silent: true });
        updateForm({
            requiredSkillIds: [...new Set([...form.requiredSkillIds, String(created.id)])],
        });
        return created;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }
        setBusy(true);
        setError('');
        try {
            const payload = collectPayload();
            const leadId = Number(form.leadId);
            const mandatoryIds = [...new Set(form.mandatoryIds.map(Number))].filter((id) => id !== leadId);
            const recommendedExtras = (preview?.members || [])
                .map((member) => Number(member.id))
                .filter((id) => id !== leadId && !mandatoryIds.includes(id));
            const members = [
                { userId: leadId, role: 'ADMIN', isMandatory: true },
                ...mandatoryIds.map((id) => ({ userId: id, role: 'EMPLOYEE', isMandatory: true })),
                ...recommendedExtras.map((id) => ({ userId: id, role: 'EMPLOYEE', isMandatory: false })),
            ];

            await api.post('/projects/create', {
                companyId: payload.companyId,
                name: payload.name,
                leadId,
                teamSizeMin: payload.teamSizeMin,
                teamSizeMax: payload.teamSizeMax,
                newConnectionsPct: payload.newConnectionsPct,
                members,
                requiredSkills: payload.requiredSkills,
            });
            await onCreated?.();
            onClose();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось создать проект');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title="Новый проект" size="wide">
            <form className="modal-form" onSubmit={handleSubmit} noValidate>
                <div className="form-grid-2">
                    <div className="form-col">
                        <label className="form-field">
                            <span>Название проекта</span>
                            <input
                                type="text"
                                name="name"
                                className="field-input"
                                placeholder="Например, Платформа аналитики"
                                value={form.name}
                                onChange={(event) => updateForm({ name: event.target.value })}
                            />
                        </label>
                        <div className="form-field">
                            <span>Руководитель</span>
                            <SelectDropdown
                                options={userOptions}
                                value={form.leadId}
                                onChange={(leadId) => {
                                    updateForm({
                                        leadId,
                                        mandatoryIds: form.mandatoryIds.filter((id) => String(id) !== leadId),
                                    });
                                }}
                                placeholder="Начните вводить ФИО руководителя"
                                emptyText="Сотрудники не найдены"
                                ariaLabel="Руководитель проекта"
                            />
                        </div>
                        <div className="form-field">
                            <span>Размер команды</span>
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    type="number"
                                    name="teamSizeMin"
                                    className="field-input team-size-input h-8 min-w-0 px-4 text-center text-[1.15rem]"
                                    value={form.teamSizeMin}
                                    min="0"
                                    max="99"
                                    placeholder="От"
                                    onChange={(event) => updateForm({ teamSizeMin: event.target.value })}
                                    aria-label="Минимальный размер команды"
                                />
                                <input
                                    type="number"
                                    name="teamSizeMax"
                                    className="field-input team-size-input h-8 min-w-0 px-4 text-center text-[1.15rem]"
                                    value={form.teamSizeMax}
                                    min="0"
                                    max="99"
                                    placeholder="До"
                                    onChange={(event) => updateForm({ teamSizeMax: event.target.value })}
                                    aria-label="Максимальный размер команды"
                                />
                            </div>
                            <span className="text-[0.8rem] [color:var(--black-color-50)]">
                                Допустимый диапазон: от 0 до 99
                            </span>
                        </div>
                        <div className="form-field">
                            <span>Необходимые навыки</span>
                            <SelectDropdown
                                options={skillOptions}
                                value={form.requiredSkillIds}
                                onChange={(requiredSkillIds) => updateForm({ requiredSkillIds })}
                                multiple
                                placeholder="Начните вводить название навыка"
                                emptyText="Навыки не найдены"
                                onCreate={handleCreateSkill}
                                createLabel="Создать навык"
                                ariaLabel="Необходимые навыки проекта"
                            />
                        </div>
                    </div>

                    <div className="form-col">
                        <div className="form-field">
                            <span>Обязательные сотрудники</span>
                            <SelectDropdown
                                options={mandatoryOptions}
                                value={form.mandatoryIds}
                                onChange={(mandatoryIds) => updateForm({ mandatoryIds })}
                                multiple
                                placeholder="Начните вводить имя сотрудника"
                                emptyText="Сотрудники не найдены"
                                ariaLabel="Обязательные сотрудники проекта"
                            />
                        </div>
                        <label className="form-field">
                            <span>
                                Целевой процент новых связей:{' '}
                                <strong>{form.newConnectionsPct}%</strong>
                            </span>
                            <input
                                type="range"
                                name="newConnectionsPct"
                                min="0"
                                max="100"
                                className="range-input"
                                value={form.newConnectionsPct}
                                onChange={(event) => updateForm({ newConnectionsPct: event.target.value })}
                            />
                        </label>
                        {preview && (
                            <div className="recommend-box">
                                <div className="recommend-title">Предварительный расчёт команды</div>
                                <div>
                                    Уровень команды:{' '}
                                    <strong className={`grade-color-${preview.gradeColor}`}>
                                        {preview.teamGrade} / 10
                                    </strong>
                                    {' '}· Новых связей: <strong>{preview.actualNewConnectPct}%</strong>
                                </div>
                                <div style={{ marginTop: '6px' }}>
                                    {preview.members.map((member) => (
                                        <span
                                            key={member.id}
                                            className="pm-member-link"
                                            style={{ display: 'inline-block', margin: '2px' }}
                                        >
                                            {member.name}{member.isLead ? ' ★' : ''}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {error && <div className="form-error">{error}</div>}

                <div className="modal-actions">
                    <button type="button" className="btn-secondary" onClick={handlePreview} disabled={busy}>
                        Подобрать команду
                    </button>
                    <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                        Отмена
                    </button>
                    <button type="submit" className="btn-primary" disabled={busy}>
                        {busy ? 'Создание...' : 'Создать проект'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default CreateProjectModal;
