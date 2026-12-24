import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EDGE_COLORS, GRADE_COLORS } from '../../utils/graph';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function computeLayout(nodes, edges, mode, width, height) {
    const positions = {};
    if (!nodes.length) return positions;

    const w = Math.max(640, width || 900);
    const h = Math.max(400, height || 560);
    const cx = w / 2;
    const cy = h / 2;
    const layoutNodes = nodes.map((node) => ({ id: node.id, x: 0, y: 0, ...node }));
    const nodeMap = new Map(layoutNodes.map((node) => [node.id, node]));

    if (mode === 'project') {
        const leader = layoutNodes.find((node) => node.isLeader);
        const others = layoutNodes.filter((node) => node !== leader);
        if (leader) {
            leader.x = cx;
            leader.y = cy - 110;
        }
        const span = Math.min(w - 180, Math.max(220, others.length * 140));
        others.forEach((node, index) => {
            const t = others.length === 1 ? 0.5 : index / (others.length - 1);
            node.x = cx - span / 2 + t * span;
            node.y = cy + 75 + (index % 2 === 0 ? -10 : 25);
        });
    } else if (mode === 'user') {
        const center = layoutNodes.find((node) => node.isCenter) || layoutNodes[0];
        const others = layoutNodes.filter((node) => node !== center);
        center.x = cx;
        center.y = cy;
        const radius = Math.min(w, h) * 0.34;
        others.forEach((node, index) => {
            const angle = (2 * Math.PI * index) / Math.max(1, others.length) - Math.PI / 2;
            node.x = cx + radius * Math.cos(angle);
            node.y = cy + radius * Math.sin(angle);
        });
    } else {
        const groups = new Map();
        layoutNodes.forEach((node) => {
            const key = node.departmentId || 0;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(node);
        });
        const groupArray = Array.from(groups.values());
        const outerRadius = Math.min(w, h) * 0.27;
        groupArray.forEach((members, groupIndex) => {
            const groupAngle = (2 * Math.PI * groupIndex) / Math.max(1, groupArray.length) - Math.PI / 2;
            const gx = cx + outerRadius * Math.cos(groupAngle);
            const gy = cy + outerRadius * Math.sin(groupAngle);
            const innerRadius = members.length <= 1 ? 0 : Math.max(58, members.length * 24);
            members.forEach((node, memberIndex) => {
                const memberAngle = (2 * Math.PI * memberIndex) / Math.max(1, members.length) + groupAngle;
                node.x = gx + innerRadius * Math.cos(memberAngle);
                node.y = gy + innerRadius * Math.sin(memberAngle);
            });
        });

        const iterations = 110;
        for (let step = 0; step < iterations; step += 1) {
            const cooling = 1 - step / iterations;
            for (let i = 0; i < layoutNodes.length; i += 1) {
                for (let j = i + 1; j < layoutNodes.length; j += 1) {
                    const a = layoutNodes[i];
                    const b = layoutNodes[j];
                    let dx = b.x - a.x;
                    let dy = b.y - a.y;
                    const dist = Math.hypot(dx, dy) || 0.1;
                    if (dist < 220) {
                        const force = (220 - dist) * 0.14 * (0.4 + cooling);
                        dx /= dist;
                        dy /= dist;
                        a.x -= dx * force;
                        a.y -= dy * force;
                        b.x += dx * force;
                        b.y += dy * force;
                    }
                }
            }
            edges.forEach((edge) => {
                const a = nodeMap.get(edge.source);
                const b = nodeMap.get(edge.target);
                if (!a || !b) return;
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy) || 0.1;
                const targetLength = edge.primaryType === 'project'
                    ? 145
                    : (edge.primaryType === 'department' ? 120 : 210);
                const pull = (dist - targetLength) * 0.025 * Math.min(2.2, 0.4 + (edge.weight || 1) * 0.2);
                const ux = dx / dist;
                const uy = dy / dist;
                a.x += ux * pull;
                a.y += uy * pull;
                b.x -= ux * pull;
                b.y -= uy * pull;
            });
            layoutNodes.forEach((node) => {
                node.x += (cx - node.x) * 0.015;
                node.y += (cy - node.y) * 0.015;
            });
        }
    }

    layoutNodes.forEach((node) => {
        positions[node.id] = { x: node.x, y: node.y };
    });
    return positions;
}

