import './Checkbox.css';
import checkboxEmpty from '../../assets/icons/checkbox-empty.svg';
import checkboxChecked from '../../assets/icons/checkbox-checked.svg';

function Checkbox({ label, checked, onChange, id, disabled = false }) {
    return (
        <label className={`custom-checkbox ${disabled ? 'disabled' : ''}`} htmlFor={id}>
            <input
                type="checkbox"
                id={id}
                checked={checked}
                onChange={onChange}
                disabled={disabled}
            />

            <img
                className="checkbox-image"
                src={checked ? checkboxChecked : checkboxEmpty}
                alt={checked ? 'Отмечено' : 'Не отмечено'}
            />

            <span className="checkbox-label">{label}</span>
        </label>
    );
}

export default Checkbox;