import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../AuthContext"; 
import PenIcon from "../assets/icons/pen.svg?react";
import Skill from "../components/Skill/Skill.jsx";
import AccountProjectCard from "../components/AccountProjectCard/AccountProjectCard.jsx";
import IconInput from "../components/IconInput/IconInput.jsx";
import down from "../assets/icons/arr-down.svg";
import gradeLine from "../assets/icons/grade line.svg";
import search from "../assets/icons/search.svg";
import ReactFlow, { Background, Controls, MarkerType, useNodesState, useEdgesState } from "reactflow";
import Node from "../components/Node/Node.jsx";
import "./AccountPage.css";

const formatDate = (dateString) => {
    if (!dateString) return "По настоящее время";
    const [year, month, day] = dateString.split('-');
    return `${day}.${month}.${year}`;
};

function AccountPage() {
    const { id } = useParams();
    const { user } = useAuth();

    const [employee, setEmployee] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Состояния для режима редактирования
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);

    // ✅ Инициализируем react-hook-form
    const { 
        register, 
        handleSubmit, 
        reset, 
        formState: { errors, isSubmitting } 
    } = useForm({
        defaultValues: {
            name: "",
            email: ""
        }
    });

    // ✅ Синхронизируем форму с данными сотрудника при загрузке
    useEffect(() => {
        if (employee) {
            reset({
                name: employee.name,
                email: employee.email
            });
        }
    }, [employee, reset]);

    useEffect(() => {
        const fetchAccountData = async () => {
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem('access_token');
                const response = await fetch(`http://localhost:8080/api/users/account/${id}`, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                if (!response.ok) throw new Error(`Ошибка сервера: ${response.status}`);

                const data = await response.json();
                const formattedProjects = data.projects.map(project => ({
                    ...project,
                    teamGrade: Math.round(project.teamGrade),
                    startDate: formatDate(project.startDate),
                    endDate: formatDate(project.endDate)
                }));

                setEmployee({ ...data, projects: formattedProjects });
            } catch (err) {
                console.error("Не удалось загрузить данные аккаунта:", err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchAccountData();
    }, [id]);

    // ✅ Обработчик сохранения через react-hook-form
    const onSubmit = async (data) => {
        setSaveError(null);
        setIsSaving(true);

        try {
            const token = localStorage.getItem('access_token');
            const response = await fetch(`http://localhost:8080/api/users/update/${id}`, {
                method: 'PUT', // Или 'PATCH', в зависимости от вашего контроллера
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const updatedData = await response.json();

            // Обновляем локальное состояние
            setEmployee(prev => ({
                ...prev,
                name: updatedData.name || data.name,
                email: updatedData.email || data.email
            }));

            // Выходим из режима редактирования
            setIsEditing(false);

        } catch (err) {
            console.error("Ошибка при сохранении:", err);
            setSaveError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const isOwner = user?.id === Number(id);

    const teamMembers = [
        { id: 'emp1', name: 'Сотрудник 1', role: 'Разработчик' },
        { id: 'emp2', name: 'Сотрудник 2', role: 'Дизайнер' },
        { id: 'emp3', name: 'Сотрудник 3', role: 'Аналитик' },
    ];

    const nodes = teamMembers.map((emp, index) => ({
        id: emp.id,
        type: 'node',
        data: { label: `${emp.name} (${emp.role})` },
        position: { x: 100 + index * 200, y: 200 },
    }));

    const edges = [
        { id: 'e1-2', source: 'emp1', target: 'emp2', type: 'straight', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 } },
        { id: 'e2-3', source: 'emp2', target: 'emp3', type: 'straight', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 } },
        { id: 'e1-3', source: 'emp1', target: 'emp3', type: 'straight', markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 } }
    ];

    const [nodesState, setNodesState, onNodesChange] = useNodesState(nodes);
    const [edgesState, setEdgesState, onEdgesChange] = useEdgesState(edges);

    if (loading) {
        return (
            <div className="account-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <div className="load-state">Загрузка профиля...</div>
            </div>
        );
    }

    if (error || !employee) {
        return (
            <div className="account-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '1rem' }}>
                <div className="load-state" style={{ color: 'red' }}>
                    <p>Не удалось загрузить профиль</p>
                    <p>{error}</p>
                </div>
                <button className="create-department-button" onClick={() => window.location.reload()}>
                    Попробовать снова
                </button>
            </div>
        );
    }

    return (
        <div className="account-container">
            <div className="account-header">
                <div className="employee-section">
                    {employee.avatar ? (
                        <img className="account-img" src={employee.avatar} alt="avatar" />
                    ) : (
                        <div className="account-img" style={{ backgroundColor: "#D9D9D9" }} />
                    )}

                    <div className="account-info">
                        <div className="main-info">
                            <div className="account-name-container">
                                {/* ✅ РЕЖИМ РЕДАКТИРОВАНИЯ ИМЕНИ С REGISTER */}
                                {isEditing ? (
                                    <>
                                        <input
                                            className="edit-input account-name-input"
                                            {...register("name", {
                                                required: "Имя обязательно для заполнения",
                                                pattern: {
                                                    value: /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/,
                                                    message: "Только буквы, пробелы и дефисы"
                                                },
                                                onChange: (e) => {
                                                    // Мгновенная фильтрация спецсимволов и чисел
                                                    e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                                }
                                            })}
                                        />
                                        {errors.name && (
                                            <span className="error-field">{errors.name.message}</span>
                                        )}
                                    </>
                                ) : (
                                    <h1 className="account-name">{employee.name}</h1>
                                )}

                                {/* ✅ КНОПКА РЕДАКТИРОВАНИЯ / СОХРАНЕНИЯ */}
                                {isOwner && (
                                    <button 
                                        className="change-button" 
                                        // Если редактируем - вызываем handleSubmit(onSubmit), иначе включаем режим редактирования
                                        onClick={isEditing ? handleSubmit(onSubmit) : () => setIsEditing(true)}
                                        disabled={isSaving || isSubmitting}
                                        title={isEditing ? "Сохранить изменения" : "Редактировать профиль"}
                                    >
                                        {isSaving || isSubmitting ? (
                                            <span>...</span>
                                        ) : isEditing ? (
                                            "Сохранить"
                                        ) : (
                                            <PenIcon width={32} height={32} />
                                        )}
                                    </button>
                                )}
                            </div>
                            
                            {/* ✅ РЕЖИМ РЕДАКТИРОВАНИЯ ПОЧТЫ С REGISTER */}
                            {isEditing ? (
                                <>
                                    <input
                                        className="edit-input account-email-input"
                                        type="email"
                                        {...register("email", {
                                            required: "Почта обязательна для заполнения",
                                            pattern: {
                                                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                message: "Некорректный адрес почты"
                                            }
                                        })}
                                    />
                                    {errors.email && (
                                        <span className="error-field">{errors.email.message}</span>
                                    )}
                                </>
                            ) : (
                                <span className="account-email">{employee.email}</span>
                            )}
                        </div>

                        {saveError && (
                            <span className="error-field" style={{ color: 'red', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                                {saveError}
                            </span>
                        )}

                        <span>
                            <span className="info-name">Отдел:</span> <span className="info-text">{employee.department || "Не назначен"}</span>
                        </span>
                        <span>
                            <span className="info-name">Должность:</span> <span className="info-text">{employee.position || "Не указана"}</span>
                        </span>
                    </div>
                </div>

                <div className="skills-section">
                    <span className="skills-title">Навыки</span>
                    <div className="skills-list">
                        {employee.skills && employee.skills.length > 0 ? (
                            employee.skills.map(skill => (
                                <Skill key={skill.id} {...skill} />
                            ))
                        ) : (
                            <span className="empty-text">Навыки не указаны</span>
                        )}
                    </div>
                </div>
            </div>

            <div className="account-projects">
                <span className="projects-title">Проекты</span>
                <div className="info-header">
                    <span>Название, руководитель</span>
                    <div className="right-section">
                        <span style={{ width: "13vw" }}>Размер команды</span>
                        <span style={{ width: "14vw" }}>Уровень команды</span>
                        <span style={{ width: "12vw" }}>Начало-конец</span>
                    </div>
                </div>
                <div className="projects-list">
                    {employee.projects && employee.projects.length > 0 ? (
                        employee.projects.map(project => (
                            <AccountProjectCard key={project.id} {...project} />
                        ))
                    ) : (
                        <div className="empty-projects">Сотрудник пока не участвует в проектах</div>
                    )}
                </div>
            </div>

            <div className="account-graph">
                <span className="graph-title">Связи</span>
                <div className="graph-container">
                    <IconInput wrapperClassName='account-search-skill-wrapper' className='search' icon={down} position='right' placeholder='Поиск по навыку' />
                    <IconInput wrapperClassName='account-search-employee-wrapper' className='search' icon={search} position='right' placeholder='Поиск' />
                    <img className='grade-line' src={gradeLine} alt="grade line" />
                    <ReactFlow
                        nodes={nodesState}
                        edges={edgesState}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        nodeTypes={{ node: Node }}
                        nodesConnectable={false}
                        fitView
                        attributionPosition="bottom-left"
                    >
                        <Background variant='lines' color='var(--acsent-color-5)' />
                        <Controls />
                    </ReactFlow>
                </div>
            </div>
        </div>
    );
}

export default AccountPage;