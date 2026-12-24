import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../AuthContext';
import { buildDepartmentCards, buildNetworkGraph } from '../utils/graph';

const EMPTY_DATA = {
    users: [],
    departments: [],
    rawDepartments: [],
    projects: [],
    skills: [],
    accounts: {},
    network: { nodes: [], edges: [], skills: [], meta: { nodeCount: 0, edgeCount: 0 } },
    loaded: false,
};

const CompanyDataContext = createContext(null);

export function CompanyDataProvider({ children }) {
    const { user, isLoading: authLoading } = useAuth();
    const isAuthenticated = Boolean(user?.id);
    const companyId = Number(user?.companyId) || 1;
    const [data, setData] = useState(EMPTY_DATA);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const requestIdRef = useRef(0);

    const refresh = useCallback(async ({ silent = false } = {}) => {
        const requestId = requestIdRef.current + 1;
        requestIdRef.current = requestId;
        if (!silent) setLoading(true);
        setError(null);

        try {
            const snapshot = await api.get(`/graph/snapshot?companyId=${companyId}`);
            const safeUsers = Array.isArray(snapshot?.users) ? snapshot.users : [];
            const safeDepartments = Array.isArray(snapshot?.departments) ? snapshot.departments : [];
            const safeProjects = Array.isArray(snapshot?.projects) ? snapshot.projects : [];
            const safeSkills = Array.isArray(snapshot?.skills) ? snapshot.skills : [];
            const accounts = {};
            const users = safeUsers.map((employee) => {
                const skills = (employee.skills || []).map((skill) => ({
                    id: Number(skill.id),
                    name: skill.name,
                    level: Number(skill.grade ?? skill.level ?? 1),
                }));
                const normalized = {
                    ...employee,
                    id: Number(employee.id),
                    departmentId: employee.departmentId ? Number(employee.departmentId) : null,
                    department: employee.department ?? null,
                    position: employee.position ?? '',
                    skills,
                    projects: Array.isArray(employee.projects) ? employee.projects : [],
                };
                accounts[normalized.id] = normalized;
                return normalized;
            });

            const projects = safeProjects
                .map((project) => {
                    return {
                        ...project,
                        id: Number(project.id),
                        leadId: Number(project.leadId) || null,
                        members: Array.isArray(project.members) ? project.members : [],
                        companyId: Number(project.companyId) || companyId,
                        teamGrade: Number(project.teamGrade ?? 0),
                        teamSize: Number(project.teamSize) || 0,
                    };
                })
                .filter((project) => Number(project.companyId) === companyId);

            const baseSnapshot = {
                users,
                departments: safeDepartments,
                projects,
                skills: safeSkills,
            };
            const network = buildNetworkGraph(baseSnapshot, { filter: 'all' });
            const departments = buildDepartmentCards(baseSnapshot, network);
            const nextData = {
                users,
                departments,
                rawDepartments: safeDepartments,
                projects,
                skills: safeSkills.map((skill) => ({
                    id: Number(skill.id),
                    name: skill.name,
                    companyId: skill.companyId == null ? null : Number(skill.companyId),
                })),
                accounts,
                network,
                loaded: true,
            };

            if (requestId === requestIdRef.current) {
                setData(nextData);
                setLoading(false);
            }
            return nextData;
        } catch (requestError) {
            if (requestId === requestIdRef.current) {
                setError(requestError.message || 'Не удалось загрузить данные');
                setLoading(false);
            }
            return null;
        }
    }, [companyId]);

    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated) {
            setData(EMPTY_DATA);
            setLoading(false);
            setError(null);
            return;
        }
        setData(EMPTY_DATA);
        refresh();
    }, [authLoading, isAuthenticated, companyId, refresh]);

    const value = useMemo(() => ({
        ...data,
        companyId,
        loading,
        error,
        refresh,
    }), [data, companyId, loading, error, refresh]);

    return <CompanyDataContext.Provider value={value}>{children}</CompanyDataContext.Provider>;
}

export const useCompanyData = () => {
    const context = useContext(CompanyDataContext);
    if (!context) throw new Error('useCompanyData должен использоваться внутри CompanyDataProvider');
    return context;
};
