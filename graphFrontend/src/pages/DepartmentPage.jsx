import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from "jwt-decode";
import { useAuth } from '../AuthContext';
import IconInput from "../components/IconInput/IconInput.jsx";
import search from "../assets/icons/search.svg";
import plus from "../assets/icons/plus.svg";
import "./DepartmentPage.css";
import DepartmentCard from "../components/DepartmentCard/DepartmentCard.jsx";
import CreateDepartmentModal from "../components/CreateDepartmentModal/CreateDepartmentModal.jsx";
import EditDepartmentModal from "../components/EditDepartmentModal/EditDepartmentModal.jsx";

function DepartmentPage() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [departments, setDepartments] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Состояния для модалок
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingDepartment, setEditingDepartment] = useState(null);

    const fetchDepartments = async () => {
        let companyId = user?.companyId;

        if (!companyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try {
                    const decoded = jwtDecode(token);
                    companyId = decoded.companyId;
                } catch (e) {
                    console.error("Ошибка декодирования токена", e);
                }
            }
        }

        if (!companyId) {
            setLoading(false);
            setError("Не удалось определить компанию. Пожалуйста, перезайдите в систему.");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`http://localhost:8080/api/departments/get/company/${companyId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                }
            });

            if (!response.ok) {
                throw new Error('Ошибка сервера: ' + response.status + ' ' + response.statusText);
            }

            const data = await response.json();
            console.log('Первый отдел с бэкенда:', data[0]);
            const mappedData = data.map(department => ({
                id: department.id,
                name: department.name,
                headName: department.headName,
                headId: department.headId,
                employeeCount: department.employeeCount,
                grade: Math.round(department.grade) || 5,
                employers: department.employers || []
            }));

            setDepartments(mappedData);
            setError(null);
        } catch (err) {
            console.error("Ошибка загрузки отделов:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDepartments();
    }, [user?.companyId]);

    const handleDepartmentCreated = async () => {
        setError(null);
        await fetchDepartments();
    };

    const handleDepartmentUpdated = async () => {
        setError(null);
        await fetchDepartments();
    };

    const handleCardClick = (id) => {
        setSelectedId(prevId => prevId === id ? null : id);
    };

    const handleEmployeeClick = (e, employeeId) => {
        e.stopPropagation();
        navigate(`/account/${employeeId}`);
    };

    const handleEditClick = (department) => {
        setEditingDepartment(department);
        setIsEditModalOpen(true);
    };

    const handleAddClick = () => {
        setIsCreateModalOpen(true);
    };

    const handleHideClick = (department) => {
        console.log("Скрыть отдел:", department.name);
        // TODO: реализовать скрытие
    };

    const handleDeleteClick = (department) => {
        console.log("Удалить отдел:", department.name);
        // TODO: реализовать удаление
    };

    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filteredDepartments = useMemo(() => {
        if (!normalizedQuery) return departments;

        return departments
            .map(department => {
                const matchByName =
                    department.name?.toLowerCase().includes(normalizedQuery) ||
                    department.headName?.toLowerCase().includes(normalizedQuery);

                const matchedEmployees = (department.employers || []).filter(emp =>
                    emp.name?.toLowerCase().includes(normalizedQuery) ||
                    emp.email?.toLowerCase().includes(normalizedQuery)
                );

                const matchByEmployee = matchedEmployees.length > 0;

                if (!matchByName && !matchByEmployee) return null;

                return {
                    ...department,
                    employers: matchByName ? department.employers : matchedEmployees,
                    forceExpand: !matchByName && matchByEmployee,
                };
            })
            .filter(Boolean);
    }, [departments, normalizedQuery]);

    const isSearching = normalizedQuery.length > 0;

    return (
        <>
            <div className="text-container">
                <h1 className="main-text">Отделы</h1>
                <span className="pre-main-text">
                    Создавайте отделы и добавляйте сотрудников
                </span>
            </div>
            <div className='main-container'>
                <div className="buttons-container">
                    <IconInput
                        className='search'
                        icon={search}
                        position='right'
                        placeholder='Найти отдел или сотрудника'
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <div className="create-department-button-container">
                        <button className="create-department-button" onClick={handleAddClick}>
                            <img className='create-department-image' src={plus} alt="Добавить"/>
                            <span className="create-department-text">Добавить отдел</span>
                        </button>
                    </div>
                </div>
                <div className="department-list-container">
                    {loading && <div className="load-state">Загрузка отделов...</div>}
                    {error && (
                        <div className="load-state">
                            <p>{error}</p>
                            <button type="button" onClick={fetchDepartments}>Попробовать снова</button>
                        </div>
                    )}
                    {!loading && !error && !isSearching && departments.length === 0 && (
                        <div className="load-state">Отделы не найдены. Создайте первый отдел!</div>
                    )}
                    {!loading && !error && isSearching && filteredDepartments.length === 0 && (
                        <div className="load-state">
                            По запросу «{searchQuery.trim()}» ничего не найдено
                        </div>
                    )}

                    {filteredDepartments.map((department) => (
                        <DepartmentCard
                            key={department.id}
                            {...department}
                            isSelected={department.id === selectedId || department.forceExpand}
                            onCardClick={() => handleCardClick(department.id)}
                            onEmployeeClick={handleEmployeeClick}
                            onEdit={() => handleEditClick(department)}
                            onHide={() => handleHideClick(department)}
                            onDelete={() => handleDeleteClick(department)}
                        />
                    ))}
                </div>
            </div>

            {/* Модалка создания */}
            <CreateDepartmentModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onDepartmentCreated={handleDepartmentCreated}
                existingDepartments={departments}
            />

            {/* Модалка редактирования */}
            <EditDepartmentModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onDepartmentUpdated={handleDepartmentUpdated}
                departmentToEdit={editingDepartment}
                existingDepartments={departments}
            />
        </>
    )
}

export default DepartmentPage;