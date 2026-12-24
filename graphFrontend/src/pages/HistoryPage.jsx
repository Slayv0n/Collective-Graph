import { useMemo, useState } from 'react';
import CreateProjectModal from '../components/CreateProjectModal/CreateProjectModal.jsx';
import ProjectCard from '../components/ProjectCard/ProjectCard.jsx';
import ProjectDetailModal from '../components/ProjectDetailModal/ProjectDetailModal.jsx';
import { useCompanyData } from '../context/CompanyDataContext';
import { useSeo } from '../hooks/useSeo';
import searchIcon from '../assets/icons/search.svg';
import plusIcon from '../assets/icons/plus.svg';

function HistoryPage() {
    useSeo({
        title: 'История проектов — CoGraph',
        description: 'Проекты компании, их статусы, руководители, состав команд и уровни успешности.',
        path: '/history',
    });
    const { projects, loading, error, refresh } = useCompanyData();
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('newest');
    const [selectedProjectId, setSelectedProjectId] = useState(null);
    const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

    const visibleProjects = useMemo(() => {
        const query = search.trim().toLowerCase();
        const rows = projects.filter((project) => {
            if (!query) return true;
            return `${project.name || ''} ${project.leadName || ''}`.toLowerCase().includes(query);
        });
        const sorted = [...rows];
        if (sort === 'oldest') sorted.sort((a, b) => Number(a.id) - Number(b.id));
        else if (sort === 'alpha') sorted.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ru'));
        else if (sort === 'status') sorted.sort((a, b) => String(a.status || '').localeCompare(String(b.status || '')));
        else sorted.sort((a, b) => Number(b.id) - Number(a.id));
        return sorted;
    }, [projects, search, sort]);

    const handleChanged = () => refresh({ silent: true });

    return (
        <>
            <section className="flex flex-col gap-[0.45rem] border-b border-[color:var(--black-color-30)] px-5 py-[2.25rem] min-[1025px]:px-[3.75rem]">
                <h1 className="m-0 text-[2.15rem] font-bold min-[721px]:text-[2.75rem]">История проектов</h1>
                <span className="text-[1.15rem] [color:var(--black-color-70)]">
                    Отслеживайте проекты или выберите карточку для просмотра графа команды
                </span>
            </section>

            <section className="flex flex-col gap-[1.75rem] px-5 pt-8 pb-20 min-[1025px]:px-[3.75rem]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="relative flex items-center">
                        <input
                            type="search"
                            id="projects-search"
                            className="w-[320px] max-w-full rounded-3xl border border-[color:var(--black-color-30)] bg-white py-[0.65rem] pr-[2.4rem] pl-4 text-[0.98rem] outline-none focus:border-[color:var(--acsent-color-100)]"
                            placeholder="Поиск проекта или руководителя"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                        <img
                            className="pointer-events-none absolute right-[0.85rem] opacity-65"
                            src={searchIcon}
                            alt=""
                            width="18"
                            height="18"
                        />
                    </div>

                    <div className="flex items-center gap-[0.9rem]">
                        <select
                            id="projects-sort"
                            className="cursor-pointer rounded-3xl border border-[color:var(--black-color-30)] bg-white px-4 py-[0.62rem] text-[0.98rem] [color:var(--black-color-100)]"
                            aria-label="Сортировка проектов"
                            value={sort}
                            onChange={(event) => setSort(event.target.value)}
                        >
                            <option value="newest">Новые</option>
                            <option value="oldest">Старые</option>
                            <option value="alpha">По алфавиту</option>
                            <option value="status">По статусу</option>
                        </select>
                        <button
                            type="button"
                            className="inline-flex cursor-pointer items-center gap-2 rounded-[32px] border-2 border-[color:var(--acsent-color-100)] bg-white py-2 pr-[1.05rem] pl-3 text-[1.05rem] font-medium whitespace-nowrap [color:var(--black-color-100)] transition-colors duration-150 hover:bg-[var(--acsent-color-10)]"
                            onClick={() => setIsCreateProjectOpen(true)}
                        >
                            <img src={plusIcon} alt="" width="20" height="20" />
                            <span>Новый проект</span>
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="rounded-[20px] border border-dashed border-[color:var(--grade-red)] bg-white p-8 text-center [color:var(--grade-red)]">
                        Ошибка подключения к серверу: {error}
                    </div>
                )}

                {loading && projects.length === 0 && (
                    <div className="rounded-[20px] border border-dashed border-[color:var(--black-color-30)] bg-white p-8 text-center [color:var(--black-color-70)]">
                        Загрузка проектов...
                    </div>
                )}

                {!loading && !error && visibleProjects.length === 0 && (
                    <div className="rounded-[20px] border border-dashed border-[color:var(--black-color-30)] bg-white p-8 text-center [color:var(--black-color-70)]">
                        Проекты не найдены
                    </div>
                )}

                {visibleProjects.length > 0 && (
                    <div className="flex flex-col gap-[1.2rem]" id="projects-list">
                        {visibleProjects.map((project) => (
                            <ProjectCard
                                key={project.id}
                                project={project}
                                onClick={() => setSelectedProjectId(project.id)}
                                onChanged={handleChanged}
                            />
                        ))}
                    </div>
                )}
            </section>

            <ProjectDetailModal
                projectId={selectedProjectId}
                onClose={() => setSelectedProjectId(null)}
                onChanged={handleChanged}
            />

            <CreateProjectModal
                open={isCreateProjectOpen}
                onClose={() => setIsCreateProjectOpen(false)}
                onCreated={() => refresh({ silent: true })}
            />
        </>
    );
}

export default HistoryPage;
