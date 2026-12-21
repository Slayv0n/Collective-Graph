import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { jwtDecode } from "jwt-decode";
import { useAuth } from "../../AuthContext"; // Проверьте путь к вашему контексту
import x from "../../assets/icons/x.svg";
import down from "../../assets/icons/arr-down.svg";
import IconInput from "../IconInput/IconInput.jsx";
import "./CreateDepartmentModal.css";

function CreateDepartmentModal({ isOpen, onClose, onDepartmentCreated }) {
    const { user, isLoading } = useAuth();

    const {
        register,
        handleSubmit,
        setValue,
        reset,
        formState: { errors, isSubmitting, isValid }
    } = useForm({
        defaultValues: {
            name: "",
            headName: "",
            employers: []
        },
        mode: "onChange"
    });

    const [allEmployees, setAllEmployees] = useState([]);
    const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
    const [apiError, setApiError] = useState(null);

    const [headQuery, setHeadQuery] = useState("");
    const [headDropdownOpen, setHeadDropdownOpen] = useState(false);
    const [headFiltered, setHeadFiltered] = useState([]);
    const [selectedHead, setSelectedHead] = useState(null);
    const headRef = useRef(null);

    const [empQuery, setEmpQuery] = useState("");
    const [empDropdownOpen, setEmpDropdownOpen] = useState(false);
    const [empFiltered, setEmpFiltered] = useState([]);
    const [selectedEmployers, setSelectedEmployers] = useState([]);
    const empRef = useRef(null);

    // Состояния для ошибок
    const [headNotFoundError, setHeadNotFoundError] = useState(false);
    const [headConflictError, setHeadConflictError] = useState(false);
    const [empNotFoundError, setEmpNotFoundError] = useState(false);
    const [empConflictError, setEmpConflictError] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        if (isLoading) return;

        let currentCompanyId = user?.companyId;

        if (!currentCompanyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try {
                    const decoded = jwtDecode(token);
                    currentCompanyId = decoded.companyId;
                } catch (e) {
                    console.error("Ошибка резервного декодирования токена", e);
                }
            }
        }

        if (!currentCompanyId) {
            setApiError("Не удалось определить компанию. Пожалуйста, войдите в систему заново.");
            return;
        }

        setIsLoadingEmployees(true);
        setApiError(null);

        fetch(`http://localhost:8080/api/users/get/company/${currentCompanyId}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
        })
            .then(response => {
                if (!response.ok) throw new Error("Ошибка загрузки сотрудников");
                return response.json();
            })
            .then(data => {
                setAllEmployees(data);
            })
            .catch(err => {
                console.error(err);
                setApiError("Не удалось загрузить список сотрудников");
            })
            .finally(() => {
                setIsLoadingEmployees(false);
            });

    }, [isOpen, user, isLoading]);

    useEffect(() => {
        if (isOpen) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';
            return () => { document.body.style.overflow = originalStyle; };
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (headRef.current && !headRef.current.contains(e.target)) setHeadDropdownOpen(false);
            if (empRef.current && !empRef.current.contains(e.target)) setEmpDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // ✅ 1. ФИЛЬТР ДЛЯ РУКОВОДИТЕЛЯ: добавлено !emp.departmentId
    useEffect(() => {
        if (!allEmployees.length) return;
        const selectedIds = new Set(selectedEmployers.map(e => e.id));
        setHeadFiltered(allEmployees.filter(emp =>
            !emp.departmentId && // <-- ТОЛЬКО СОТРУДНИКИ БЕЗ ОТДЕЛА
            !selectedIds.has(emp.id) &&
            emp.name.toLowerCase().includes(headQuery.toLowerCase())
        ));
    }, [headQuery, allEmployees, selectedEmployers]);

    // ✅ 2. ФИЛЬТР ДЛЯ СОТРУДНИКОВ: добавлено !emp.departmentId
    useEffect(() => {
        if (!allEmployees.length) return;
        const selectedIds = new Set(selectedEmployers.map(e => e.id));
        setEmpFiltered(allEmployees.filter(emp =>
            !emp.departmentId && // <-- ТОЛЬКО СОТРУДНИКИ БЕЗ ОТДЕЛА
            !selectedIds.has(emp.id) &&
            emp.id !== selectedHead?.id &&
            emp.name.toLowerCase().includes(empQuery.toLowerCase())
        ));
    }, [empQuery, selectedEmployers, allEmployees, selectedHead]);

    const handleHeadSelect = (employee) => {
        setSelectedHead(employee);
        setHeadQuery(employee.name);
        setValue("headName", employee.name, { shouldValidate: true });
        setHeadDropdownOpen(false);

        if (selectedEmployers.some(e => e.id === employee.id)) {
            const newEmployers = selectedEmployers.filter(e => e.id !== employee.id);
            setSelectedEmployers(newEmployers);
            setValue("employers", newEmployers, { shouldValidate: true });
        }
    };

    const handleEmployeeSelect = (employee) => {
        const newEmployers = [...selectedEmployers, employee];
        setSelectedEmployers(newEmployers);
        setValue("employers", newEmployers, { shouldValidate: true });
        setEmpQuery("");
        setEmpDropdownOpen(false);

        if (selectedHead?.id === employee.id) {
            setSelectedHead(null);
            setHeadQuery("");
            setValue("headName", "", { shouldValidate: true });
        }
    };

    const handleEmployeeRemove = (id) => {
        const newEmployers = selectedEmployers.filter(e => e.id !== id);
        setSelectedEmployers(newEmployers);
        setValue("employers", newEmployers, { shouldValidate: true });
    };

    // ✅ 3. BLUR ДЛЯ РУКОВОДИТЕЛЯ: добавлено !emp.departmentId в поиск точного совпадения
    const handleHeadBlur = () => {
        if (!headQuery.trim()) return;

        const exactMatch = allEmployees.find(emp =>
            !emp.departmentId && // <-- ПРОВЕРКА, ЧТО У СОТРУДНИКА НЕТ ОТДЕЛА
            emp.name.toLowerCase() === headQuery.trim().toLowerCase()
        );

        if (exactMatch) {
            if (selectedEmployers.some(e => e.id === exactMatch.id)) {
                setHeadQuery("");
                setValue("headName", "", { shouldValidate: true });
                setHeadConflictError(true);
                setTimeout(() => setHeadConflictError(false), 3000);
            } else {
                handleHeadSelect(exactMatch);
            }
        } else {
            setHeadQuery("");
            setValue("headName", "", { shouldValidate: true });
            setHeadNotFoundError(true);
            setTimeout(() => setHeadNotFoundError(false), 3000);
        }
    };

    // ✅ 4. ENTER ДЛЯ СОТРУДНИКОВ: добавлено !emp.departmentId в поиск точного совпадения
    const handleEmpKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!empQuery.trim()) return;

            const exactMatch = allEmployees.find(emp =>
                !emp.departmentId && // <-- ПРОВЕРКА, ЧТО У СОТРУДНИКА НЕТ ОТДЕЛА
                emp.name.toLowerCase() === empQuery.trim().toLowerCase()
            );

            if (exactMatch) {
                if (exactMatch.id === selectedHead?.id) {
                    setEmpQuery("");
                    setEmpConflictError(true);
                    setTimeout(() => setEmpConflictError(false), 3000);
                } else if (selectedEmployers.some(e => e.id === exactMatch.id)) {
                    setEmpQuery("");
                    setEmpConflictError(true);
                    setTimeout(() => setEmpConflictError(false), 3000);
                } else {
                    handleEmployeeSelect(exactMatch);
                }
            } else {
                setEmpQuery("");
                setEmpNotFoundError(true);
                setTimeout(() => setEmpNotFoundError(false), 3000);
            }
        }
    };

    const onSubmit = async (data) => {
        setApiError(null);

        if (!selectedHead) {
            setApiError("Пожалуйста, выберите руководителя из списка");
            return;
        }

        let currentCompanyId = user?.companyId;
        if (!currentCompanyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try {
                    currentCompanyId = jwtDecode(token).companyId;
                } catch (e) { }
            }
        }

        if (!currentCompanyId) {
            setApiError("Критическая ошибка: не удалось определить компанию");
            return;
        }

        const payload = {
            name: data.name,
            companyId: currentCompanyId,
            headId: selectedHead.id,
            employersIds: data.employers.map(e => e.id)
        };

        try {
            const response = await fetch('http://localhost:8080/api/departments/create', {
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

            if (onDepartmentCreated) {
                onDepartmentCreated();
            }

            // Сброс всех локальных состояний при успешном создании
            reset();
            setSelectedHead(null);
            setHeadQuery("");
            setSelectedEmployers([]);
            setEmpQuery("");
            setApiError(null);
            setHeadConflictError(false);
            setEmpConflictError(false);

            onClose();

        } catch (error) {
            console.error("Ошибка создания отдела:", error);
            setApiError(error.message || "Не удалось создать отдел. Попробуйте снова.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="create-department-container" onClick={(e) => e.stopPropagation()}>
                <div className='create-department-content'>
                    <h1 className='create-department-title'>Новый отдел</h1>
                    <img className='exit-icon' src={x} onClick={onClose} alt="Закрыть" />

                    <form className='create-department-main-container' onSubmit={handleSubmit(onSubmit)}>
                        <div className="fields-container">
                            <div className="field-container">
                                <label className="field-label">Название отдела</label>
                                <IconInput
                                    wrapperClassName="department-input-wrapper"
                                    className="department-input"
                                    placeholder="Отдел"
                                    position="right"
                                    {...register("name", {
                                        required: "Обязательное поле",
                                        onChange: (e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                        }
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}
                            </div>

                            <div className="field-container" ref={headRef}>
                                <label className="field-label">Руководитель</label>
                                <div className="input-dropdown-wrapper">
                                    <IconInput
                                        wrapperClassName="department-input-wrapper"
                                        className="department-input"
                                        placeholder={isLoading || isLoadingEmployees ? "Загрузка..." : "ФИО"}
                                        icon={down}
                                        position="right"
                                        disabled={isLoading || isLoadingEmployees}
                                        {...register("headName", {
                                            required: "Обязательное поле",
                                            validate: (value) => {
                                                const isConflict = selectedEmployers.some(emp => emp.name.toLowerCase() === value.toLowerCase());
                                                return !isConflict || "Этот человек уже добавлен в сотрудники";
                                            }
                                        })}
                                        value={headQuery}
                                        onChange={(e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                            setHeadQuery(e.target.value);
                                            setHeadDropdownOpen(true);
                                            setValue("headName", e.target.value, { shouldValidate: true });
                                        }}
                                        onFocus={() => !(isLoading || isLoadingEmployees) && setHeadDropdownOpen(true)}
                                        onBlur={handleHeadBlur}
                                    />
                                    {headDropdownOpen && headFiltered.length > 0 && (
                                        <div className="dropdown-list">
                                            {headFiltered.map(emp => (
                                                <div
                                                    key={emp.id}
                                                    className="dropdown-item"
                                                    onClick={() => handleHeadSelect(emp)}
                                                >
                                                    <span className="dropdown-name">{emp.name}</span>
                                                    <span className="dropdown-position">{emp.position || emp.role}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {headNotFoundError && <span className="error-field">Сотрудник не найден в системе</span>}
                                {headConflictError && <span className="error-field">Этот человек уже добавлен в сотрудники</span>}
                                {errors.headName && !headNotFoundError && !headConflictError && <span className="error-field">{errors.headName.message}</span>}
                            </div>

                            <div className="field-container" ref={empRef}>
                                <label className="field-label">Сотрудники</label>
                                <div className="input-dropdown-wrapper">
                                    <IconInput
                                        wrapperClassName="department-input-wrapper"
                                        className="department-input"
                                        placeholder={isLoading || isLoadingEmployees ? "Загрузка..." : "ФИО"}
                                        icon={down}
                                        position="right"
                                        disabled={isLoading || isLoadingEmployees}
                                        value={empQuery}
                                        onChange={(e) => {
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                            setEmpQuery(e.target.value);
                                            setEmpDropdownOpen(true);
                                        }}
                                        onFocus={() => !(isLoading || isLoadingEmployees) && setEmpDropdownOpen(true)}
                                        onBlur={() => { }}
                                        onKeyDown={handleEmpKeyDown}
                                    />

                                    {empDropdownOpen && empFiltered.length > 0 && (
                                        <div className="dropdown-list">
                                            {empFiltered.map(emp => (
                                                <div
                                                    key={emp.id}
                                                    className="dropdown-item"
                                                    onClick={() => handleEmployeeSelect(emp)}
                                                >
                                                    <span className="dropdown-name">{emp.name}</span>
                                                    <span className="dropdown-position">{emp.position || emp.role}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {empNotFoundError && <span className="error-field">Сотрудник не найден в системе</span>}
                                {empConflictError && <span className="error-field">Этот человек уже является руководителем или добавлен в список</span>}

                                {selectedEmployers.length > 0 && (
                                    <div className="selected-employees">
                                        {selectedEmployers.map(emp => (
                                            <div key={emp.id} className="employee-tag">
                                                <span className="employee-tag-name">{emp.name}</span>
                                                <button
                                                    type="button"
                                                    className="employee-tag-remove"
                                                    onClick={() => handleEmployeeRemove(emp.id)}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {apiError && (
                            <div className="api-error-message">
                                {apiError}
                            </div>
                        )}

                        <div className="department-buttons-container">
                            <button
                                type="button"
                                className="cancel-department-button"
                                onClick={() => {
                                    reset();
                                    setSelectedHead(null);
                                    setHeadQuery("");
                                    setSelectedEmployers([]);
                                    setEmpQuery("");
                                    setApiError(null);
                                    onClose();
                                }}
                                disabled={isSubmitting}
                            >
                                Отменить
                            </button>
                            <button
                                type="submit"
                                className="submit-department-button"
                                disabled={!isValid || isSubmitting || isLoading || isLoadingEmployees}
                            >
                                {isSubmitting ? "Создание..." : "Создать"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default CreateDepartmentModal;