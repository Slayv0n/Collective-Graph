import './ProjectCard.css'
import menu from '../assets/icons/menu.svg'

function ProjectCard(props) {
    return(
        <>
        <div className="project-container">
            <div className="top-container">
                <span className="project-title">{props.projectName}</span>
                <div className="right-section">
                    <div className="status">{props.projectStatus}</div>
                    <img className="menu" src={menu} />
                </div>
            </div>
            <div className="bottom-container">
                <div className="lead-container">
                    <span className="info-title">Руководитель</span>
                    <span className="info-text">{props.leadName}</span>
                </div>
                <div className="info-container">
                    <div className="info-title">Размер команды</div>
                    <div className="info-text">{props.teamQuantity}</div>
                </div>
                <div className="info-container">
                    <div className="info-title">Уровень команды</div>
                    <div className="info-text level-number">{props.teamGrade}</div>
                </div>
                <div className="info-container date">
                    <div className="info-title">Дата начала - завершения</div>
                    <div className="info-text">{props.startDate} -{props.endDate}</div>
                </div>
            </div>
        </div>
        </>
    );
}

export default ProjectCard