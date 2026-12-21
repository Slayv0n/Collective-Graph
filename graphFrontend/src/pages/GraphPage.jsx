import './GraphPage.css'
import { useState } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MarkerType,
    useNodesState,
    useEdgesState
} from 'reactflow';
import 'reactflow/dist/style.css';
import Node from '../components/Node/Node.jsx'
import IconInput from '../components/IconInput/IconInput.jsx';
import gradeLine from '../assets/icons/grade line.svg'
import search from '../assets/icons/search.svg'
import plus from '../assets/icons/plus.svg'
import CreateProjectModal from '../components/CreateProjectModal/CreateProjectModal.jsx';

function GraphPage() {
    const [activeFilter, setActiveFilter] = useState('all');
    const [isOpenCreateProject, setOpenCreateProject] = useState(false);

    const teamMembers = [
        { id: 'emp1', name: 'Сотрудник 1', role: 'Разработчик' },
        { id: 'emp2', name: 'Сотрудник 2', role: 'Дизайнер' },
        { id: 'emp3', name: 'Сотрудник 3', role: 'Аналитик' },
    ];

    const filters = [
        { id: 'all', label: 'Все' },
        { id: 'project', label: 'Проект' },
        { id: 'department', label: 'Отдел' },
    ];

    const nodes = teamMembers.map((emp, index) => ({
        id: emp.id,
        type: 'node',
        data: { label: `${emp.name} (${emp.role})` },
        position: { x: 100 + index * 200, y: 200 },
    }));

    const edges = [
        {
            id: 'e1-2',
            source: 'emp1',
            target: 'emp2',
            type: 'straight',
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 }
        },
        {
            id: 'e2-3',
            source: 'emp2',
            target: 'emp3',
            type: 'straight',
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 }
        },
        {
            id: 'e1-3',
            source: 'emp1',
            target: 'emp3',
            type: 'straight',
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 }
        }
    ];

    const [nodesState, setNodesState, onNodesChange] = useNodesState(nodes);
    const [edgesState, setEdgesState, onEdgesChange] = useEdgesState(edges);

    return (
        <>
            <div className="text-container">
                <h1 className="main-text">Корпоративный граф</h1>
                <span className="pre-main-text">
                    Создавайте проекты и просматривайте связи между сотрудниками
                </span>
            </div>
            <div className="main-container">
                <div className='add-project-container'>
                    <button className='add-project-button'>
                        <img className='plus-image' src={plus} onClick={() => setOpenCreateProject(true)}/>
                    </button>
                </div>
                <div className="graph-container">
                    <div className='graph-filters'>
                        {filters.map(filter => (
                            <button
                                key={filter.id}
                                className={`graph-filter ${activeFilter === filter.id ? 'active' : ''}`}
                                onClick={() => setActiveFilter(filter.id)}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                    <IconInput wrapperClassName='search-wrapper'
                        className='search'
                        icon={search}
                        position='right'
                        placeholder='Поиск'
                    />
                    
                    <img className='grade-line' src={gradeLine} />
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
                        <Background variant='lines' color='var(--acsent-color-5)'/>
                        <Controls />
                    </ReactFlow>
                </div>
            </div>
            <CreateProjectModal 
                isOpen={isOpenCreateProject}
                onClose={() => setOpenCreateProject(false)}
            />
        </>
    )
}

export default GraphPage