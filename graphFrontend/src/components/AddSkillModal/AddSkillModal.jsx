import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import { useCompanyData } from '../../context/CompanyDataContext';
import Modal from '../Modal/Modal.jsx';
import SelectDropdown from '../SelectDropdown/SelectDropdown.jsx';

const LEVEL_LABELS = {
    1: 'Начальный',
    2: 'Базовый',
    3: 'Средний',
    4: 'Продвинутый',
    5: 'Экспертный',
};

function AddSkillModal({ open, onClose, userId, onSaved }) {
    const { skills, companyId, refresh } = useCompanyData();
    const [selectedSkillId, setSelectedSkillId] = useState('');
    const [customSkill, setCustomSkill] = useState(null);
    const [level, setLevel] = useState(3);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setSelectedSkillId('');
        setCustomSkill(null);
        setLevel(3);
        setError('');
        setBusy(false);
    }, [open, userId]);

    const skillOptions = useMemo(() => {
        const allSkills = customSkill && !skills.some((skill) => Number(skill.id) === Number(customSkill.id))
            ? [...skills, customSkill]
            : skills;
        return allSkills.map((skill) => ({
            value: String(skill.id),
            label: skill.name,
        }));
    }, [skills, customSkill]);

    const handleCreateSkill = async (name) => {
        setBusy(true);
        setError('');
        try {
            const created = await api.post('/skills/create', { name, companyId });
            setCustomSkill(created);
            setSelectedSkillId(String(created.id));
            await refresh({ silent: true });
            return created;
        } catch (requestError) {
            setError(requestError.message || 'Не удалось создать навык');
            throw requestError;
        } finally {
            setBusy(false);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!selectedSkillId) {
            setError('Выберите навык или создайте новый');
            return;
        }
        setBusy(true);
        setError('');
        try {
            await api.put(`/users/${userId}/skills/${selectedSkillId}`, { level: Number(level) });
            await (onSaved ? onSaved() : refresh({ silent: true }));
            onClose();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось назначить навык');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title="Добавить навык">
            <form className="modal-form" onSubmit={handleSubmit} noValidate>
                <div className="form-field">
                    <span>Навык</span>
                    <SelectDropdown
                        options={skillOptions}
                        value={selectedSkillId}
                        onChange={(skillId) => {
                            setSelectedSkillId(skillId);
                            if (error) setError('');
                        }}
                        onCreate={handleCreateSkill}
                        createLabel="Создать навык"
                        placeholder="Начните вводить название навыка"
                        emptyText="Навыки не найдены"
                        disabled={busy}
                        ariaLabel="Навык сотрудника"
                    />
                    <span className="text-[0.82rem] [color:var(--black-color-50)]">
                        Если навыка нет в справочнике, введите название и выберите «Создать навык».
                    </span>
                </div>

                <label className="form-field">
                    <span>
                        Уровень владения:{' '}
                        <strong>{level} — {LEVEL_LABELS[level]}</strong>
                    </span>
                    <input
                        type="range"
                        name="level"
                        min="1"
                        max="5"
                        step="1"
                        className="range-input"
                        value={level}
                        onChange={(event) => setLevel(Number(event.target.value))}
                    />
                    <span className="flex justify-between text-[0.8rem] [color:var(--black-color-50)]">
                        <span>1 — начальный</span>
                        <span>5 — экспертный</span>
                    </span>
                </label>

                {error && <div className="form-error">{error}</div>}
                <div className="modal-actions">
                    <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                        Отмена
                    </button>
                    <button type="submit" className="btn-primary" disabled={busy}>
                        {busy ? 'Сохранение...' : 'Назначить навык'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default AddSkillModal;
