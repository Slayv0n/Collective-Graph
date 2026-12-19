import { getGradeColor } from "../../utils/gradeColor.js";
import menu from "../../assets/icons/menu.svg";

function AccountProjectCard({
                                name,
                                leadName,
                                teamQuantity,
                                teamGrade,
                                startDate,
                                endDate,
                                onMenuClick,
                                onCardClick
                            }) {
    return (
        <div
            className="bg-transparent flex flex-col gap-5 border border-[var(--black-color-15)] rounded-2xl p-2 cursor-pointer"
            onClick={onCardClick}
        >
            <div className="flex flex-row items-center justify-between gap-5">

                <div className="flex flex-col items-start gap-1">
                    <span className="text-xl font-medium text-[var(--black-color-100)]">
                        {name}
                    </span>
                    <span className="text-base font-normal text-[var(--black-color-70)]">
                        {leadName}
                    </span>
                </div>

                <div className="flex flex-row justify-between w-1/2">

                    <div className="flex flex-col items-center">
                        <span className="text-base text-[var(--black-color-100)]">
                            {teamQuantity}
                        </span>
                    </div>

                    <div className="flex flex-col items-center">
                        <span
                            className="text-base font-medium"
                            style={{ color: `var(--grade-${getGradeColor(teamGrade)})` }}
                        >
                            {teamGrade}
                        </span>
                    </div>

                    <div className="flex flex-col items-center">
                        <span className="text-base text-[var(--black-color-100)]">
                            {startDate}-{endDate}
                        </span>
                    </div>

                    <div className="flex justify-center items-center">
                        <img
                            className="w-6 h-6 cursor-pointer hover:opacity-70 transition-opacity"
                            src={menu}
                            alt="menu"
                            onClick={(e) => {
                                e.stopPropagation();
                                onMenuClick?.(e);
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AccountProjectCard;