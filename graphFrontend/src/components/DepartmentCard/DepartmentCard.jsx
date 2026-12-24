import { Link } from 'react-router-dom';
import arrowDown from '../../assets/icons/arr-down.svg';
import penIcon from '../../assets/icons/pen.svg';
import { getGradeColor } from '../../utils/gradeColor';

function DepartmentCard({ department, isOpen, onToggle, onEdit }) {
    const { name, headName, employeeCount, grade, employers } = department;
    return (
        <article
            className={`overflow-hidden rounded-[20px] border bg-white transition-colors duration-150 ${
                isOpen ? 'border-[color:var(--acsent-color-50)]' : 'border-[color:var(--black-color-15)]'
            }`}
        >
            <div
                className="flex cursor-pointer items-center justify-between gap-4 px-[1.35rem] py-[1.1rem] hover:bg-[var(--acsent-color-5)] focus:outline-none focus-visible:outline-2 focus-visible:outline-[color:var(--acsent-color-100)] focus-visible:[outline-offset:-2px] max-[720px]:flex-col max-[720px]:items-start"
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onClick={onToggle}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onToggle();
                    }
                }}
            >
                <div className="flex flex-col gap-1">
                    <span className="text-[1.28rem] font-semibold">{name}</span>
                    <span className="text-[0.95rem] [color:var(--black-color-70)]">
                        Руководитель: {headName || 'Не назначен'}
                    </span>
                </div>
                <div className="flex items-center gap-[2.25rem] max-[720px]:gap-[1.25rem]">
                    <div className="flex flex-col items-center gap-[0.2rem]">
                        <span className="text-[0.82rem] [color:var(--black-color-50)]">Численность</span>
                        <span className="text-[1.12rem]">{employeeCount}</span>
                    </div>
                    <div className="flex flex-col items-center gap-[0.2rem]">
                        <span className="text-[0.82rem] [color:var(--black-color-50)]">Связность</span>
                        <span className={`text-[1.12rem] font-bold grade-color-${getGradeColor(grade)}`}>
                            {grade}
                        </span>
                    </div>
                    <button
                        type="button"
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 transition-colors hover:bg-[var(--acsent-color-10)]"
                        title="Редактировать отдел"
                        aria-label={`Редактировать отдел ${department.name}`}
                        onClick={(event) => {
                            event.stopPropagation();
                            onEdit?.();
                        }}
                        onKeyDown={(event) => event.stopPropagation()}
                    >
                        <img src={penIcon} alt="" width="22" height="22" />
                    </button>
                    <img
                        className={`transition-transform duration-200${isOpen ? ' rotate-180' : ''}`}
                        src={arrowDown}
                        alt="Развернуть"
                        width="22"
                        height="22"
                    />
                </div>
            </div>

            {isOpen && (
                <div className="flex flex-col gap-[0.45rem] border-t border-[color:var(--black-color-15)] px-[1.35rem] pt-3 pb-[1.1rem]">
                    {employers.length === 0 && (
                        <div className="text-[0.92rem] [color:var(--black-color-50)]">
                            В этом отделе пока нет сотрудников
                        </div>
                    )}
                    {employers.map((employee) => (
                        <Link
                            className="grid grid-cols-[1.4fr_1.2fr_1.2fr_0.4fr] items-center gap-3 rounded-xl px-3 py-[0.55rem] text-inherit no-underline transition-colors duration-150 hover:bg-[var(--acsent-color-10)] max-[1024px]:grid-cols-2"
                            key={employee.id}
                            to={`/account/${employee.id}`}
                        >
                            <span className="font-semibold">
                                {employee.name}
                                {employee.isHead && (
                                    <em className="ml-[0.35rem] rounded-full bg-[var(--acsent-color-10)] px-[0.4rem] py-[0.1rem] text-[0.72rem] not-italic [color:var(--acsent-color-100)]">
                                        Рук.
                                    </em>
                                )}
                            </span>
                            <span className="text-[0.9rem] [color:var(--black-color-70)]">{employee.position}</span>
                            <span className="text-[0.9rem] [color:var(--black-color-70)]">{employee.email}</span>
                            <span className={`text-right font-bold grade-color-${getGradeColor(employee.grade)}`}>
                                {employee.grade}
                            </span>
                        </Link>
                    ))}
                </div>
            )}
        </article>
    );
}

export default DepartmentCard;
