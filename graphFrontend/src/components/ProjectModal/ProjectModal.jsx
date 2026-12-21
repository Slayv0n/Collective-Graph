import { useEffect, useMemo } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MarkerType,
    useNodesState,
    useEdgesState
} from 'reactflow';
import 'reactflow/dist/style.css';
import './ProjectModal.css';
import Node from '../Node/Node.jsx'
import pen from '../../assets/icons/pen.svg'
import info  from '../../assets/icons/info.svg'
import x from '../../assets/icons/x.svg'


function ProjectModal({ isOpen, onClose, project}) {   
    const teamMembers = [
        { id: 'emp1', name: 'Сотрудник 1', role: 'Разработчик' },
        { id: 'emp2', name: 'Сотрудник 2', role: 'Дизайнер' },
        { id: 'emp3', name: 'Сотрудник 3', role: 'Аналитик' },
    ];

    useEffect(() => {
        if (isOpen) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';

            return () => {
                document.body.style.overflow = originalStyle;
            };
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);


    const { nodes, edges } = useMemo(() => {
        if (!project) return { nodes: [], edges: [] };

        const leaderNode = {
            id: 'leader',
            type: 'node',
            data: { 
                label: project.leadName,
                isLeader: true
             },
            position: { x: 250, y: 50 },
        };

        const employeeNodes = teamMembers.map((emp, index) => ({
            id: emp.id,
            type: 'node',
            data: { label: `${emp.name}\n${emp.role}` },
            position: { x: 100 + index * 150, y: 200 },
        }));

        const connections = employeeNodes.map(emp => ({
            id: `e-leader-${emp.id}`,
            source: 'leader',
            target: emp.id,
            animated: false,
            type: 'straight',
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: 'var(--acsent-color-100)', strokeWidth: 2 }
        }));

        return {
            nodes: [leaderNode, ...employeeNodes],
            edges: connections
        };
    }, [project]);

    const [nodesState, setNodesState, onNodesChange] = useNodesState(nodes);
    const [edgesState, setEdgesState, onEdgesChange] = useEdgesState(edges);

    useEffect(() => {
        setNodesState(nodes);
        setEdgesState(edges);
    }, [nodes, edges, setNodesState, setEdgesState]);

    if (!isOpen || !project) return null;


    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-project-container" onClick={(e) => e.stopPropagation()}>
                <h1 className='project-title'>{project.projectName}</h1>
                <img className='exit-icon' src={x} onClick={onClose}/>
                <div className='main-container'>
                    <div className='project-info-container'>
                        <div className='project-info'>
                            <div className='info-container'>
                                <span className='info-title'>Руководитель</span>
                                <span className='leader-text'>{project.leadName}</span>
                            </div>
                            <div className='info-container'>
                                <div className='grade-title-container'>
                                    <span className='info-title'>Уровень успешности команды</span>
                                    <img className='info-image' src={info} alt='info'/>
                                </div>           
                                <span className={
                                    'grade-text grade-number grade-color-' + project.gradeColor
                                }>{project.teamGrade}</span>
                            </div>
                            <div className='info-container'>
                                <span className='info-title'>Команда</span>
                                <span className='team-text'>
                                    {teamMembers.map(emp => emp.name).join(', ')}
                                </span>
                            </div>
                            <div className='pen-container'>
                                <img className='pen-image' src={pen} alt="pen" />
                            </div>                            
                        </div>  
                    </div>  
                    <ReactFlow className='project-graph-container'
                        nodes={nodesState}
                        edges={edgesState}
                        onNodesChange={onNodesChange}
                        nodeTypes={{node: Node}}
                        nodesConnectable={false}
                        onEdgesChange={onEdgesChange}
                        fitView
                        attributionPosition="bottom-left"
                    >
                        <Background variant='lines' color='var(--acsent-color-5)'/>
                        <Controls />
                    </ReactFlow>   
                </div>
                <button className='submit-button'>Подтвердить</button>
            </div>
        </div>
    );
}

export default ProjectModal;