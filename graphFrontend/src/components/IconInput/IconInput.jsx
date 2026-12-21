import './IconInput.css';

function IconInput({
    icon,             
    position = 'left',
    type = 'text',
    wrapperClassName = '',
    className = '',
    onIconClick,
    ...props
}) {
    const isImg = typeof icon === 'string';

    return (
        <div className={`input-wrapper ${position} ${wrapperClassName}`}>
            {icon && (
                <span className="input-icon" onClick={onIconClick}>
                    {isImg ? <img src={icon} alt="" /> : icon}
                </span>
            )}
            <input type={type} className={`input-field ${className}`}  {...props} />
        </div>
    );
}

export default IconInput;