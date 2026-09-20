import './HistoryPage.css'
import search from '../assets/icons/search.svg'
import Filter from '../components/Filter';
import ProjectCard from '../components/ProjectCard';
import IconInput from '../components/IconInput';

function HistoryPage() {
    return(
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
                <ProjectCard projectName='Строительство розовых овечек'
                projectStatus='В работе'
                leadName='Одиссей'
                teamQuantity='12'
                teamGrade='8.2'
                startDate='11.09.2026'/>
                <ProjectCard projectName='Разведение розовых овечек'
                projectStatus='В работе'
                leadName='Голец Таисия Ильинична'
                teamQuantity='8'
                teamGrade='8.9'
                startDate='6.09.2026'/>
                <ProjectCard projectName='Строительство подвала для розовых овечек'
                projectStatus='В работе'
                leadName='Кузьменко Александр Денисович'
                teamQuantity='10'
                teamGrade='8.6'
                startDate='16.08.2026'/>                                     
            </div>                  
        </>
    );
}

export default HistoryPage