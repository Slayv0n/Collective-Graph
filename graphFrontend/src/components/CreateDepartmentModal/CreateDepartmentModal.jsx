import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import { useCompanyData } from '../../context/CompanyDataContext';
import Modal from '../Modal/Modal.jsx';
import SelectDropdown from '../SelectDropdown/SelectDropdown.jsx';

function CreateDepartmentModal({ open, onClose, onSaved, onCreated, department = null }) {
    const { users, companyId } = useCompanyData();
    const editing = Boolean(department?.id);
    const [form, setForm] = useState({ name: '', headId: '', employersIds: [] });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        if (editing) {
            const existingHeadId = department.headId
                ? String(department.headId)
                : String(department.employers?.find((employee) => employee.isHead)?.id || '');
            setForm({
                name: department.name || '',
                headId: existingHeadId,
                employersIds: (department.employers || [])
                    .filter((employee) => !employee.isHead && String(employee.id) !== existingHeadId)
                    .map((employee) => String(employee.id)),
            });
        } else {
            const defaultHead = users.find((employee) => !employee.departmentId);
            setForm({
                name: '',
                headId: defaultHead?.id ? String(defaultHead.id) : '',
                employersIds: [],
            });
        }
        setError('');
        setBusy(false);
    }, [open, department, editing]);

    const userOptions = useMemo(() => users.map((employee) => ({
        value: String(employee.id),
        label: employee.name,
        sublabel: [employee.position, employee.department].filter(Boolean).join(' · '),
    })), [users]);

    const employeeOptions = useMemo(
        () => userOptions.filter((option) => option.value !== String(form.headId)),
        [userOptions, form.headId],
    );

    const headOptions = useMemo(() => userOptions.filter((option) => {
        const employee = users.find((item) => String(item.id) === option.value);
        if (!employee) return false;
        if (editing) {
            return Number(employee.departmentId) === Number(department.id)
                || Number(employee.id) === Number(department.headId);
        }
        return !employee.departmentId;
    }), [userOptions, users, editing, department]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!form.name.trim() || !form.headId) {
            setError('Укажите название отдела и руководителя');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const payload = {
                name: form.name.trim(),
                headId: Number(form.headId),
                employersIds: form.employersIds
                    .map(Number)
                    .filter((id) => id !== Number(form.headId)),
            };
            if (editing) {
                await api.put(`/departments/update/${department.id}`, payload);
            } else {
                await api.post('/departments/create', { ...payload, companyId });
            }
            await (onSaved || onCreated)?.();
            onClose();
        } catch (requestError) {
            setError(requestError.message || (editing
                ? 'Не удалось сохранить изменения отдела'
                : 'Не удалось создать отдел'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={editing ? 'Редактировать отдел' : 'Новый отдел'}
        >
            <form className="modal-form" onSubmit={handleSubmit} noValidate>
                <label className="form-field">
                    <span>Название отдела</span>
                    <input
                        type="text"
                        name="name"
                        className="field-input"
                        placeholder="Например, Мобильная разработка"
                        value={form.name}
                        onChange={(event) => {
                            setForm((previous) => ({ ...previous, name: event.target.value }));
                            if (error) setError('');
                        }}
                    />
                </label>
                <div className="form-field">
                    <span>Руководитель</span>
                    <SelectDropdown
                        options={headOptions}
                        value={form.headId}
                        onChange={(headId) => {
                            setForm((previous) => ({
                                ...previous,
                                headId,
                                employersIds: previous.employersIds.filter((id) => id !== headId),
                            }));
                            if (error) setError('');
                        }}
                        placeholder="Начните вводить ФИО руководителя"
                        emptyText={editing
                            ? 'В отделе нет подходящих сотрудников'
                            : 'Нет сотрудников без отдела'}
                        ariaLabel="Руководитель отдела"
                    />
                    <span className="text-[0.82rem] [color:var(--black-color-50)]">
                        {editing
                            ? 'Руководителем можно назначить сотрудника этого отдела или сотрудника без отдела.'
                            : 'Руководителем можно назначить только сотрудника без отдела.'}
                    </span>
                </div>
                <div className="form-field">
                    <span>Сотрудники отдела</span>
                    <SelectDropdown
                        options={employeeOptions}
                        value={form.employersIds}
                        onChange={(employersIds) => {
                            setForm((previous) => ({ ...previous, employersIds }));
                            if (error) setError('');
                        }}
                        multiple
                        placeholder="Начните вводить имя сотрудника"
                        emptyText="Сотрудники не найдены"
                        ariaLabel="Сотрудники отдела"
                    />
                </div>
                {error && <div className="form-error">{error}</div>}
                <div className="modal-actions">
                    <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                        Отмена
                    </button>
                    <button type="submit" className="btn-primary" disabled={busy}>
                        {busy
                            ? (editing ? 'Сохранение...' : 'Создание...')
                            : (editing ? 'Сохранить изменения' : 'Создать отдел')}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default CreateDepartmentModal;
