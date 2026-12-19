import './HistoryPage.css'
import search from '../assets/icons/search.svg'
import Filter from '../components/Filter/Filter.jsx';
import ProjectCard from '../components/ProjectCard/ProjectCard.jsx';
import IconInput from '../components/IconInput/IconInput.jsx';
import ProjectModal from '../components/ProjectModal/ProjectModal.jsx';
import { useState, useEffect } from 'react';
import { getGradeColor } from '../utils/gradeColor';

const formatDate = (dateStr) => {
    if (!dateStr) {
        return '';
    }
    const [year, month, day] = dateStr.split('-').map(Number);
    return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`;
};

const statusLabels = {
    ACTIVE: 'В работе',
    PLANNED: 'Запланировано',
    COMPLETED: 'Завершено',
    CANCELLED: 'Отменено',
    NOT_ACTIVE: 'Неактивен'
};

const getStatusLabel = (status) => statusLabels[status] || status;

function HistoryPage() {
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetch('/api/projects/get/all')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Ошибка сервера: ' + response.status + ' ' + response.statusText);
                }
                return response.json();
            })
            .then(data => {
                setProjects(data.map(project => ({
                    id: project.id,
                    name: project.name,
                    projectStatus: getStatusLabel(project.status),
                    leadName: project.leadName,
                    teamQuantity: project.teamSize,
                    teamGrade: project.teamGrade,
                    gradeColor: getGradeColor(project.teamGrade),
                    startDate: formatDate(project.startDate),
                    endDate: formatDate(project.endDate)
                })));
                setError(null);
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <div className="text-container">
                <h1 className="main-text">История проектов</h1>
                <span className="pre-main-text">
                    Отслеживайте ваши проекты или выберите проект для просмотра деталей
                </span>
            </div>
            <div className='main-container'>
                <div className="buttons-container">
                    <IconInput className='search'
                        icon={search}
                        position='right'
                        placeholder='Поиск'
                    />
                    <div className="filter-container">
                        <Filter />
                    </div>
                </div>

                {loading && <div className="projects-state">Загрузка проектов...</div>}
                {error && (
                    <div className="projects-state">
                        <p>Не удалось загрузить проекты</p>
                        <button type="button" onClick={() => window.location.reload()}>Попробовать снова</button>
                    </div>
                )}
                {!loading && !error && projects.length === 0 && (
                    <div className="projects-state">Проекты не найдены</div>
                )}

                {projects.map(project => (
                    <ProjectCard
                        key={project.id}
                        {...project}
                        onCardClick={() => setSelectedProject(project)}
                        onMenuClick={() => console.log('Меню для:', project.projectName)}
                    />
                ))}
                <ProjectModal
                    isOpen={selectedProject}
                    onClose={() => setSelectedProject(null)}
                    project={selectedProject}
                />
            </div>
        </>
    );
}

export default HistoryPage