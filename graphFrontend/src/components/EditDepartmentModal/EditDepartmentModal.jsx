import { useEffect, useState, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { jwtDecode } from "jwt-decode";
import { useAuth } from "../../AuthContext";
import x from "../../assets/icons/x.svg";
import down from "../../assets/icons/arr-down.svg";
import IconInput from "../IconInput/IconInput.jsx";
import "../CreateDepartmentModal/CreateDepartmentModal.css";

function EditDepartmentModal({ isOpen, onClose, onDepartmentUpdated, departmentToEdit, existingDepartments = [] }) {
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

    const occupiedEmployeeIds = useMemo(() => {
        const ids = new Set();
        existingDepartments.forEach(dept => {
            if (dept.id === departmentToEdit?.id) return;
            if (dept.headId) ids.add(dept.headId);
            (dept.employers || []).forEach(emp => ids.add(emp.id));
        });
        return ids;
    }, [existingDepartments, departmentToEdit?.id]);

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

    const [headNotFoundError, setHeadNotFoundError] = useState(false);
    const [headConflictError, setHeadConflictError] = useState(false);
    const [empNotFoundError, setEmpNotFoundError] = useState(false);
    const [empConflictError, setEmpConflictError] = useState(false);

    useEffect(() => {
        if (!isOpen || !departmentToEdit) return;

        reset({
            name: departmentToEdit.name || "",
            headName: departmentToEdit.headName || "",
            employers: []
        });
        setSelectedHead(null);
        setHeadQuery("");
        setSelectedEmployers([]);
        setApiError(null);

        let currentCompanyId = user?.companyId;
        if (!currentCompanyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try {
                    const decoded = jwtDecode(token);
                    currentCompanyId = decoded.companyId;
                } catch (e) { console.error(e); }
            }
        }

        if (!currentCompanyId) {
            setApiError("Не удалось определить компанию.");
            return;
        }

        setIsLoadingEmployees(true);

        fetch(`http://localhost:8080/api/users/get/company/${currentCompanyId}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('access_token')}` }
        })
            .then(response => response.json())
            .then(data => {
                setAllEmployees(data);
                
                // ✅ Находим headId по имени руководителя
                if (departmentToEdit.headName) {
                    const headEmployee = data.find(emp => 
                        emp.name?.toLowerCase().trim() === departmentToEdit.headName.toLowerCase().trim()
                    );
                    
                    if (headEmployee) {
                        setSelectedHead({
                            id: headEmployee.id,
                            name: headEmployee.name
                        });
                        setHeadQuery(headEmployee.name);
                        
                        // Фильтруем сотрудников, исключая главу
                        const employeesWithoutHead = (departmentToEdit.employers || []).filter(
                            emp => emp.id !== headEmployee.id
                        );
                        setSelectedEmployers(employeesWithoutHead);
                        reset({
                            name: departmentToEdit.name || "",
                            headName: headEmployee.name,
                            employers: employeesWithoutHead
                        });
                    } else {
                        // Руководитель не найден в списке сотрудников
                        setHeadQuery(departmentToEdit.headName || "");
                        setSelectedEmployers(departmentToEdit.employers || []);
                    }
                }
            })
            .catch(err => setApiError("Ошибка загрузки списка"))
            .finally(() => setIsLoadingEmployees(false));

    }, [isOpen, departmentToEdit, user]);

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

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (headRef.current && !headRef.current.contains(e.target)) setHeadDropdownOpen(false);
            if (empRef.current && !empRef.current.contains(e.target)) setEmpDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!allEmployees.length || !departmentToEdit) return;
        
        const selectedIds = new Set(selectedEmployers.map(e => e.id));
        
        setHeadFiltered(allEmployees.filter(emp => {
            const isFree = !occupiedEmployeeIds.has(emp.id);
            const isNotSelected = !selectedIds.has(emp.id);
            const matches = emp.name.toLowerCase().includes(headQuery.toLowerCase());
            return isFree && isNotSelected && matches;
        }));
    }, [headQuery, allEmployees, selectedEmployers, occupiedEmployeeIds, departmentToEdit]);

    useEffect(() => {
        if (!allEmployees.length || !departmentToEdit) return;
        
        const selectedIds = new Set(selectedEmployers.map(e => e.id));
        
        setEmpFiltered(allEmployees.filter(emp => {
            const isFree = !occupiedEmployeeIds.has(emp.id);
            const isNotSelected = !selectedIds.has(emp.id);
            const isNotHead = emp.id !== selectedHead?.id;
            const matches = emp.name.toLowerCase().includes(empQuery.toLowerCase());
            return isFree && isNotSelected && isNotHead && matches;
        }));
    }, [empQuery, allEmployees, selectedEmployers, selectedHead, occupiedEmployeeIds, departmentToEdit]);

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

    const handleHeadBlur = () => {
        if (!headQuery.trim()) return;
        
        const exactMatch = allEmployees.find(emp => {
            const isFree = !occupiedEmployeeIds.has(emp.id);
            const isNotSelected = !selectedEmployers.some(e => e.id === emp.id);
            const matches = emp.name.toLowerCase() === headQuery.trim().toLowerCase();
            return isFree && isNotSelected && matches;
        });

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

    const handleEmpKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!empQuery.trim()) return;
            
            const exactMatch = allEmployees.find(emp => {
                const isFree = !occupiedEmployeeIds.has(emp.id);
                const isNotSelected = !selectedEmployers.some(e => e.id === emp.id);
                const isNotHead = emp.id !== selectedHead?.id;
                const matches = emp.name.toLowerCase() === empQuery.trim().toLowerCase();
                return isFree && isNotSelected && isNotHead && matches;
            });

            if (exactMatch) {
                if (exactMatch.id === selectedHead?.id || selectedEmployers.some(e => e.id === exactMatch.id)) {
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
        if (!selectedHead) { setApiError("Выберите руководителя"); return; }

        let currentCompanyId = user?.companyId;
        if (!currentCompanyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try { currentCompanyId = jwtDecode(token).companyId; } catch(e){}
            }
        }

        if (!currentCompanyId) {
            setApiError("Не удалось определить компанию.");
            return;
        }

        const payload = {
            name: data.name,
            companyId: currentCompanyId,
            headId: selectedHead.id,
            employersIds: data.employers.map(e => e.id)
        };

        try {
            const response = await fetch(`http://localhost:8080/api/departments/update/${departmentToEdit.id}`, {
                method: 'PUT',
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

            if (onDepartmentUpdated) {
                await onDepartmentUpdated();
            }

            reset();
            setSelectedHead(null);
            setHeadQuery("");
            setSelectedEmployers([]);
            setEmpQuery("");
            onClose();

        } catch (error) {
            console.error("Ошибка обновления отдела:", error);
            setApiError(error.message || "Не удалось обновить отдел.");
        }
    };

    if (!isOpen || !departmentToEdit) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="create-department-container" onClick={(e) => e.stopPropagation()}>
                <div className='create-department-content'>
                    <h1 className='create-department-title'>Редактирование отдела</h1>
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
                                                <div key={emp.id} className="dropdown-item" onClick={() => handleHeadSelect(emp)}>
                                                    <span className="dropdown-name">{emp.name}</span>
                                                    <span className="dropdown-position">{emp.position || emp.role}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {headNotFoundError && <span className="error-field">Сотрудник не найден</span>}
                                {headConflictError && <span className="error-field">Уже в списке сотрудников</span>}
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
                                        onKeyDown={handleEmpKeyDown}
                                    />
                                    {empDropdownOpen && empFiltered.length > 0 && (
                                        <div className="dropdown-list">
                                            {empFiltered.map(emp => (
                                                <div key={emp.id} className="dropdown-item" onClick={() => handleEmployeeSelect(emp)}>
                                                    <span className="dropdown-name">{emp.name}</span>
                                                    <span className="dropdown-position">{emp.position || emp.role}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {empNotFoundError && <span className="error-field">Сотрудник не найден</span>}
                                {empConflictError && <span className="error-field">Уже выбран</span>}

                                {selectedEmployers.length > 0 && (
                                    <div className="selected-employees">
                                        {selectedEmployers.map(emp => (
                                            <div key={emp.id} className="employee-tag">
                                                <span className="employee-tag-name">{emp.name}</span>
                                                <button type="button" className="employee-tag-remove" onClick={() => handleEmployeeRemove(emp.id)}>×</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {apiError && <div className="api-error-message">{apiError}</div>}

                        <div className="department-buttons-container">
                            <button type="button" className="cancel-department-button" onClick={onClose} disabled={isSubmitting}>
                                Отменить
                            </button>
                            <button type="submit" className="submit-department-button" disabled={!isValid || isSubmitting || isLoading || isLoadingEmployees}>
                                {isSubmitting ? "Сохранение..." : "Сохранить"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default EditDepartmentModal;