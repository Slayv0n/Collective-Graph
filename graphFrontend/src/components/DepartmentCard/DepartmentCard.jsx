import { getGradeColor } from '../../utils/gradeColor';
import "./DepartmentCard.css"
import down from "../../assets/icons/arr-down.svg"
import menu from "../../assets/icons/menu.svg"

function DepartmentCard({
                            name,
                            headName,
                            employeeCount,
                            grade,
                            isSelected,
                            employers,
                            onCardClick,
                            onEmployeeClick,
                            onMenuClick
                        }) {
    return (
        <div className={`department-card ${isSelected ? 'is-selected' : ''}`} onClick={onCardClick}>
            <div className="card-container">
                <div className="left-section">
                    <span className="department-name">{name}</span>
                    {!isSelected && (<span className="department-head">{headName}</span>)}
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
                            className='arr-down-image'
                            src={down}
                            alt="Развернуть"
                            onClick={(e) => {
                                e.stopPropagation();
                                onCardClick();
                            }}
                            style={{ cursor: 'pointer' }}
                        />
                        <img
                            className='arr-down-image'
                            src={menu}
                            alt="Меню"
                            onClick={(e) => {
                                e.stopPropagation();
                                onMenuClick(e);
                            }}
                            style={{ cursor: 'pointer' }}
                        />
                    </div>
                </div>
            </div>

            {isSelected && employers?.length > 0 && (
                <div className="employers-container">
                    {employers.map(employee => (
                        <div
                            className="employee-container"
                            key={employee.id}
                            onClick={(e) => onEmployeeClick(e, employee.id)}
                            title="Перейти в профиль сотрудника"
                            style={{ cursor: 'pointer' }}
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