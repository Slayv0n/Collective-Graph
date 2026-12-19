import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import IconInput from "../components/IconInput/IconInput.jsx";
import search from "../assets/icons/search.svg";
import plus from "../assets/icons/plus.svg";
import "./DepartmentPage.css";
import DepartmentCard from "../components/DepartmentCard/DepartmentCard.jsx";
import CreateDepartmentModal from "../components/CreateDepartmentModal/CreateDepartmentModal.jsx";

function DepartmentPage() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState(false);
    const [departments, setDepartments] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDepartments = () => {
        if (!user?.companyId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        fetch(`http://localhost:8080/api/departments/get/company/${user.companyId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('access_token')}`
            }
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Ошибка сервера: ' + response.status + ' ' + response.statusText);
                }
                return response.json();
            })
            .then(data => {
                const mappedData = data.map(department => ({
                    id: department.id,
                    name: department.name,
                    headName: department.headName,
                    employeeCount: department.employeeCount,
                    grade: Math.round(department.grade) || 5,
                    employers: department.employers || []
                }));
                setDepartments(mappedData);
                setError(null);
            })
            .catch(err => {
                console.error("Ошибка загрузки отделов:", err);
                setError(err.message);
            })
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchDepartments();
    }, [user]);

    const handleCardClick = (id) => {
        setSelectedId(prevId => prevId === id ? null : id);
    };

    const handleEmployeeClick = (e, employeeId) => {
        e.stopPropagation();
        navigate(`/account/${employeeId}`);
    };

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
                    <IconInput className='search'
                               icon={search}
                               position='right'
                               placeholder='Найти отдел или сотрудника'
                    />
                    <div className="create-department-button-container">
                        <button className="create-department-button" onClick={() => setIsOpen(true)}>
                            <img className='create-department-image' src={plus} alt="Добавить"/>
                            <span className="create-department-text">Добавить отдел</span>
                        </button>
                    </div>
                </div>
                <div className="department-list-container">

                    {loading && <div className="load-state">Загрузка отделов...</div>}
                    {error && (
                        <div className="load-state">
                            <p>Не удалось загрузить отделы</p>
                            <button type="button" onClick={fetchDepartments}>Попробовать снова</button>
                        </div>
                    )}
                    {!loading && !error && departments.length === 0 && (
                        <div className="load-state">Отделы не найдены</div>
                    )}

                    {departments.map(department => (
                        <DepartmentCard
                            key={department.id}
                            {...department}
                            isSelected={department.id === selectedId}
                            onCardClick={() => handleCardClick(department.id)}
                            onEmployeeClick={handleEmployeeClick}
                            onMenuClick={(e) => {
                                e.stopPropagation();
                                console.log('Меню для:', department.name);
                            }}
                        />
                    ))}
                </div>
            </div>
            <CreateDepartmentModal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                onDepartmentCreated={fetchDepartments}
            />
        </>
    )
}

export default DepartmentPage;