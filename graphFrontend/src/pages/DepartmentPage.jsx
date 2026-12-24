import { useMemo, useState } from 'react';
import CreateDepartmentModal from '../components/CreateDepartmentModal/CreateDepartmentModal.jsx';
import DepartmentCard from '../components/DepartmentCard/DepartmentCard.jsx';
import { useCompanyData } from '../context/CompanyDataContext';
import { useSeo } from '../hooks/useSeo';
import searchIcon from '../assets/icons/search.svg';
import plusIcon from '../assets/icons/plus.svg';

function DepartmentPage() {
    useSeo({
        title: 'Отделы и сотрудники — CoGraph',
        description: 'Отделы компании, индекс связности и список сотрудников.',
        path: '/department',
    });
    const { departments, loading, error, refresh } = useCompanyData();
    const [search, setSearch] = useState('');
    const [expandedIds, setExpandedIds] = useState(() => new Set());
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingDepartment, setEditingDepartment] = useState(null);

    const visibleDepartments = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return departments;
        return departments.filter((department) => {
            const haystack = [
                department.name,
                department.headName,
                ...(department.employers || []).map((employee) => employee.name),
            ].join(' ').toLowerCase();
            return haystack.includes(query);
        });
    }, [departments, search]);

    const toggleDepartment = (departmentId) => {
        setExpandedIds((previous) => {
            const next = new Set(previous);
            if (next.has(departmentId)) next.delete(departmentId);
            else next.add(departmentId);
            return next;
        });
    };

    return (
        <>
            <section className="flex flex-col gap-[0.45rem] border-b border-[color:var(--black-color-30)] px-5 py-[2.25rem] min-[1025px]:px-[3.75rem]">
                <h1 className="m-0 text-[2.15rem] font-bold min-[721px]:text-[2.75rem]">Отделы</h1>
                <span className="text-[1.15rem] [color:var(--black-color-70)]">
                    Создавайте отделы, просматривайте индекс связности и переходите в профили сотрудников
                </span>
            </section>

            <section className="flex flex-col gap-[1.75rem] px-5 pt-8 pb-20 min-[1025px]:px-[3.75rem]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="relative flex items-center">
                        <input
                            type="search"
                            id="departments-search"
                            className="w-[320px] max-w-full rounded-3xl border border-[color:var(--black-color-30)] bg-white py-[0.65rem] pr-[2.4rem] pl-4 text-[0.98rem] outline-none focus:border-[color:var(--acsent-color-100)]"
                            placeholder="Найти отдел или сотрудника"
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

                    <button
                        type="button"
                        className="inline-flex cursor-pointer items-center gap-2 rounded-[32px] border-2 border-[color:var(--acsent-color-100)] bg-white py-2 pr-[1.05rem] pl-3 text-[1.05rem] font-medium whitespace-nowrap [color:var(--black-color-100)] transition-colors duration-150 hover:bg-[var(--acsent-color-10)]"
                        onClick={() => setIsCreateOpen(true)}
                    >
                        <img src={plusIcon} alt="" width="22" height="22" />
                        <span>Добавить отдел</span>
                    </button>
                </div>

                {error && (
                    <div className="rounded-[20px] border border-dashed border-[color:var(--grade-red)] bg-white p-8 text-center [color:var(--grade-red)]">
                        Ошибка подключения к серверу: {error}
                    </div>
                )}

                {loading && departments.length === 0 && (
                    <div className="rounded-[20px] border border-dashed border-[color:var(--black-color-30)] bg-white p-8 text-center [color:var(--black-color-70)]">
                        Загрузка отделов...
                    </div>
                )}

                {!loading && !error && visibleDepartments.length === 0 && (
                    <div className="rounded-[20px] border border-dashed border-[color:var(--black-color-30)] bg-white p-8 text-center [color:var(--black-color-70)]">
                        Отделы не найдены
                    </div>
                )}

                {visibleDepartments.length > 0 && (
                    <div className="flex flex-col gap-[1.1rem]" id="departments-list">
                        {visibleDepartments.map((department) => (
                            <DepartmentCard
                                key={department.id}
                                department={department}
                                isOpen={expandedIds.has(department.id)}
                                onToggle={() => toggleDepartment(department.id)}
                                onEdit={() => {
                                    setIsCreateOpen(false);
                                    setEditingDepartment(department);
                                }}
                            />
                        ))}
                    </div>
                )}
            </section>

            <CreateDepartmentModal
                open={isCreateOpen || Boolean(editingDepartment)}
                department={editingDepartment}
                onClose={() => {
                    setIsCreateOpen(false);
                    setEditingDepartment(null);
                }}
                onSaved={() => refresh({ silent: true })}
            />
        </>
    );
}

export default DepartmentPage;
