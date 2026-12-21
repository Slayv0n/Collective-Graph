import "./ProjectCard.css";
import menu from '../../assets/icons/menu.svg';

function ProjectCard({
    name,
    projectStatus,
    leadName,
    teamQuantity,
    teamGrade,
    gradeColor,
    startDate,
    endDate,
    onMenuClick,
    onCardClick
}) {
    const handleMenuClick = (e) => {
        e.stopPropagation();
        onMenuClick?.();
    };

    return (
        <div className="project-container" onClick={onCardClick}>
            <div className="top-container">
                <span className="project-title">{name}</span>
                <div className="right-section">
                    <div className="status">{projectStatus}</div>
                    <img
                        className="menu"
                        src={menu}
                        alt="Меню проекта"
                        onClick={handleMenuClick}
                    />
                </div>
            </div>
            <div className="bottom-container">
                <div className="lead-container">
                    <span className="info-title">Руководитель</span>
                    <span className="info-text">{leadName}</span>
                </div>
                <div className="info-container">
                    <div className="info-title">Размер команды</div>
                    <div className="info-text">{teamQuantity}</div>
                </div>
                <div className="info-container">
                    <div className="info-title">Уровень команды</div>
                    <div className={'grade-text grade-number grade-color-' + gradeColor}>
                        {teamGrade}
                    </div>
                </div>
                <div className="info-container date">
                    <div className="info-title">Дата начала - завершения</div>
                    <div className="info-text">{startDate} - {endDate}</div>
                </div>
            </div>
        </div>
    );
}

export default ProjectCard;