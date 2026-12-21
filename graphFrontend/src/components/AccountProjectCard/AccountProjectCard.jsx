import { getGradeColor } from "../../utils/gradeColor.js";
import menu from "../../assets/icons/menu.svg";
import "./AccountProjectCard.css"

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
            className="account-project-card"
            onClick={onCardClick}
        >
            <div className="account-project-card-container">

                <div className="left-section">
                    <span className="project-name">
                        {name}
                    </span>
                    <span className="project-head">
                        {leadName}
                    </span>
                </div>

                <div className="project-right-section">

                    <div className="team-quantity-container">
                        <span className="text-base text-[var(--black-color-100)]">
                            {teamQuantity}
                        </span>
                    </div>

                    <div className="grade-container">
                        <span
                            className=""
                            style={{ color: `var(--grade-${getGradeColor(teamGrade)})` }}
                        >
                            {teamGrade}
                        </span>
                    </div>

                    <div className="project-duration-container">
                        <span className="text-base text-[var(--black-color-100)]">
                            {startDate}-{endDate}
                        </span>
                    </div>

                    <div className="menu-section">
                        <img
                            className=""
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