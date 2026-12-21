import { useEffect, useRef, useState } from "react";
import { getGradeColor } from '../../utils/gradeColor';
import "./DepartmentCard.css";
import down from "../../assets/icons/arr-down.svg";
import menu from "../../assets/icons/menu.svg";

const PencilIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
);
const EyeOffIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" x2="22" y1="2" y2="22" />
    </svg>
);
const TrashIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        <line x1="10" x2="10" y1="11" y2="17" />
        <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
);

function DepartmentCard({
                            name,
                            headName,
                            employeeCount,
                            grade,
                            isSelected,
                            employers,
                            onCardClick,
                            onEmployeeClick,
                            onEdit,
                            onHide,
                            onDelete,
                        }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuOpen) return;

        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === "Escape") setMenuOpen(false);
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEsc);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEsc);
        };
    }, [menuOpen]);

    const handleAction = (e, action) => {
        e.stopPropagation();
        setMenuOpen(false);
        action?.();
    };

    return (
        <div
            className={`department-card ${isSelected ? "is-selected" : ""}`}
            onClick={onCardClick}
        >
            <div className="card-container">
                <div className="left-section">
                    <span className="department-name">{name}</span>
                    {!isSelected && <span className="department-head">{headName}</span>}
                </div>

                <div className="right-section">
                    <div className="right-section-container">
                        <span>Численность</span>
                        <span className="employee-count">{employeeCount}</span>
                    </div>
                    <div className="right-section-container">
                        <span>Связность</span>
                        <span className={"department-grade grade-color-" + getGradeColor(grade)}>{grade}</span>
                    </div>

                    <div className="menu-section">
                        <img
                            className="arr-down-image"
                            src={down}
                            alt={isSelected ? "Свернуть" : "Развернуть"}
                            onClick={(e) => {
                                e.stopPropagation();
                                onCardClick();
                            }}
                        />

                        <div className="menu-wrapper" ref={menuRef}>
                            <img
                                className="menu-image"
                                src={menu}
                                alt="Меню"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuOpen((prev) => !prev);
                                }}
                            />

                            {menuOpen && (
                                <div className="menu-dropdown" onClick={(e) => e.stopPropagation()}>
                                    <button type="button" className="menu-item" onClick={(e) => handleAction(e, onEdit)}>
                                        <PencilIcon />
                                        <span>Редактировать</span>
                                    </button>
                                    <button type="button" className="menu-item" onClick={(e) => handleAction(e, onHide)}>
                                        <EyeOffIcon />
                                        <span>Скрыть</span>
                                    </button>
                                    <button type="button" className="menu-item danger" onClick={(e) => handleAction(e, onDelete)}>
                                        <TrashIcon />
                                        <span>Удалить</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {isSelected && employers?.length > 0 && (
                <div className="employers-container">
                    {employers.map((employee) => (
                        <div
                            className="employee-container"
                            key={employee.id}
                            onClick={(e) => onEmployeeClick(e, employee.id)}
                            title="Перейти в профиль сотрудника"
                        >
                            <span className="employee-name">{employee.name}</span>
                            <span className="employee-info">{employee.position}</span>
                            <span className="employee-info">{employee.email}</span>
                        </div>
                    ))}
                </div>
            )}

            {isSelected && (!employers || employers.length === 0) && (
                <div className="employers-container empty-state">
                    <span className="empty-text">В этом отделе пока нет сотрудников</span>
                </div>
            )}
        </div>
    );
}

export default DepartmentCard;