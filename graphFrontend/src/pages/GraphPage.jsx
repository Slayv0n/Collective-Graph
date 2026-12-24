import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateProjectModal from '../components/CreateProjectModal/CreateProjectModal.jsx';
import GraphView from '../components/Graph/GraphView.jsx';
import { useCompanyData } from '../context/CompanyDataContext';
import { useSeo } from '../hooks/useSeo';
import { buildNetworkGraph } from '../utils/graph';

const FILTERS = [
    { id: 'all', label: 'Все' },
    { id: 'project', label: 'Проект' },
    { id: 'department', label: 'Отдел' },
];

function GraphPage() {
    useSeo({
        title: 'Корпоративный граф — CoGraph',
        description: 'Интерактивный граф связей сотрудников, проектов и отделов компании.',
        path: '/',
    });
    const navigate = useNavigate();
    const { users, departments, projects, skills, loading, error, refresh } = useCompanyData();
    const [activeFilter, setActiveFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

    const snapshot = useMemo(
        () => ({ users, departments, projects, skills }),
        [users, departments, projects, skills],
    );
    const graph = useMemo(
        () => buildNetworkGraph(snapshot, { filter: activeFilter, search }),
        [snapshot, activeFilter, search],
    );

    return (
        <>
            <section className="text-container">
                <h1 className="main-text">Корпоративный граф</h1>
                <span className="pre-main-text">
                    Создавайте проекты и просматривайте связи между сотрудниками
                </span>
            </section>

            <section className="main-container">
                {error && (
                    <div className="empty-card error-card">
                        Не удалось загрузить данные графа: {error}
                    </div>
                )}

                <GraphView
                    graph={graph}
                    mode="network"
                    height={600}
                    filters={FILTERS}
                    activeFilter={activeFilter}
                    onFilterChange={setActiveFilter}
                    search={search}
                    onSearchChange={setSearch}
                    showAdd
                    onAdd={() => setIsCreateProjectOpen(true)}
                    showLegend
                    loading={loading}
                    loadingText="Загрузка графа..."
                    onNodeClick={(node) => navigate(`/account/${node.userId}`)}
                />
            </section>

            <CreateProjectModal
                open={isCreateProjectOpen}
                onClose={() => setIsCreateProjectOpen(false)}
                onCreated={() => refresh({ silent: true })}
            />
        </>
    );
}

export default GraphPage;
