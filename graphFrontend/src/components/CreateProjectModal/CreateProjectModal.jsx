import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { jwtDecode } from 'jwt-decode';
import { useAuth } from '../../AuthContext';
import IconInput from '../IconInput/IconInput.jsx';
import down from '../../assets/icons/arr-down.svg';
import x from '../../assets/icons/x.svg';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import './CreateProjectModal.css';

function CreateProjectModal({ isOpen, onClose, onProjectCreated }) {
    const { user } = useAuth();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm({
        defaultValues: {
            name: '',
            teamSizeMin: 1,
            teamSizeMax: 10
        },
        mode: 'onChange'
    });

    const [range, setRange] = useState([0, 100]);
    const [isEnabled, setIsEnabled] = useState(false);

    const [allEmployees, setAllEmployees] = useState([]);
    const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);

    const [leadQuery, setLeadQuery] = useState('');
    const [leadDropdownOpen, setLeadDropdownOpen] = useState(false);
    const [leadFiltered, setLeadFiltered] = useState([]);
    const [selectedLead, setSelectedLead] = useState(null);
    const leadRef = useRef(null);
    const [leadNotFoundError, setLeadNotFoundError] = useState(false);
    const [leadConflictError, setLeadConflictError] = useState(false);

    const [memberQuery, setMemberQuery] = useState('');
    const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
    const [memberFiltered, setMemberFiltered] = useState([]);
    const [selectedMembers, setSelectedMembers] = useState([]);
    const memberRef = useRef(null);
    const [memberNotFoundError, setMemberNotFoundError] = useState(false);
    const [memberConflictError, setMemberConflictError] = useState(false);

    const [apiError, setApiError] = useState(null);

    useEffect(() => {
        if (!isOpen) return;

        setLeadQuery('');
        setMemberQuery('');
        setSelectedLead(null);
        setSelectedMembers([]);
        setLeadDropdownOpen(false);
        setMemberDropdownOpen(false);
        setAllEmployees([]);
        setLeadNotFoundError(false);
        setLeadConflictError(false);
        setMemberNotFoundError(false);
        setMemberConflictError(false);
        setApiError(null);
        setRange([0, 100]);
        setIsEnabled(false);

        let companyId = user?.companyId;
        if (!companyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try { companyId = jwtDecode(token).companyId; }
                catch (e) { console.error(e); }
            }
        }

        if (!companyId) {
            setApiError('Не удалось определить компанию');
            return;
        }

        setIsLoadingEmployees(true);

        fetch(`http://localhost:8080/api/users/get/company/${companyId}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
        })
            .then(r => { if (!r.ok) throw new Error('Ошибка загрузки'); return r.json(); })
            .then(data => setAllEmployees(data))
            .catch(err => { console.error(err); setApiError('Ошибка загрузки сотрудников'); })
            .finally(() => setIsLoadingEmployees(false));
    }, [isOpen, user]);

    useEffect(() => {
        if (!allEmployees.length) return;
        const selectedMemberIds = new Set(selectedMembers.map(m => m.id));
        setLeadFiltered(
            allEmployees.filter(emp =>
                !selectedMemberIds.has(emp.id) &&
                emp.name.toLowerCase().includes(leadQuery.toLowerCase())
            )
        );
    }, [leadQuery, allEmployees, selectedMembers]);

    useEffect(() => {
        if (!allEmployees.length) return;
        const selectedMemberIds = new Set(selectedMembers.map(m => m.id));
        setMemberFiltered(
            allEmployees.filter(emp =>
                !selectedMemberIds.has(emp.id) &&
                emp.id !== selectedLead?.id &&
                emp.name.toLowerCase().includes(memberQuery.toLowerCase())
            )
        );
    }, [memberQuery, allEmployees, selectedMembers, selectedLead]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (leadRef.current && !leadRef.current.contains(e.target)) setLeadDropdownOpen(false);
            if (memberRef.current && !memberRef.current.contains(e.target)) setMemberDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (isOpen) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';
            return () => { document.body.style.overflow = originalStyle; };
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    const handleLeadSelect = (employee) => {
        setSelectedLead(employee);
        setLeadQuery(employee.name);
        setLeadDropdownOpen(false);
        setLeadNotFoundError(false);
        setLeadConflictError(false);
        if (selectedMembers.some(m => m.id === employee.id)) {
            setSelectedMembers(selectedMembers.filter(m => m.id !== employee.id));
        }
    };

    const handleMemberSelect = (employee) => {
        setSelectedMembers([...selectedMembers, employee]);
        setMemberQuery('');
        setMemberDropdownOpen(false);
        setMemberNotFoundError(false);
        setMemberConflictError(false);
        if (selectedLead?.id === employee.id) {
            setSelectedLead(null);
            setLeadQuery('');
        }
    };

    const handleMemberRemove = (id) => {
        setSelectedMembers(selectedMembers.filter(m => m.id !== id));
    };

    const handleLeadBlur = () => {
        if (!leadQuery.trim()) return;
        const exactMatch = allEmployees.find(emp =>
            emp.name.toLowerCase() === leadQuery.trim().toLowerCase()
        );
        if (exactMatch) {
            if (selectedMembers.some(m => m.id === exactMatch.id)) {
                setLeadQuery(''); setSelectedLead(null);
                setLeadConflictError(true);
                setTimeout(() => setLeadConflictError(false), 3000);
            } else {
                handleLeadSelect(exactMatch);
            }
        } else {
            setLeadQuery(''); setSelectedLead(null);
            setLeadNotFoundError(true);
            setTimeout(() => setLeadNotFoundError(false), 3000);
        }
    };

    const handleMemberKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!memberQuery.trim()) return;
            const exactMatch = allEmployees.find(emp =>
                emp.name.toLowerCase() === memberQuery.trim().toLowerCase()
            );
            if (exactMatch) {
                if (exactMatch.id === selectedLead?.id || selectedMembers.some(m => m.id === exactMatch.id)) {
                    setMemberQuery('');
                    setMemberConflictError(true);
                    setTimeout(() => setMemberConflictError(false), 3000);
                } else {
                    handleMemberSelect(exactMatch);
                }
            } else {
                setMemberQuery('');
                setMemberNotFoundError(true);
                setTimeout(() => setMemberNotFoundError(false), 3000);
            }
        }
    };

    const onSubmit = async (data) => {
        setApiError(null);

        if (!selectedLead) {
            setApiError('Выберите руководителя проекта');
            return;
        }

        let companyId = user?.companyId;
        if (!companyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try { companyId = jwtDecode(token).companyId; } catch (e) {}
            }
        }

        if (!companyId) {
            setApiError('Не удалось определить компанию');
            return;
        }

        const payload = {
            companyId,
            leadId: selectedLead.id,
            name: data.name,
            teamSizeMin: Number(data.teamSizeMin),
            teamSizeMax: Number(data.teamSizeMax),
            newConnectionsPct: range[1],
            members: [
                { userId: selectedLead.id, role: 'ADMIN', isMandatory: true },
                ...selectedMembers.map(m => ({ userId: m.id, role: 'EMPLOYEE', isMandatory: true }))
            ],
            requiredSkills: []
        };

        try {
            const response = await fetch('http://localhost:8080/api/projects/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            if (onProjectCreated) await onProjectCreated();

            onClose();
        } catch (error) {
            console.error('Ошибка создания проекта:', error);
            setApiError(error.message || 'Не удалось создать проект');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="create-container" onClick={(e) => e.stopPropagation()}>
                <div className='form-container'>
                    <h1 className='form-title'>Новый проект</h1>
                    <img className='exit-icon' src={x} onClick={onClose} alt="Закрыть" />
                    <form className='create-form' onSubmit={handleSubmit(onSubmit)}>
                        <div className='left-section-create'>
                            <div className='field-container'>
                                <span className='field-title'>Название проекта</span>
                                <input
                                    className='field-input'
                                    placeholder='Название'
                                    {...register('name', {
                                        required: 'Обязательное поле',
                                        minLength: { value: 2, message: 'Минимум 2 символа' }
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}
                            </div>

                            <div className='field-container' ref={leadRef}>
                                <span className='field-title'>Руководитель</span>
                                <div className="input-dropdown-wrapper">
                                    <IconInput
                                        wrapperClassName="department-input-wrapper"
                                        className="department-input"
                                        placeholder={isLoadingEmployees ? "Загрузка..." : "ФИО"}
                                        icon={down}
                                        position="right"
                                        disabled={isLoadingEmployees}
                                        value={leadQuery}
                                        onChange={(e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                            setLeadQuery(e.target.value);
                                            setLeadDropdownOpen(true);
                                        }}
                                        onFocus={() => !isLoadingEmployees && setLeadDropdownOpen(true)}
                                        onBlur={handleLeadBlur}
                                    />
                                    {leadDropdownOpen && leadFiltered.length > 0 && (
                                        <div className="dropdown-list">
                                            {leadFiltered.map(emp => (
                                                <div key={emp.id} className="dropdown-item" onClick={() => handleLeadSelect(emp)}>
                                                    <span className="dropdown-name">{emp.name}</span>
                                                    <span className="dropdown-position">{emp.position || emp.role}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {leadNotFoundError && <span className="error-field">Сотрудник не найден</span>}
                                {leadConflictError && <span className="error-field">Уже в списке сотрудников</span>}
                            </div>

                            <div className='field-container'>
                                <span className='field-title'>Размер команды</span>
                                <div className='team-quantity'>
                                    <div className='num-container'>
                                        <span className='num-text'>От</span>
                                        <input
                                            className='num-input'
                                            type="number"
                                            min="1"
                                            {...register('teamSizeMin', {
                                                required: 'Обязательное поле',
                                                min: { value: 1, message: 'Минимум 1' },
                                                valueAsNumber: true
                                            })}
                                        />
                                    </div>
                                    <div className='num-container'>
                                        <span className='num-text'>До</span>
                                        <input
                                            className='num-input'
                                            type="number"
                                            min="1"
                                            {...register('teamSizeMax', {
                                                required: 'Обязательное поле',
                                                min: { value: 1, message: 'Минимум 1' },
                                                valueAsNumber: true,
                                                validate: (val, formValues) =>
                                                    Number(val) >= Number(formValues.teamSizeMin) || 'Макс. должен быть ≥ мин.'
                                            })}
                                        />
                                    </div>
                                </div>
                                {errors.teamSizeMin && <span className="error-field">{errors.teamSizeMin.message}</span>}
                                {errors.teamSizeMax && <span className="error-field">{errors.teamSizeMax.message}</span>}
                            </div>

                            <div className='field-container'>
                                <span className='field-title'>Необходимые навыки</span>
                                <IconInput
                                    icon={down}
                                    position='right'
                                    wrapperClassName='wrapper-field'
                                    className='field-input'
                                    placeholder='Программирование'
                                />
                            </div>
                        </div>

                        <div className='right-section-create'>
                            <div className='field-container' ref={memberRef}>
                                <span className='field-title'>Необходимые сотрудники</span>
                                <div className="input-dropdown-wrapper">
                                    <IconInput
                                        wrapperClassName="department-input-wrapper"
                                        className="department-input"
                                        placeholder={isLoadingEmployees ? "Загрузка..." : "ФИО"}
                                        icon={down}
                                        position="right"
                                        disabled={isLoadingEmployees}
                                        value={memberQuery}
                                        onChange={(e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                            setMemberQuery(e.target.value);
                                            setMemberDropdownOpen(true);
                                        }}
                                        onFocus={() => !isLoadingEmployees && setMemberDropdownOpen(true)}
                                        onKeyDown={handleMemberKeyDown}
                                    />
                                    {memberDropdownOpen && memberFiltered.length > 0 && (
                                        <div className="dropdown-list">
                                            {memberFiltered.map(emp => (
                                                <div key={emp.id} className="dropdown-item" onClick={() => handleMemberSelect(emp)}>
                                                    <span className="dropdown-name">{emp.name}</span>
                                                    <span className="dropdown-position">{emp.position || emp.role}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {memberNotFoundError && <span className="error-field">Сотрудник не найден</span>}
                                {memberConflictError && <span className="error-field">Уже выбран</span>}

                                {selectedMembers.length > 0 && (
                                    <div className="selected-members">
                                        {selectedMembers.map(emp => (
                                            <div key={emp.id} className="member-tag">
                                                <span className="member-tag-name">{emp.name}</span>
                                                <button type="button" className="member-tag-remove" onClick={() => handleMemberRemove(emp.id)}>×</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className='field-container'>
                                <span className='field-title'>Процент новых связей</span>
                                <div className='slider-container'>
                                    <div className='slider-nums-container'>
                                        <input className='slider-num' value={range[0]} readOnly />
                                        <input className='slider-num' value={range[1]} readOnly />
                                    </div>
                                    <Slider className='slider'
                                        range
                                        min={0}
                                        max={100}
                                        value={range}
                                        onChange={(newRange) => setRange(newRange)}
                                    />
                                </div>
                            </div>

                            <div className='field-container'>
                                <label className='switch-container'>
                                    <input className='switch'
                                        type="checkbox"
                                        checked={isEnabled}
                                        onChange={(e) => setIsEnabled(e.target.checked)}
                                    />
                                    <span className='switch-slider'></span>
                                    <span className='field-title'>Расширенные настройки</span>
                                </label>
                                <span className='switch-info'>Автоматические</span>
                            </div>
                        </div>

                        {apiError && <div className="api-error-message">{apiError}</div>}

                        <div className='buttons-container'>
                            <button type="button" className='cancel-button' onClick={onClose} disabled={isSubmitting}>Отмена</button>
                            <button
                                type="submit"
                                className='create-button'
                                disabled={isSubmitting || isLoadingEmployees || !selectedLead}
                            >
                                {isSubmitting ? 'Создание...' : 'Создать'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default CreateProjectModal;