function calculateFit(positions, nodes, width, height) {
    const viewportWidth = Math.max(320, width || 900);
    const viewportHeight = Math.max(240, height || 520);
    if (!nodes.length) return { x: 0, y: 0, scale: 1 };

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    nodes.forEach((node) => {
        const position = positions[node.id];
        if (!position) return;
        minX = Math.min(minX, position.x - 65);
        maxX = Math.max(maxX, position.x + 65);
        minY = Math.min(minY, position.y - 45);
        maxY = Math.max(maxY, position.y + 55);
    });
    if (!Number.isFinite(minX)) return { x: 0, y: 0, scale: 1 };

    const graphWidth = Math.max(120, maxX - minX);
    const graphHeight = Math.max(120, maxY - minY);
    const pad = 0.84;
    const scale = clamp(Math.min((viewportWidth * pad) / graphWidth, (viewportHeight * pad) / graphHeight), 0.4, 1.35);
    return {
        scale,
        x: viewportWidth / 2 - ((minX + maxX) / 2) * scale,
        y: viewportHeight / 2 - ((minY + maxY) / 2) * scale,
    };
}

function GradeLegend() {
    const colors = ['#BD2C1E', '#DD8233', '#B6B6B6', '#5AAFC7', '#1B6AD2'];
    return (
        <div className="cg-grade-legend" title="Индекс связности / уровень (1–10)">
            <span className="cg-grade-label">1</span>
            <div className="cg-grade-bar">
                {colors.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
            </div>
            <span className="cg-grade-label">10</span>
        </div>
    );
}

function EdgeLegend() {
    return (
        <div className="cg-edge-legend">
            <span><i className="cg-dot-edge cg-edge-project" />Совместный проект</span>
            <span><i className="cg-dot-edge cg-edge-department" />Один отдел</span>
            <span><i className="cg-dot-edge cg-edge-skill" />Общий навык</span>
            <span><i className="cg-dot-node-leader" />Руководитель</span>
        </div>
    );
}


function GraphView({
    graph,
    mode = 'network',
    height = 600,
    compact = false,
    filters = null,
    activeFilter,
    onFilterChange,
    search = '',
    onSearchChange,
    searchPlaceholder = 'Поиск',
    showSearch = true,
    skills = null,
    skillId = '',
    onSkillChange,
    showAdd = false,
    onAdd,
    showLegend = false,
    onNodeClick,
    loading = false,
    loadingText = 'Загрузка графа...',
    emptyText = 'Сотрудники не найдены по заданным фильтрам',
}) {
    const nodes = graph?.nodes || [];
    const edges = graph?.edges || [];
    const meta = graph?.meta || {};

    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const svgRef = useRef(null);
    const positionsRef = useRef({});
    const viewRef = useRef({ x: 0, y: 0, scale: 1 });
    const panRef = useRef(null);
    const dragRef = useRef(null);
    const movedRef = useRef(false);
    const nodesRef = useRef(nodes);
    const edgesRef = useRef(edges);
    nodesRef.current = nodes;
    edgesRef.current = edges;

    const [size, setSize] = useState({ width: 0, height: 0 });
    const [positions, setPositions] = useState({});
    const [view, setView] = useState(viewRef.current);
    const [isPanning, setIsPanning] = useState(false);
    const [hoveredNodeId, setHoveredNodeId] = useState(null);
    const [tooltip, setTooltip] = useState(null);

    const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

    const updateView = useCallback((nextView) => {
        viewRef.current = nextView;
        setView(nextView);
    }, []);

    useEffect(() => {
        const element = canvasRef.current;
        if (!element) return undefined;

        const measure = () => {
            const rect = element.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                setSize((previous) => (
                    previous.width === rect.width && previous.height === rect.height
                        ? previous
                        : { width: rect.width, height: rect.height }
                ));
            }
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!size.width || !size.height) return;
        const nextPositions = computeLayout(nodesRef.current, edgesRef.current, mode, size.width, size.height);
        positionsRef.current = nextPositions;
        setPositions(nextPositions);
        const fitted = calculateFit(nextPositions, nodesRef.current, size.width, size.height);
        viewRef.current = fitted;
        setView(fitted);
        setHoveredNodeId(null);
        setTooltip(null);
    }, [graph, mode, size.width, size.height]);

    const zoomBy = useCallback((factor, clientX = null, clientY = null) => {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const pivotX = clientX !== null ? clientX - rect.left : rect.width / 2;
        const pivotY = clientY !== null ? clientY - rect.top : rect.height / 2;
        const current = viewRef.current;
        const nextScale = clamp(current.scale * factor, 0.35, 2.8);
        const ratio = nextScale / current.scale;
        updateView({
            scale: nextScale,
            x: pivotX - (pivotX - current.x) * ratio,
            y: pivotY - (pivotY - current.y) * ratio,
        });
    }, [updateView]);

    const fitView = useCallback(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        updateView(calculateFit(positionsRef.current, nodesRef.current, rect.width, rect.height));
    }, [updateView]);

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return undefined;
        const handleWheel = (event) => {
            event.preventDefault();
            const factor = event.deltaY < 0 ? 1.12 : 0.89;
            zoomBy(factor, event.clientX, event.clientY);
        };
        svg.addEventListener('wheel', handleWheel, { passive: false });
        return () => svg.removeEventListener('wheel', handleWheel);
    }, [zoomBy]);

    const handleSvgPointerDown = (event) => {
        if (![0, 1, 2].includes(event.button)) return;
        if (event.button === 0 && event.target.closest?.('.cg-node-group')) return;
        event.preventDefault();
        panRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: viewRef.current.x,
            originY: viewRef.current.y,
        };
        setIsPanning(true);
        try {
            event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
        }
    };

    const handleSvgPointerMove = (event) => {
        if (dragRef.current) {
            const svg = svgRef.current;
            if (!svg) return;
            const rect = svg.getBoundingClientRect();
            const currentView = viewRef.current;
            const worldX = (event.clientX - rect.left - currentView.x) / currentView.scale;
            const worldY = (event.clientY - rect.top - currentView.y) / currentView.scale;
            const drag = dragRef.current;
            if (Math.hypot(worldX - drag.originX, worldY - drag.originY) > 2) {
                movedRef.current = true;
            }
            const nextPositions = {
                ...positionsRef.current,
                [drag.nodeId]: { x: worldX, y: worldY },
            };
            positionsRef.current = nextPositions;
            setPositions(nextPositions);
            return;
        }
        if (panRef.current) {
            const pan = panRef.current;
            updateView({
                ...viewRef.current,
                x: pan.originX + (event.clientX - pan.startX),
                y: pan.originY + (event.clientY - pan.startY),
            });
        }
    };

    const handlePointerEnd = (event) => {
        const drag = dragRef.current;
        if (event?.type === 'pointerup' && drag && !movedRef.current) {
            const node = nodesRef.current.find((item) => item.id === drag.nodeId);
            if (node && onNodeClick) onNodeClick(node, event);
        }
        dragRef.current = null;
        panRef.current = null;
        movedRef.current = false;
        setIsPanning(false);
        if (event?.pointerId !== undefined) {
            try {
                const svg = svgRef.current;
                if (svg?.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
            } catch {
            }
        }
    };

    const handleNodePointerDown = (event, node) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        event.preventDefault();
        const position = positionsRef.current[node.id] || { x: 0, y: 0 };
        dragRef.current = {
            nodeId: node.id,
            originX: position.x,
            originY: position.y,
        };
        movedRef.current = false;
        try {
            svgRef.current?.setPointerCapture(event.pointerId);
        } catch {
        }
    };

    const moveTooltip = (event, previous = null) => {
        const container = containerRef.current;
        if (!container) return previous;
        const rect = container.getBoundingClientRect();
        let left = event.clientX - rect.left + 16;
        let top = event.clientY - rect.top + 16;
        if (left + 260 > rect.width) left = Math.max(8, left - 275);
        if (top + 160 > rect.height) top = Math.max(8, top - 165);
        return { ...previous, left, top };
    };

    const showNodeTooltip = (event, node) => {
        setTooltip(moveTooltip(event, { kind: 'node', node }));
    };

    const showEdgeTooltip = (event, edge) => {
        setTooltip(moveTooltip(event, { kind: 'edge', edge }));
    };

    const handleTooltipMove = (event) => {
        setTooltip((previous) => (previous ? moveTooltip(event, previous) : previous));
    };

    const neighbors = useMemo(() => {
        if (!hoveredNodeId) return null;
        const result = new Set([hoveredNodeId]);
        edges.forEach((edge) => {
            if (edge.source === hoveredNodeId || edge.target === hoveredNodeId) {
                result.add(edge.source);
                result.add(edge.target);
            }
        });
        return result;
    }, [hoveredNodeId, edges]);

    const statsText = useMemo(() => {
        if (loading) return loadingText;
        const parts = [`Узлов: ${nodes.length}`, `Связей: ${edges.length}`];
        if (typeof meta.density === 'number') parts.push(`Плотность: ${meta.density}`);
        if (graph?.project && typeof graph.project.teamGrade === 'number') {
            parts.push(`Уровень команды: ${graph.project.teamGrade}`);
        }
        return parts.join(' · ');
    }, [loading, loadingText, nodes.length, edges.length, meta.density, graph?.project]);

    const overlayText = loading
        ? loadingText
        : (nodes.length === 0 ? emptyText : null);

    return (
        <div className={`cg-graph-shell${compact ? ' cg-graph-compact' : ''}`}>
            {showAdd && (
                <div className="cg-add-worker-corner">
                    <button
                        type="button"
                        className="cg-add-worker-btn"
                        onClick={onAdd}
                        title="Создать проект и подобрать команду"
                        aria-label="Создать проект"
                    >
                        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#4657ff" strokeWidth="2.4" strokeLinecap="round">
                            <path d="M12 5v14M5 12h14" />
                        </svg>
                    </button>
                </div>
            )}

            <div
                ref={containerRef}
                className="cg-graph-container"
                style={{ height: `${height}px` }}
                onContextMenu={(event) => event.preventDefault()}
            >
                {filters && (
                    <div className="cg-graph-filters" role="tablist" aria-label="Режим графа">
                        {filters.map((filter) => (
                            <button
                                key={filter.id}
                                type="button"
                                className={`cg-graph-filter${activeFilter === filter.id ? ' active' : ''}`}
                                role="tab"
                                aria-selected={activeFilter === filter.id}
                                onClick={() => onFilterChange?.(filter.id)}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                )}

                {skills && onSkillChange && (
                    <div className="cg-graph-skill-wrap">
                        <select
                            className="cg-graph-skill-select"
                            value={skillId}
                            onChange={(event) => onSkillChange(event.target.value)}
                            aria-label="Фильтр по навыку"
                        >
                            <option value="">Все навыки</option>
                            {skills.map((skill) => (
                                <option key={skill.id} value={String(skill.id)}>{skill.name}</option>
                            ))}
                        </select>
                    </div>
                )}

                {showSearch && onSearchChange && (
                    <div className={`cg-graph-search-wrap${mode === 'user' ? ' cg-search-right' : ''}`}>
                        <input
                            type="search"
                            className="cg-graph-search"
                            value={search}
                            onChange={(event) => onSearchChange(event.target.value)}
                            placeholder={searchPlaceholder}
                            aria-label="Поиск сотрудника или навыка"
                        />
                        <svg className="cg-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(2,7,58,0.6)" strokeWidth="2">
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                        </svg>
                    </div>
                )}

                <div className="cg-graph-stats">{statsText}</div>

                <div
                    ref={canvasRef}
                    className={`cg-graph-canvas${isPanning ? ' is-panning' : ''}`}
                >
                    <svg
                        ref={svgRef}
                        className="cg-graph-svg"
                        onPointerDown={handleSvgPointerDown}
                        onPointerMove={handleSvgPointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                        onLostPointerCapture={handlePointerEnd}
                    >
                        <g transform={`translate(${view.x.toFixed(1)}, ${view.y.toFixed(1)}) scale(${view.scale.toFixed(3)})`}>
                            <g>
                                {edges.map((edge) => {
                                    const source = positions[edge.source];
                                    const target = positions[edge.target];
                                    if (!source || !target) return null;
                                    const connected = hoveredNodeId
                                        && (edge.source === hoveredNodeId || edge.target === hoveredNodeId);
                                    const edgeClass = `cg-edge${hoveredNodeId ? (connected ? ' active' : ' dimmed') : ''}`;
                                    const width = clamp(1 + (edge.weight || 1) * 0.35, 1.2, 3.5);
                                    return (
                                        <line
                                            key={edge.id}
                                            className={edgeClass}
                                            x1={source.x.toFixed(1)}
                                            y1={source.y.toFixed(1)}
                                            x2={target.x.toFixed(1)}
                                            y2={target.y.toFixed(1)}
                                            stroke={EDGE_COLORS[edge.primaryType] || EDGE_COLORS.project}
                                            strokeWidth={width.toFixed(2)}
                                            opacity={edge.primaryType === 'skill' ? '0.45' : '0.68'}
                                            strokeDasharray={edge.primaryType === 'skill' ? '5 5' : undefined}
                                            onPointerEnter={(event) => showEdgeTooltip(event, edge)}
                                            onPointerMove={handleTooltipMove}
                                            onPointerLeave={() => setTooltip(null)}
                                        />
                                    );
                                })}
                            </g>
                            <g>
                                {nodes.map((node) => {
                                    const position = positions[node.id];
                                    if (!position) return null;
                                    const radius = node.isLeader ? 15 : 11;
                                    const color = GRADE_COLORS[node.gradeColor] || '#4657FF';
                                    const dimmed = hoveredNodeId
                                        ? !neighbors?.has(node.id)
                                        : Boolean(node.dimmed);
                                    const shortName = String(node.label || '').split(' ').slice(0, 2).join(' ');
                                    return (
                                        <g
                                            key={node.id}
                                            className={`cg-node-group${dimmed ? ' dimmed' : ''}`}
                                            transform={`translate(${position.x.toFixed(1)}, ${position.y.toFixed(1)})`}
                                            onPointerDown={(event) => handleNodePointerDown(event, node)}
                                            onPointerEnter={(event) => {
                                                setHoveredNodeId(node.id);
                                                showNodeTooltip(event, node);
                                            }}
                                            onPointerMove={handleTooltipMove}
                                            onPointerLeave={() => {
                                                setHoveredNodeId(null);
                                                setTooltip(null);
                                            }}
                                        >
                                            {(node.isLeader || node.highlighted) && (
                                                <circle
                                                    r={radius + 5}
                                                    fill="rgba(70,87,255,0.12)"
                                                    stroke={node.highlighted ? '#4657FF' : color}
                                                    strokeWidth={node.highlighted ? 2.5 : 1.5}
                                                />
                                            )}
                                            <circle
                                                className="cg-node-circle"
                                                r={radius}
                                                fill={color}
                                                stroke="#F9F9FB"
                                                strokeWidth={node.isLeader ? 3 : 2}
                                            />
                                            <text
                                                className="cg-node-label"
                                                y={radius + 15}
                                                textAnchor="middle"
                                            >
                                                {shortName}
                                            </text>
                                            {(mode === 'project' || mode === 'user') && (
                                                <text
                                                    className="cg-node-sublabel"
                                                    y={radius + 28}
                                                    textAnchor="middle"
                                                >
                                                    {node.position || node.department}
                                                </text>
                                            )}
                                        </g>
                                    );
                                })}
                            </g>
                        </g>
                    </svg>
                </div>

                {overlayText && <div className="cg-empty-state">{overlayText}</div>}

                <div className="cg-graph-controls">
                    <button type="button" onClick={() => zoomBy(1.22)} title="Приблизить">+</button>
                    <button type="button" onClick={() => zoomBy(0.82)} title="Отдалить">−</button>
                    <button type="button" onClick={fitView} title="По центру">⌖</button>
                </div>

                <GradeLegend />

                {tooltip && (
                    <div
                        className="cg-graph-tooltip"
                        style={{ left: `${tooltip.left}px`, top: `${tooltip.top}px` }}
                    >
                        {tooltip.kind === 'node' && (
                            <>
                                <div className="cg-tooltip-title">{tooltip.node.label}</div>
                                <div className="cg-tooltip-sub">
                                    {tooltip.node.position || 'Сотрудник'} · {tooltip.node.department}
                                </div>
                                <div>
                                    Индекс связности:{' '}
                                    <strong style={{ color: GRADE_COLORS[tooltip.node.gradeColor] || '#4657FF' }}>
                                        {tooltip.node.grade}
                                    </strong>{' '}
                                    / 10
                                </div>
                                <div>
                                    Связей: <strong>{tooltip.node.connections}</strong> · Проектов:{' '}
                                    <strong>{tooltip.node.projectCount}</strong>
                                </div>
                                {!!tooltip.node.skills?.length && (
                                    <div className="cg-tooltip-badges">
                                        {tooltip.node.skills.slice(0, 6).map((skill) => (
                                            <span className="cg-tooltip-badge" key={`${tooltip.node.id}-${skill.id}`}>
                                                {skill.name} {skill.level}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                <div style={{ marginTop: '6px', fontSize: '0.75rem', color: 'rgba(2,7,58,0.5)' }}>
                                    Клик — открыть профиль
                                </div>
                            </>
                        )}
                        {tooltip.kind === 'edge' && (() => {
                            const edge = tooltip.edge;
                            const source = nodeMap.get(edge.source);
                            const target = nodeMap.get(edge.target);
                            return (
                                <>
                                    <div className="cg-tooltip-title">
                                        {source?.label || ''} ↔ {target?.label || ''}
                                    </div>
                                    <div className="cg-tooltip-sub">Сила связи: {edge.weight}</div>
                                    {!!edge.sharedProjects?.length && (
                                        <div><strong>Проекты:</strong> {edge.sharedProjects.join(', ')}</div>
                                    )}
                                    {edge.sameDepartment && (
                                        <div><strong>Отдел:</strong> работают в одном отделе</div>
                                    )}
                                    {!!edge.sharedSkills?.length && (
                                        <div><strong>Общие навыки:</strong> {edge.sharedSkills.join(', ')}</div>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                )}
            </div>

            {showLegend && <EdgeLegend />}
        </div>
    );
}

export default GraphView;
