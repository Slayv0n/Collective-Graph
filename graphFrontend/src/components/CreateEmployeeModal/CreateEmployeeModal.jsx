import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useCompanyData } from '../../context/CompanyDataContext';
import Modal from '../Modal/Modal.jsx';
import SelectDropdown from '../SelectDropdown/SelectDropdown.jsx';

const EMPTY_FORM = {
    name: '',
    email: '',
    position: '',
    departmentId: '',
};

function CreateEmployeeModal({ open, onClose, onCreated }) {
    const { departments, companyId } = useCompanyData();
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const departmentOptions = departments.map((department) => ({
        value: String(department.id),
        label: department.name,
        sublabel: department.headName ? `Руководитель: ${department.headName}` : '',
    }));

    useEffect(() => {
        if (!open) return;
        setForm(EMPTY_FORM);
        setError('');
        setBusy(false);
    }, [open]);

    const updateField = (field) => (event) => {
        setForm((previous) => ({ ...previous, [field]: event.target.value }));
        if (error) setError('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!form.name.trim() || !form.email.trim() || !form.position.trim()) {
            setError('Заполните ФИО, почту и должность');
            return;
        }
        setBusy(true);
        setError('');
        try {
            await api.post('/users/create-employee', {
                employers: [{
                    companyId,
                    name: form.name.trim(),
                    email: form.email.trim(),
                    position: form.position.trim(),
                    departmentId: form.departmentId ? Number(form.departmentId) : null,
                }],
            });

            await onCreated?.();
            onClose();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось добавить сотрудника');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title="Новый сотрудник">
            <form className="modal-form" onSubmit={handleSubmit} noValidate>
                <label className="form-field">
                    <span>ФИО</span>
                    <input
                        type="text"
                        name="name"
                        className="field-input"
                        placeholder="Иванов Иван"
                        value={form.name}
                        onChange={updateField('name')}
                    />
                </label>
                <label className="form-field">
                    <span>Электронная почта</span>
                    <input
                        type="email"
                        name="email"
                        className="field-input"
                        placeholder="ivanov@cograph.local"
                        value={form.email}
                        onChange={updateField('email')}
                    />
                </label>
                <label className="form-field">
                    <span>Должность</span>
                    <input
                        type="text"
                        name="position"
                        className="field-input"
                        placeholder="Разработчик"
                        value={form.position}
                        onChange={updateField('position')}
                    />
                </label>
                <div className="form-field">
                    <span>Отдел</span>
                    <SelectDropdown
                        options={departmentOptions}
                        value={form.departmentId}
                        onChange={(departmentId) => {
                            setForm((previous) => ({ ...previous, departmentId }));
                            if (error) setError('');
                        }}
                        placeholder="Начните вводить название отдела"
                        emptyText="Отделы не найдены"
                        ariaLabel="Отдел сотрудника"
                    />
                </div>
                {error && <div className="form-error">{error}</div>}
                <div className="modal-actions">
                    <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
                        Отмена
                    </button>
                    <button type="submit" className="btn-primary" disabled={busy}>
                        {busy ? 'Сохранение...' : 'Добавить'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default CreateEmployeeModal;
