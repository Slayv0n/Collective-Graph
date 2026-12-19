import { getGradeColor } from '../../utils/gradeColor.js';
import "./Skill.css"

function Skill({name, grade}) {
    return (
        <div className="skill-card" style={{borderColor: `var(--grade-${getGradeColor(2*grade)})`}}>
            <div className="skill-text">
                {name} {grade}
            </div>
        </div>
    )
}

export default Skill;