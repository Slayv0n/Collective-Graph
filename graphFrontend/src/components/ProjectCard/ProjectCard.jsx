import menuIcon from '../../assets/icons/menu.svg';
import { formatDateRange } from '../../utils/format';
import { getGradeColor } from '../../utils/gradeColor';
import ProjectStatusPicker from '../ProjectStatusPicker/ProjectStatusPicker.jsx';

function ProjectCard({ project, onClick, onChanged }) {
    const grade = Number(project.teamGrade ?? 0);
    return (
        <article
            className="relative z-0 flex cursor-pointer flex-col gap-4 rounded-[28px] border border-[color:var(--black-color-30)] bg-white p-5 transition-[transform,border-color] duration-150 hover:z-20 hover:-translate-y-0.5 hover:border-[color:var(--acsent-color-100)] focus-within:z-20"
            onClick={onClick}
        >
            <div className="flex items-center justify-between gap-4">
                <span className="text-[1.45rem] font-semibold">{project.name}</span>
                <div className="flex shrink-0 items-center gap-[0.65rem]">
                    <ProjectStatusPicker project={project} onChanged={onChanged} />
                    <img className="shrink-0" src={menuIcon} alt="Открыть" width="22" height="22" />
                </div>
            </div>
            <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr_1.2fr] gap-[0.65rem] max-[1024px]:grid-cols-2">
                <div className="flex flex-col gap-[0.35rem] rounded-[14px] border border-[color:var(--black-color-15)] px-[0.95rem] py-[0.7rem]">
                    <span className="text-[0.84rem] [color:var(--black-color-50)]">Руководитель</span>
                    <span className="text-[1.12rem] [color:var(--black-color-100)]">
                        {project.leadName || 'Не назначен'}
                    </span>
                </div>
                <div className="flex flex-col gap-[0.35rem] rounded-[14px] border border-[color:var(--black-color-15)] px-[0.95rem] py-[0.7rem]">
                    <span className="text-[0.84rem] [color:var(--black-color-50)]">Размер команды</span>
                    <span className="text-[1.12rem] [color:var(--black-color-100)]">{project.teamSize ?? 0}</span>
                </div>
                <div className="flex flex-col gap-[0.35rem] rounded-[14px] border border-[color:var(--black-color-15)] px-[0.95rem] py-[0.7rem]">
                    <span className="text-[0.84rem] [color:var(--black-color-50)]">Уровень команды</span>
                    <span className={`text-[1.12rem] font-bold grade-color-${getGradeColor(grade)}`}>{grade}</span>
                </div>
                <div className="flex flex-col gap-[0.35rem] rounded-[14px] border border-[color:var(--black-color-15)] px-[0.95rem] py-[0.7rem]">
                    <span className="text-[0.84rem] [color:var(--black-color-50)]">
                        Дата начала – завершения
                    </span>
                    <span className="text-[1.12rem] [color:var(--black-color-100)]">
                        {formatDateRange(project.startDate, project.endDate)}
                    </span>
                </div>
            </div>
        </article>
    );
}

export default ProjectCard;
